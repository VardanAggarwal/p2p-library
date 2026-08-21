import { randomUUID } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { NextResponse } from 'next/server';

const STORE = path.join(process.cwd(), 'data', 'books.json');

const CONDITIONS = ['like new', 'good', 'well read', 'fragile'];

// The live shelf is gitignored, so a fresh clone starts from the example seed.
async function readShelf() {
  try {
    const raw = await readFile(STORE, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    if (err.code === 'ENOENT') return [];
    throw err;
  }
}

export async function GET() {
  const shelf = await readShelf();
  return NextResponse.json({ books: shelf });
}

export async function POST(request) {
  let payload;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: 'Body must be JSON.' }, { status: 400 });
  }

  const { book, donor, condition, note } = payload ?? {};

  if (!book?.id || !book?.title) {
    return NextResponse.json({ error: 'Pick a book first.' }, { status: 400 });
  }
  if (!donor?.trim()) {
    return NextResponse.json({ error: 'Tell us who is donating.' }, { status: 400 });
  }
  if (!CONDITIONS.includes(condition)) {
    return NextResponse.json(
      { error: `Condition must be one of: ${CONDITIONS.join(', ')}.` },
      { status: 400 },
    );
  }
  // The note is the point of the project — a book arrives with a reason.
  if (!note?.trim()) {
    return NextResponse.json(
      { error: 'Say why this book should move on.' },
      { status: 400 },
    );
  }

  const shelf = await readShelf();
  const duplicate = shelf.find(
    (entry) => entry.volumeId === book.id && entry.donor === donor.trim(),
  );
  if (duplicate) {
    return NextResponse.json(
      { error: 'You have already offered this book.' },
      { status: 409 },
    );
  }

  const entry = {
    id: randomUUID(),
    volumeId: book.id,
    title: book.title,
    subtitle: book.subtitle ?? null,
    authors: book.authors ?? [],
    publisher: book.publisher ?? null,
    publishedDate: book.publishedDate ?? null,
    pageCount: book.pageCount ?? null,
    categories: book.categories ?? [],
    isbn: book.isbn ?? null,
    thumbnail: book.thumbnail ?? null,
    previewLink: book.previewLink ?? null,
    donor: donor.trim(),
    condition,
    note: note.trim(),
    status: 'available',
    addedAt: new Date().toISOString(),
  };

  shelf.unshift(entry);
  await writeFile(STORE, `${JSON.stringify(shelf, null, 2)}\n`, 'utf8');

  return NextResponse.json({ book: entry }, { status: 201 });
}
