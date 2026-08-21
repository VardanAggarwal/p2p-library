'use client';

import { useEffect, useRef, useState } from 'react';
import BookPreview from './BookPreview';

export default function BookSearch({ onAdded }) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [searched, setSearched] = useState(false);
  const abortRef = useRef(null);

  // Debounce so typing doesn't fire a request per keystroke.
  useEffect(() => {
    const q = query.trim();
    if (q.length < 3) {
      setResults([]);
      setSearched(false);
      setError(null);
      return;
    }

    const timer = setTimeout(async () => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      setLoading(true);
      setError(null);

      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`, {
          signal: controller.signal,
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error ?? 'Search failed.');
        setResults(data.results);
        setSearched(true);
      } catch (err) {
        if (err.name !== 'AbortError') setError(err.message);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 350);

    return () => clearTimeout(timer);
  }, [query]);

  return (
    <div className="space-y-6">
      <div>
        <label className="block text-sm text-muted" htmlFor="book-search">
          Search by title, author or ISBN
        </label>
        <input
          id="book-search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="e.g. Annihilation, or 9780374104092"
          className="mt-2 w-full rounded border border-edge bg-white px-4 py-3 outline-none focus:border-ink"
          autoComplete="off"
        />
        <p className="mt-2 text-xs text-muted">
          {loading ? 'Searching…' : 'Three characters to start.'}
        </p>
        {error && <p className="mt-2 text-sm text-red-700">{error}</p>}
      </div>

      {selected && (
        <BookPreview
          book={selected}
          onAdded={(entry) => {
            onAdded(entry);
            setSelected(null);
            setQuery('');
          }}
          onClose={() => setSelected(null)}
        />
      )}

      {searched && results.length === 0 && !loading && (
        <p className="text-sm text-muted">Nothing matched. Try the ISBN.</p>
      )}

      {results.length > 0 && (
        <ul className="divide-y divide-edge rounded-lg border border-edge bg-white">
          {results.map((book) => (
            <li key={book.id}>
              <button
                type="button"
                onClick={() => setSelected(book)}
                className={`flex w-full items-start gap-4 p-4 text-left hover:bg-paper ${
                  selected?.id === book.id ? 'bg-paper' : ''
                }`}
              >
                {book.thumbnail ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={book.thumbnail}
                    alt=""
                    className="h-20 w-14 flex-none rounded border border-edge object-cover"
                  />
                ) : (
                  <div className="h-20 w-14 flex-none rounded border border-dashed border-edge" />
                )}
                <span className="min-w-0">
                  <span className="block font-serif text-lg leading-snug">{book.title}</span>
                  <span className="block text-sm text-muted">
                    {[book.authors.join(', '), book.publishedDate?.slice(0, 4)]
                      .filter(Boolean)
                      .join(' · ')}
                  </span>
                  {book.embeddable && (
                    <span className="mt-1 inline-block text-xs text-muted">preview available</span>
                  )}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
