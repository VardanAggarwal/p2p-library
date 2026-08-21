'use client';

import { useEffect, useState } from 'react';
import EmbeddedViewer from './EmbeddedViewer';

const CONDITIONS = ['like new', 'good', 'well read', 'fragile'];

function stripHtml(html) {
  return html ? html.replace(/<[^>]*>/g, '') : '';
}

export default function BookPreview({ book, onAdded, onClose }) {
  const [donor, setDonor] = useState('');
  const [condition, setCondition] = useState('good');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [showViewer, setShowViewer] = useState(false);

  // A new selection should never inherit the previous book's form state.
  useEffect(() => {
    setError(null);
    setNote('');
    setCondition('good');
    setShowViewer(false);
  }, [book.id]);

  async function submit(event) {
    event.preventDefault();
    setSaving(true);
    setError(null);

    try {
      const res = await fetch('/api/books', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ book, donor, condition, note }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Could not add the book.');
      onAdded(data.book);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  const meta = [
    book.authors.join(', '),
    book.publishedDate?.slice(0, 4),
    book.publisher,
    book.pageCount ? `${book.pageCount} pages` : null,
  ].filter(Boolean);

  const viewerId = book.isbn ? `ISBN:${book.isbn}` : book.id;

  return (
    <section className="rounded-lg border border-edge bg-white p-5 shadow-sm">
      <div className="flex gap-5">
        {book.thumbnail ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={book.thumbnail}
            alt=""
            className="h-40 w-28 flex-none rounded border border-edge object-cover"
          />
        ) : (
          <div className="h-40 w-28 flex-none rounded border border-dashed border-edge" />
        )}

        <div className="min-w-0">
          <h2 className="font-serif text-2xl leading-tight">{book.title}</h2>
          {book.subtitle && <p className="mt-1 text-muted">{book.subtitle}</p>}
          <p className="mt-2 text-sm text-muted">{meta.join(' · ')}</p>
          {book.isbn && <p className="mt-1 text-xs text-muted">ISBN {book.isbn}</p>}

          <div className="mt-3 flex flex-wrap gap-3 text-sm">
            {book.embeddable ? (
              <button
                type="button"
                onClick={() => setShowViewer((v) => !v)}
                className="underline hover:no-underline"
              >
                {showViewer ? 'Hide preview' : 'Read a preview'}
              </button>
            ) : (
              <span className="text-muted">Preview not embeddable</span>
            )}
            {book.infoLink && (
              <a
                href={book.infoLink}
                target="_blank"
                rel="noreferrer"
                className="underline hover:no-underline"
              >
                Google Books page
              </a>
            )}
            <button type="button" onClick={onClose} className="text-muted underline hover:no-underline">
              Clear selection
            </button>
          </div>
        </div>
      </div>

      {book.description && (
        <p className="mt-4 max-h-32 overflow-y-auto text-sm leading-relaxed text-muted">
          {stripHtml(book.description)}
        </p>
      )}

      {showViewer && (
        <div className="mt-4">
          <EmbeddedViewer identifier={viewerId} previewLink={book.previewLink} />
        </div>
      )}

      <form onSubmit={submit} className="mt-6 border-t border-edge pt-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="text-sm">
            <span className="block text-muted">Your name</span>
            <input
              value={donor}
              onChange={(e) => setDonor(e.target.value)}
              required
              className="mt-1 w-full rounded border border-edge bg-paper px-3 py-2 outline-none focus:border-ink"
              placeholder="Who is passing this on?"
            />
          </label>

          <label className="text-sm">
            <span className="block text-muted">Condition</span>
            <select
              value={condition}
              onChange={(e) => setCondition(e.target.value)}
              className="mt-1 w-full rounded border border-edge bg-paper px-3 py-2 outline-none focus:border-ink"
            >
              {CONDITIONS.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </label>
        </div>

        <label className="mt-4 block text-sm">
          <span className="block text-muted">Why should someone else read this?</span>
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            required
            rows={3}
            className="mt-1 w-full rounded border border-edge bg-paper px-3 py-2 outline-none focus:border-ink"
            placeholder="The book travels with your reason for letting it go."
          />
        </label>

        {error && <p className="mt-3 text-sm text-red-700">{error}</p>}

        <button
          type="submit"
          disabled={saving}
          className="mt-4 rounded bg-ink px-4 py-2 text-sm text-paper disabled:opacity-50"
        >
          {saving ? 'Adding…' : 'Offer this book'}
        </button>
      </form>
    </section>
  );
}
