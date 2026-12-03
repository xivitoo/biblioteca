import React, { useMemo } from 'react';
import { BookOpenCheck, RotateCcw } from 'lucide-react';
import type { Book } from '../types/book';
import { daysBetweenIso, formatShortDate } from '../utils/dates';
import { BookCover } from './BookCover';

interface LoansViewProps {
  books: Book[];
  coverObjectUrls: Record<string, string>;
  onSelectBook: (book: Book) => void;
  onReturnLoan: (bookId: string) => void;
}

export const LoansView: React.FC<LoansViewProps> = ({
  books,
  coverObjectUrls,
  onSelectBook,
  onReturnLoan,
}) => {
  const loanedBooks = useMemo(() => {
    return books
      .filter((b) => b.loan !== null)
      .sort((a, b) => (a.loan!.loanDate > b.loan!.loanDate ? 1 : -1));
  }, [books]);

  return (
    <section className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3 border-b border-neutral-200 pb-4 dark:border-neutral-800">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-neutral-900 dark:text-neutral-100">
            Préstamos activos
          </h1>
          <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">
            Ejemplares prestados ordenados por antigüedad para controlar devoluciones.
          </p>
        </div>
        <span className="font-mono text-sm font-medium text-neutral-600 tabular-nums dark:text-neutral-400">
          {loanedBooks.length} {loanedBooks.length === 1 ? 'libro prestado' : 'libros prestados'}
        </span>
      </header>

      {loanedBooks.length === 0 ? (
        <div className="rounded-2xl border border-neutral-200 bg-white px-6 py-14 text-center dark:border-neutral-800 dark:bg-neutral-900">
          <BookOpenCheck className="mx-auto h-8 w-8 text-neutral-400" strokeWidth={1.6} />
          <h2 className="mt-3 text-base font-semibold text-neutral-900 dark:text-neutral-100">
            Ningún libro prestado ahora mismo
          </h2>
          <p className="mx-auto mt-1 max-w-md text-sm text-neutral-500 dark:text-neutral-400">
            Cuando prestes un libro a un amigo o familiar, abre su ficha y registra su nombre y la fecha.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-neutral-200 overflow-hidden rounded-2xl border border-neutral-200 bg-white dark:divide-neutral-800 dark:border-neutral-800 dark:bg-neutral-900">
          {loanedBooks.map((book) => {
            const loan = book.loan!;
            const days = daysBetweenIso(loan.loanDate);
            return (
              <article
                key={book.id}
                className="flex flex-col justify-between gap-4 p-4 transition-colors hover:bg-neutral-50 dark:hover:bg-neutral-800/40 sm:flex-row sm:items-center"
              >
                <button
                  type="button"
                  onClick={() => onSelectBook(book)}
                  className="flex min-w-0 flex-1 items-center gap-4 text-left"
                >
                  <div className="w-12 shrink-0">
                    <BookCover
                      title={book.title}
                      authors={book.authors}
                      coverSrc={coverObjectUrls[book.id] || book.coverUrl}
                      size="sm"
                    />
                  </div>
                  <div className="min-w-0 flex-1 space-y-1">
                    <h3 className="truncate text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                      {book.title}
                    </h3>
                    <p className="truncate text-xs text-neutral-500 dark:text-neutral-400">
                      {book.authors.join(', ')}
                    </p>
                    <p className="text-xs font-medium text-neutral-700 dark:text-neutral-300">
                      Prestado a <span className="font-semibold">{loan.borrower}</span>{' '}
                      <span aria-hidden="true">·</span>{' '}
                      <span className="font-mono tabular-nums text-neutral-500 dark:text-neutral-400">
                        {formatShortDate(loan.loanDate)}
                      </span>{' '}
                      <span aria-hidden="true">·</span>{' '}
                      <span
                        className={`font-mono font-semibold tabular-nums ${
                          days >= 30
                            ? 'text-amber-600 dark:text-amber-400'
                            : 'text-neutral-700 dark:text-neutral-300'
                        }`}
                      >
                        {days} {days === 1 ? 'día' : 'días'}
                      </span>
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => onReturnLoan(book.id)}
                  className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-neutral-200 bg-white px-4 text-xs font-semibold text-neutral-900 transition-colors hover:bg-neutral-100 dark:border-neutral-700 dark:bg-neutral-950 dark:text-neutral-100 dark:hover:bg-neutral-800"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>Devuelto</span>
                </button>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
};
