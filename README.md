# Shelf Circulation

A project to circulate books sitting on people's shelves.

## Where this comes from

For a long time, books meant a library for me — seniors' second-hand books, then school and college libraries. Once I grew out of academics, I lost that access. Public libraries, Open Library, PDFs and EPUBs filled the gap, until a friend started lending me hers. Not having a library on a day-to-day basis is still a bit of a challenge.

For my friend, cheap second-hand books near Delhi University were the primary source — until she could afford to buy. Now she has shelves full of books just sitting there, and it hurts her that they're not circulating.

She has two more problems: **discovery** — nearby bookstores are generic (Crossword-type chains) and shelves barely change, so nuanced books are hard to find. And **access** — the interesting books she does discover elsewhere are often costlier or unavailable near her.

What she wants, essentially: read books move on, new books come in.

## The philosophy

Books should be public property, not private shelf-fillers. Locking knowledge into private collections locks away the ideologies and philosophies inside them too. More public spaces for books, not more private ones.

## Why would someone give off books they own?

**One, equitable exchange.** Give a book, get a book — like a library, where you return books to unlock borrowing more. You can't just keep taking. That builds community.

**Two, cultural nuance.** Books coming in should be ones people owned, read, and found moving — books they believe others should read. They come with a story and a reason, and that's what lets strangers connect: I read it, pass it on, someone else reads it, we talk about it. Living human connection. A community of book lovers, not a swap shelf.

## Donor onboarding: where existing shelves live

No book service offers cross-user shelf search — you cannot query "all public shelves containing X" on Goodreads, StoryGraph, or Google Books. The index is always ours. What these tools buy us is cheaper onboarding: a donor hands over a list they already maintain instead of typing 30 books.

Note that a shelf is a reading list, not a donation pledge. Anything imported lands as a draft and stays private until the donor writes the reason it should move on.

### 1. Goodreads CSV export — the default lane

Where most Indian readers already are. The API was retired in 2020 and no new keys are issued, so CSV is the path. Per-shelf RSS (`/review/list_rss/{userId}?shelf=read`) still works but caps at the last 100 books, so it is not worth building on.

Donor goes to My Books → Import/Export → Export Library, uploads the file.

- Columns: `Title, Author, ISBN, ISBN13, Publisher, Number of Pages, Year Published, Date Read, Bookshelves, Exclusive Shelf, My Review, Private Notes`.
- ISBNs arrive Excel-escaped as `="0439023483"` — strip the wrapper or every lookup fails. Prefer `ISBN13`, fall back to `ISBN`; both are often empty.
- Filter on `Exclusive Shelf == read`. Nobody donates what they have not read.
- `My Review` and `Private Notes` prefill the donation note — a donor who reviewed their books arrives with the reasons already written.
- Do not split on commas; titles are quoted. Use an RFC4180 parser.

### 2. Open Library — metadata backbone

Free, no key, open data, Internet Archive backed, and often better on Indian print runs than Google Books. Use it to resolve CSV rows to real editions and covers, with Google Books as fallback.

- Lookup: `https://openlibrary.org/isbn/{isbn}.json`, covers at `https://covers.openlibrary.org/b/isbn/{isbn}-M.jpg`.
- Public lists are readable at `https://openlibrary.org/people/{user}/lists.json` if a donor keeps one there.
- Reading log also exports as CSV, so it feeds the same importer as Goodreads.
- Expect misses on regional-language and older Indian editions. Keep unmatched rows as drafts with the CSV title and author rather than dropping them.

### 3. Hardcover — the one real API

The only official, documented, bidirectional book API left after Goodreads closed. Small user base, so it is a secondary lane, not the default.

- GraphQL at `https://api.hardcover.app/v1/graphql`, free, donor-supplied token.
- Limits: 60 requests/minute, 30s timeout, max query depth 3.
- Reads a donor's lists directly, no file upload step.
- Docs: https://docs.hardcover.app/api/getting-started/

### Integration shape

One importer, several front doors. Each lane normalises to the same row — `{isbn, title, authors, thumbnail, sourceNote}` — then hits a shared ISBN resolver (Open Library, then Google Books) and writes `status: 'draft'`. Cap resolver concurrency around 5 and cache by ISBN; neither service has a batch endpoint, so 200 books means 200 requests and rate limits will bite.

## Status

Early-stage concept. Architecture, features, and roadmap TBD.
