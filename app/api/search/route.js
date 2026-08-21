import { NextResponse } from 'next/server';

const GOOGLE_BOOKS = 'https://www.googleapis.com/books/v1/volumes';

// Shape a Google Books volume down to just what the shelf needs.
function normalise(volume) {
  const info = volume.volumeInfo ?? {};
  const access = volume.accessInfo ?? {};
  const ids = info.industryIdentifiers ?? [];
  const isbn13 = ids.find((i) => i.type === 'ISBN_13')?.identifier;
  const isbn10 = ids.find((i) => i.type === 'ISBN_10')?.identifier;
  const thumb = info.imageLinks?.thumbnail ?? info.imageLinks?.smallThumbnail ?? null;

  return {
    id: volume.id,
    title: info.title ?? 'Untitled',
    subtitle: info.subtitle ?? null,
    authors: info.authors ?? [],
    publisher: info.publisher ?? null,
    publishedDate: info.publishedDate ?? null,
    pageCount: info.pageCount ?? null,
    categories: info.categories ?? [],
    language: info.language ?? null,
    description: info.description ?? null,
    isbn: isbn13 ?? isbn10 ?? null,
    // Google serves http thumbnails; force https so they load on the page.
    thumbnail: thumb ? thumb.replace(/^http:/, 'https:') : null,
    infoLink: info.infoLink ?? null,
    previewLink: info.previewLink ?? null,
    // Drives whether the embedded viewer is worth mounting.
    embeddable: Boolean(access.embeddable),
    viewability: access.viewability ?? 'NO_PAGES',
  };
}

export async function GET(request) {
  const q = request.nextUrl.searchParams.get('q')?.trim();
  if (!q) {
    return NextResponse.json({ error: 'Missing search query.' }, { status: 400 });
  }

  const key = process.env.GOOGLE_BOOKS_API_KEY;

  // A bare ISBN is a common way to enter a book, but Google Books only matches
  // it through the isbn: operator — as a free-text term it returns nothing.
  const digits = q.replace(/[\s-]/g, '');
  const query = /^(\d{9}[\dXx]|\d{13})$/.test(digits) ? `isbn:${digits}` : q;

  function buildUrl(withKey) {
    const url = new URL(GOOGLE_BOOKS);
    url.searchParams.set('q', query);
    url.searchParams.set('maxResults', '20');
    url.searchParams.set('printType', 'books');
    url.searchParams.set('projection', 'full');
    if (withKey && key) url.searchParams.set('key', key);
    return url;
  }

  try {
    let res = await fetch(buildUrl(true), { next: { revalidate: 3600 } });

    // A 403 here means the key's project has not enabled the Books API.
    // Google still serves unauthenticated volume searches (at a lower quota),
    // so fall back rather than leaving the shelf unusable.
    if (res.status === 403 && key) {
      console.error(
        'Books API rejected the key — enable it at ' +
          'https://console.cloud.google.com/apis/library/books.googleapis.com',
      );
      res = await fetch(buildUrl(false), { next: { revalidate: 3600 } });
    }

    if (!res.ok) {
      const body = await res.text();
      console.error('Google Books error', res.status, body.slice(0, 500));
      const error =
        res.status === 429
          ? 'Google Books is rate-limiting this server. Enable the Books API for your API key.'
          : 'Google Books rejected the search.';
      return NextResponse.json({ error }, { status: 502 });
    }

    const data = await res.json();
    const results = (data.items ?? []).map(normalise);
    return NextResponse.json({ results, total: data.totalItems ?? 0 });
  } catch (err) {
    console.error('Google Books fetch failed', err);
    return NextResponse.json({ error: 'Could not reach Google Books.' }, { status: 502 });
  }
}
