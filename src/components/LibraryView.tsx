import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Download,
  LayoutGrid,
  List,
  Plus,
  Search,
  Star,
  Upload,
  UserCheck,
} from 'lucide-react';
import type { Book, LibraryFilter, ReadingStatus, SortOrder } from '../types/book';
import { daysBetweenIso } from '../utils/dates';
import { BookCover } from './BookCover';

interface LibraryViewProps {
  books: Book[];
  isLoading: boolean;
  coverObjectUrls: Record<string, string>;
  filter: LibraryFilter;
  onFilterChange: (filter: LibraryFilter) => void;
  onSelectBook: (book: Book) => void;
  onGoToAdd: () => void;
  onExportBackup: () => Promise<string>;
  onImportBackup: (json: string) => Promise<{ added: number; updated: number }>;
}

const FILTER_OPTIONS: Array<{ value: LibraryFilter; label: string }> = [
  { value: 'todos', label: 'Todos' },
  { value: 'pendiente', label: 'Pendiente' },
  { value: 'leyendo', label: 'Leyendo' },
  { value: 'leido', label: 'Leído' },
  { value: 'prestados', label: 'Prestados' },
];

const STATUS_LABELS: Record<ReadingStatus, string> = {
  pendiente: 'Pendiente',
  leyendo: 'Leyendo',
  leido: 'Leído',
};

