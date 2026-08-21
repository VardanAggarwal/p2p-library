'use client';

import { useEffect, useState } from 'react';
import BookSearch from '@/components/BookSearch';
import Shelf from '@/components/Shelf';

export default function Home() {
  const [shelf, setShelf] = useState([]);

  useEffect(() => {
    fetch('/api/books')
      .then((res) => res.json())
      .then((data) => setShelf(data.books ?? []))
      .catch(() => setShelf([]));
  }, []);

  return (
    <main className="mx-auto max-w-3xl px-6 py-12">
      <header className="mb-10">
        <h1 className="font-serif text-3xl">Shelf Circulation</h1>
        <p className="mt-2 text-muted">
          Find a book you own, check it is the right edition, and put it back into circulation.
        </p>
      </header>

      <BookSearch onAdded={(entry) => setShelf((prev) => [entry, ...prev])} />

      <section className="mt-14">
        <h2 className="mb-4 font-serif text-2xl">On offer</h2>
        <Shelf books={shelf} />
      </section>
    </main>
  );
}
