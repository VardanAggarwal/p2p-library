'use client';

export default function Shelf({ books }) {
  if (books.length === 0) {
    return <p className="text-sm text-muted">No books offered yet.</p>;
  }

  return (
    <ul className="grid gap-4 sm:grid-cols-2">
      {books.map((book) => (
        <li key={book.id} className="flex gap-4 rounded-lg border border-edge bg-white p-4">
          {book.thumbnail ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={book.thumbnail}
              alt=""
              className="h-24 w-16 flex-none rounded border border-edge object-cover"
            />
          ) : (
            <div className="h-24 w-16 flex-none rounded border border-dashed border-edge" />
          )}
          <div className="min-w-0">
            <p className="font-serif text-lg leading-snug">{book.title}</p>
            <p className="text-sm text-muted">{book.authors.join(', ')}</p>
            <p className="mt-1 text-xs text-muted">
              {book.donor} · {book.condition}
            </p>
            <p className="mt-2 text-sm leading-relaxed">“{book.note}”</p>
          </div>
        </li>
      ))}
    </ul>
  );
}