export const LibraryView: React.FC<LibraryViewProps> = ({
  books,
  isLoading,
  coverObjectUrls,
  filter,
  onFilterChange,
  onSelectBook,
  onGoToAdd,
  onExportBackup,
  onImportBackup,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [sortOrder, setSortOrder] = useState<SortOrder>('recientes');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [backupMessage, setBackupMessage] = useState<string | null>(null);

  const counts = useMemo(() => {
    return {
      todos: books.length,
      pendiente: books.filter((b) => b.status === 'pendiente').length,
      leyendo: books.filter((b) => b.status === 'leyendo').length,
      leido: books.filter((b) => b.status === 'leido').length,
      prestados: books.filter((b) => b.loan !== null).length,
    };
  }, [books]);

  const filteredBooks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const list = books.filter((book) => {
      if (filter === 'prestados') {
        if (!book.loan) return false;
      } else if (filter !== 'todos') {
        if (book.status !== filter) return false;
      }

      if (!q) return true;

      const haystack = [
        book.title,
        book.authors.join(' '),
        book.isbn || '',
        book.notes,
        book.loan?.borrower || '',
        book.publisher || '',
      ]
        .join(' ')
        .toLowerCase();

      return haystack.includes(q);
    });

    return [...list].sort((a, b) => {
      switch (sortOrder) {
        case 'titulo':
          return a.title.localeCompare(b.title, 'es');
        case 'puntuacion':
          if (b.rating !== a.rating) return b.rating - a.rating;
          return b.updatedAt - a.updatedAt;
        case 'antiguos':
          return a.createdAt - b.createdAt;
        case 'recientes':
        default:
          return b.createdAt - a.createdAt;
      }
    });
  }, [books, filter, searchQuery, sortOrder]);

  const handleExport = async () => {
    const json = await onExportBackup();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `biblioteca-xiviot-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
    setBackupMessage('Copia de seguridad JSON exportada.');
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const { added, updated } = await onImportBackup(text);
      setBackupMessage(`Importación completada: ${added} añadidos, ${updated} actualizados.`);
    } catch {
      setBackupMessage('No se pudo importar el archivo JSON. Verifica su formato.');
    } finally {
      e.target.value = '';
    }
  };

  if (isLoading) {
    return (
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5">
        {Array.from({ length: 5 }).map((_, idx) => (
          <div
            key={idx}
            className="aspect-[2/3] animate-pulse rounded-xl border border-neutral-200 bg-neutral-100 dark:border-neutral-800 dark:bg-neutral-900"
          />
        ))}
      </div>
    );
  }

  return (
    <section className="space-y-5">
      {/* Header + Primary CTA */}
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-neutral-200 pb-4 dark:border-neutral-800">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-neutral-900 dark:text-neutral-100">
            Mi colección
          </h1>
          <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">
            Búsqueda instantánea y catálogo completo disponible 100 % sin conexión.
          </p>
        </div>

        <button
          type="button"
          onClick={onGoToAdd}
          className="inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-xl bg-neutral-900 px-4 text-xs font-semibold text-white transition-colors hover:bg-neutral-800 dark:bg-white dark:text-neutral-950 dark:hover:bg-neutral-200"
        >
          <Plus className="h-4 w-4" />
          <span>Añadir libro</span>
        </button>
      </div>

      {/* Offline Search & Sort Controls */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Buscar por título, autor, ISBN, notas o préstamo..."
            aria-label="Buscar dentro de tu biblioteca"
            className="min-h-[44px] w-full rounded-xl border border-neutral-200 bg-white pl-10 pr-4 text-sm text-neutral-900 placeholder:text-neutral-400 outline-none focus:border-neutral-900 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-100 dark:placeholder:text-neutral-500 dark:focus:border-white"
          />
        </div>

        <div className="flex items-center gap-2">
          <select
            value={sortOrder}
            onChange={(e) => setSortOrder(e.target.value as SortOrder)}
            aria-label="Ordenar colección"
            className="min-h-[44px] flex-1 rounded-xl border border-neutral-200 bg-white px-3 text-xs font-medium text-neutral-800 outline-none focus:border-neutral-900 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-200 dark:focus:border-white sm:flex-initial"
          >
            <option value="recientes">Recientes</option>
            <option value="titulo">Título A–Z</option>
            <option value="puntuacion">Mejor puntuados</option>
            <option value="antiguos">Más antiguos</option>
          </select>

          <div className="flex items-center rounded-xl border border-neutral-200 bg-white p-0.5 dark:border-neutral-800 dark:bg-neutral-900">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              aria-label="Vista en cuadrícula"
              aria-pressed={viewMode === 'grid'}
              className={`flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg transition-colors ${
                viewMode === 'grid'
                  ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-950'
                  : 'text-neutral-500 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-white'
              }`}
            >
              <LayoutGrid className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              aria-label="Vista en lista"
              aria-pressed={viewMode === 'list'}
              className={`flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg transition-colors ${
                viewMode === 'list'
                  ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-950'
                  : 'text-neutral-500 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-white'
              }`}
            >
              <List className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Filter Bar (always handy on mobile, synced with sidebar on desktop) */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {FILTER_OPTIONS.map((opt) => {
          const active = filter === opt.value;
          return (
            <button
              key={opt.value}
              type="button"
              onClick={() => onFilterChange(opt.value)}
              className={`inline-flex min-h-[44px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl px-3.5 text-xs font-medium transition-colors ${
                active
                  ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-950'
                  : 'border border-neutral-200 bg-white text-neutral-600 hover:text-neutral-900 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-400 dark:hover:text-neutral-100'
              }`}
            >
              <span>{opt.label}</span>
              <span className="font-mono text-[11px] opacity-70 tabular-nums">{counts[opt.value]}</span>
            </button>
          );
        })}
      </div>

      {/* Empty Library State (no fictional books preloaded) */}
      {books.length === 0 ? (
        <div className="rounded-2xl border border-neutral-200 bg-white px-6 py-16 text-center dark:border-neutral-800 dark:bg-neutral-900">
          <BookOpen className="mx-auto h-9 w-9 text-neutral-400" strokeWidth={1.5} />
          <h2 className="mt-3 text-lg font-semibold text-neutral-900 dark:text-neutral-100">
            Tu biblioteca está vacía
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-neutral-500 dark:text-neutral-400">
            Escanea el código de barras ISBN de tu primer libro, búscalo en Open Library o añade una ficha manual.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={onGoToAdd}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-neutral-900 px-5 text-xs font-semibold text-white hover:bg-neutral-800 dark:bg-white dark:text-neutral-950 dark:hover:bg-neutral-200"
            >
              <Plus className="h-4 w-4" />
              <span>Catalogar primer libro</span>
            </button>
            <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl border border-neutral-200 px-4 text-xs font-medium text-neutral-700 hover:bg-neutral-100 dark:border-neutral-800 dark:text-neutral-300 dark:hover:bg-neutral-800">
              <Upload className="h-4 w-4" />
              <span>Importar JSON</span>
              <input type="file" accept="application/json" onChange={handleImportFile} className="sr-only" />
            </label>
          </div>
        </div>
      ) : filteredBooks.length === 0 ? (
        <div className="rounded-2xl border border-neutral-200 bg-white px-6 py-12 text-center dark:border-neutral-800 dark:bg-neutral-900">
          <p className="text-sm font-medium text-neutral-700 dark:text-neutral-300">
            No hay libros que coincidan con tu búsqueda o filtro actual.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              onFilterChange('todos');
            }}
            className="mt-4 inline-flex min-h-[44px] items-center rounded-xl border border-neutral-200 px-4 text-xs font-semibold text-neutral-900 hover:bg-neutral-100 dark:border-neutral-800 dark:text-neutral-100 dark:hover:bg-neutral-800"
          >
            Limpiar filtros
          </button>
        </div>
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5">
          {filteredBooks.map((book) => {
            const loanDays = book.loan ? daysBetweenIso(book.loan.loanDate) : null;
            return (
              <button
                key={book.id}
                type="button"
                onClick={() => onSelectBook(book)}
                className="group flex flex-col text-left focus:outline-none"
              >
                <div className="w-full transition-transform duration-150 group-hover:-translate-y-0.5">
                  <BookCover
                    title={book.title}
                    authors={book.authors}
                    coverSrc={coverObjectUrls[book.id] || book.coverUrl}
                  />
                </div>
                <div className="mt-2.5 space-y-0.5">
                  <h3 className="line-clamp-2 text-sm font-semibold leading-snug text-neutral-900 group-hover:underline dark:text-neutral-100">
                    {book.title}
                  </h3>
                  <p className="truncate text-xs text-neutral-500 dark:text-neutral-400">
                    {book.authors.join(', ')}
                  </p>
                  <div className="flex flex-wrap items-center gap-x-1.5 pt-0.5 text-[11px] text-neutral-500 dark:text-neutral-400">
                    <span className="font-medium text-neutral-700 dark:text-neutral-300">
                      {STATUS_LABELS[book.status]}
                    </span>
                    {book.rating > 0 && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-0.5 font-mono tabular-nums">
                          <Star className="h-3 w-3 fill-neutral-900 text-neutral-900 dark:fill-white dark:text-white" />
                          {book.rating}
                        </span>
                      </>
                    )}
                  </div>
                  {book.loan && (
                    <p className="flex items-center gap-1 pt-0.5 text-[11px] font-semibold text-amber-700 dark:text-amber-400">
                      <UserCheck className="h-3 w-3 shrink-0" />
                      <span className="truncate">
                        {book.loan.borrower} · <span className="font-mono tabular-nums">{loanDays}d</span>
                      </span>
                    </p>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      ) : (
        <div className="divide-y divide-neutral-200 overflow-hidden rounded-2xl border border-neutral-200 bg-white dark:divide-neutral-800 dark:border-neutral-800 dark:bg-neutral-900">
          {filteredBooks.map((book) => {
            const loanDays = book.loan ? daysBetweenIso(book.loan.loanDate) : null;
            return (
              <button
                key={book.id}
                type="button"
                onClick={() => onSelectBook(book)}
                className="flex w-full items-center gap-4 p-3.5 text-left transition-colors hover:bg-neutral-50 dark:hover:bg-neutral-800/40 sm:p-4"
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
                  <div className="flex flex-wrap items-center gap-x-2 text-[11px] text-neutral-500 dark:text-neutral-400">
                    <span className="font-medium text-neutral-700 dark:text-neutral-300">
                      {STATUS_LABELS[book.status]}
                    </span>
                    {book.rating > 0 && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">{book.rating}/5</span>
                      </>
                    )}
                    {book.isbn && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">{book.isbn}</span>
                      </>
                    )}
                    {book.loan && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-semibold text-amber-700 dark:text-amber-400">
                          Prestado a {book.loan.borrower} ({loanDays}d)
                        </span>
                      </>
                    )}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Discreet Local Backup Bar */}
      {books.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-neutral-200 pt-4 text-xs text-neutral-500 dark:border-neutral-800 dark:text-neutral-400">
          <span>{backupMessage || 'Copia de seguridad local (JSON)'}</span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void handleExport()}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-neutral-200 bg-white px-3.5 font-medium text-neutral-700 transition-colors hover:bg-neutral-100 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300 dark:hover:bg-neutral-800"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Exportar</span>
            </button>
            <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl border border-neutral-200 bg-white px-3.5 font-medium text-neutral-700 transition-colors hover:bg-neutral-100 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300 dark:hover:bg-neutral-800">
              <Upload className="h-3.5 w-3.5" />
              <span>Importar</span>
              <input type="file" accept="application/json" onChange={handleImportFile} className="sr-only" />
            </label>
          </div>
        </div>
      )}
    </section>
  );
};
