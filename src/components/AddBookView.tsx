import React, { useCallback, useState } from 'react';
import { Check, Loader2, PenLine, Plus, ScanBarcode, Search } from 'lucide-react';
import {
  cleanIsbn,
  isValidIsbn,
  lookupBookByIsbn,
  searchOpenLibrary,
} from '../services/openLibrary';
import type { Book, BookDraft, OpenLibrarySearchHit, ReadingStatus } from '../types/book';
import { BookCover } from './BookCover';
import { IsbnScanner } from './IsbnScanner';

type AddMode = 'scanner' | 'search' | 'manual';

interface AddBookViewProps {
  existingBooks: Book[];
  isOnline: boolean;
  onAddBook: (draft: BookDraft, status: ReadingStatus) => Promise<Book>;
  onOpenBook: (book: Book) => void;
}

export const AddBookView: React.FC<AddBookViewProps> = ({
  existingBooks,
  isOnline,
  onAddBook,
  onOpenBook,
}) => {
  const [mode, setMode] = useState<AddMode>('scanner');

  // ISBN scanner + manual ISBN lookup state
  const [isbnInput, setIsbnInput] = useState('');
  const [isbnLoading, setIsbnLoading] = useState(false);
  const [isbnError, setIsbnError] = useState<string | null>(null);
  const [isbnDraft, setIsbnDraft] = useState<BookDraft | null>(null);
  const [isbnStatus, setIsbnStatus] = useState<ReadingStatus>('pendiente');
  const [addedFeedback, setAddedFeedback] = useState<string | null>(null);

  // Open Library text search state
  const [searchQuery, setSearchQuery] = useState('');
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchResults, setSearchResults] = useState<OpenLibrarySearchHit[]>([]);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [addedKeys, setAddedKeys] = useState<Record<string, boolean>>({});

  // Manual form state
  const [manualTitle, setManualTitle] = useState('');
  const [manualAuthors, setManualAuthors] = useState('');
  const [manualIsbn, setManualIsbn] = useState('');
  const [manualPublisher, setManualPublisher] = useState('');
  const [manualYear, setManualYear] = useState('');
  const [manualPages, setManualPages] = useState('');
  const [manualCoverUrl, setManualCoverUrl] = useState('');
  const [manualDescription, setManualDescription] = useState('');
  const [manualStatus, setManualStatus] = useState<ReadingStatus>('pendiente');

  const performIsbnLookup = useCallback(
    async (rawCode: string) => {
      const code = cleanIsbn(rawCode);
      setIsbnInput(code);
      setIsbnError(null);
      setIsbnDraft(null);
      setAddedFeedback(null);

      if (!code) {
        setIsbnError('Introduce o escanea un código ISBN.');
        return;
      }

      if (!isOnline) {
        setIsbnError('Sin conexión a internet. Puedes registrar este ISBN manualmente.');
        return;
      }

      setIsbnLoading(true);
      try {
        const draft = await lookupBookByIsbn(code);
        if (!draft) {
          setIsbnError(
            isValidIsbn(code)
              ? `No encontramos el ISBN ${code} en Open Library. Puedes crearlo manualmente.`
              : `No se encontraron resultados para ${code}. Comprueba el número o regístralo manualmente.`
          );
          return;
        }
        setIsbnDraft(draft);
      } catch {
        setIsbnError('Error al consultar Open Library. Inténtalo de nuevo o regístralo manualmente.');
      } finally {
        setIsbnLoading(false);
      }
    },
    [isOnline]
  );

  const handleSaveIsbnDraft = async () => {
    if (!isbnDraft) return;
    const saved = await onAddBook(isbnDraft, isbnStatus);
    setAddedFeedback(`"${saved.title}" añadido a tu biblioteca.`);
    setIsbnDraft(null);
    setIsbnInput('');
  };

  const prefillManualFromDraft = (draft: BookDraft) => {
    setManualTitle(draft.title);
    setManualAuthors(draft.authors.join(', '));
    setManualIsbn(draft.isbn || '');
    setManualPublisher(draft.publisher || '');
    setManualYear(draft.publishYear ? String(draft.publishYear) : '');
    setManualPages(draft.pageCount ? String(draft.pageCount) : '');
    setManualCoverUrl(draft.coverUrl || '');
    setManualDescription(draft.description || '');
    setMode('manual');
  };

  const handleOpenLibrarySearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) return;

    if (!isOnline) {
      setSearchError('Sin conexión a internet. Cambia a Registro manual para añadir libros offline.');
      return;
    }

    setSearchLoading(true);
    setSearchError(null);
    try {
      const hits = await searchOpenLibrary(q);
      setSearchResults(hits);
      if (hits.length === 0) {
        setSearchError('No se encontraron libros con esa búsqueda.');
      }
    } catch {
      setSearchError('No se pudo conectar con Open Library.');
    } finally {
      setSearchLoading(false);
    }
  };

  const handleQuickAddSearchHit = async (hit: OpenLibrarySearchHit) => {
    const draft: BookDraft = {
      title: hit.title,
      authors: hit.authors,
      isbn: hit.isbn,
      publisher: hit.publisher,
      publishYear: hit.publishYear,
      pageCount: hit.pageCount,
      coverUrl: hit.coverUrl,
      openLibraryKey: hit.key,
    };
    await onAddBook(draft, 'pendiente');
    setAddedKeys((prev) => ({ ...prev, [hit.key]: true }));
  };

  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualTitle.trim()) return;
    const authors = manualAuthors
      .split(',')
      .map((a) => a.trim())
      .filter(Boolean);

    const saved = await onAddBook(
      {
        title: manualTitle.trim(),
        authors: authors.length > 0 ? authors : ['Autor desconocido'],
        isbn: manualIsbn.trim() || undefined,
        publisher: manualPublisher.trim() || undefined,
        publishYear: manualYear ? Number(manualYear) || undefined : undefined,
        pageCount: manualPages ? Number(manualPages) || undefined : undefined,
        coverUrl: manualCoverUrl.trim() || undefined,
        description: manualDescription.trim() || undefined,
      },
      manualStatus
    );

    setManualTitle('');
    setManualAuthors('');
    setManualIsbn('');
    setManualPublisher('');
    setManualYear('');
    setManualPages('');
    setManualCoverUrl('');
    setManualDescription('');
    setAddedFeedback(`"${saved.title}" guardado en tu biblioteca.`);
    onOpenBook(saved);
  };

  const existingIsbnSet = new Set(existingBooks.map((b) => cleanIsbn(b.isbn || '')).filter(Boolean));

  return (
    <section className="space-y-6">
      <header className="border-b border-neutral-200 pb-4 dark:border-neutral-800">
        <h1 className="text-2xl font-bold tracking-tight text-neutral-900 dark:text-neutral-100">
          Añadir libro
        </h1>
        <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">
          Escanea el código de barras ISBN, busca en Open Library o registra una ficha manual sin conexión.
        </p>
      </header>

      {/* Mode Switcher */}
      <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-neutral-100 p-1 dark:bg-neutral-900">
        <button
          type="button"
          onClick={() => setMode('scanner')}
          className={`inline-flex min-h-[44px] items-center justify-center gap-2 whitespace-nowrap rounded-lg px-2 text-xs font-semibold transition-colors ${
            mode === 'scanner'
              ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-950'
              : 'text-neutral-600 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-neutral-100'
          }`}
        >
          <ScanBarcode className="h-4 w-4 shrink-0" />
          <span className="truncate">Escáner ISBN</span>
        </button>

        <button
          type="button"
          onClick={() => setMode('search')}
          className={`inline-flex min-h-[44px] items-center justify-center gap-2 whitespace-nowrap rounded-lg px-2 text-xs font-semibold transition-colors ${
            mode === 'search'
              ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-950'
              : 'text-neutral-600 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-neutral-100'
          }`}
        >
          <Search className="h-4 w-4 shrink-0" />
          <span className="truncate">Open Library</span>
        </button>

        <button
          type="button"
          onClick={() => setMode('manual')}
          className={`inline-flex min-h-[44px] items-center justify-center gap-2 whitespace-nowrap rounded-lg px-2 text-xs font-semibold transition-colors ${
            mode === 'manual'
              ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-950'
              : 'text-neutral-600 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-neutral-100'
          }`}
        >
          <PenLine className="h-4 w-4 shrink-0" />
          <span className="truncate">Manual</span>
        </button>
      </div>

      {addedFeedback && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-xl border border-neutral-200 bg-white px-4 py-3 text-xs font-medium text-neutral-900 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-100"
        >
          <span>{addedFeedback}</span>
          <button
            type="button"
            onClick={() => setAddedFeedback(null)}
            className="min-h-[44px] px-2 text-neutral-500 hover:text-neutral-900 dark:hover:text-white"
          >
            Cerrar
          </button>
        </div>
      )}

      {/* Mode 1: Camera Scanner + Manual ISBN */}
      {mode === 'scanner' && (
        <div className="space-y-5">
          <IsbnScanner active={mode === 'scanner'} onDetected={(code) => void performIsbnLookup(code)} />

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void performIsbnLookup(isbnInput);
            }}
            className="flex flex-col gap-2 sm:flex-row"
          >
            <input
              type="text"
              inputMode="numeric"
              value={isbnInput}
              onChange={(e) => setIsbnInput(e.target.value)}
              placeholder="O escribe el ISBN-13 / ISBN-10 (ej. 9788497592208)"
              aria-label="Código ISBN manual"
              className="min-h-[44px] flex-1 rounded-xl border border-neutral-200 bg-white px-4 font-mono text-sm text-neutral-900 placeholder:font-sans placeholder:text-neutral-400 outline-none focus:border-neutral-900 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-100 dark:placeholder:text-neutral-500 dark:focus:border-white"
            />
            <button
              type="submit"
              disabled={isbnLoading}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-neutral-900 px-5 text-xs font-semibold text-white transition-colors hover:bg-neutral-800 disabled:opacity-50 dark:bg-white dark:text-neutral-950 dark:hover:bg-neutral-200"
            >
              {isbnLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
              <span>Buscar ISBN</span>
            </button>
          </form>

          {isbnError && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900">
              <p className="text-xs text-neutral-700 dark:text-neutral-300">{isbnError}</p>
              <button
                type="button"
                onClick={() => {
                  setManualIsbn(cleanIsbn(isbnInput));
                  setMode('manual');
                }}
                className="min-h-[44px] whitespace-nowrap rounded-xl border border-neutral-200 px-4 text-xs font-semibold text-neutral-900 hover:bg-neutral-100 dark:border-neutral-700 dark:text-neutral-100 dark:hover:bg-neutral-800"
              >
                Crear ficha manual
              </button>
            </div>
          )}

          {isbnDraft && (
            <div className="rounded-2xl border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900 sm:p-5">
              <div className="flex flex-col gap-4 sm:flex-row">
                <div className="w-28 shrink-0">
                  <BookCover title={isbnDraft.title} authors={isbnDraft.authors} coverSrc={isbnDraft.coverUrl} />
                </div>
                <div className="min-w-0 flex-1 space-y-2">
                  <h2 className="text-lg font-bold tracking-tight text-neutral-900 dark:text-neutral-100">
                    {isbnDraft.title}
                  </h2>
                  <p className="text-sm text-neutral-600 dark:text-neutral-400">{isbnDraft.authors.join(', ')}</p>
                  <p className="font-mono text-xs text-neutral-500 tabular-nums dark:text-neutral-400">
                    {[
                      isbnDraft.isbn ? `ISBN ${isbnDraft.isbn}` : null,
                      isbnDraft.publishYear,
                      isbnDraft.pageCount ? `${isbnDraft.pageCount} págs.` : null,
                      isbnDraft.publisher,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                  {isbnDraft.isbn && existingIsbnSet.has(cleanIsbn(isbnDraft.isbn)) && (
                    <p className="text-xs font-medium text-amber-700 dark:text-amber-400">
                      Ya tienes un ejemplar con este ISBN en tu biblioteca.
                    </p>
                  )}
                  {isbnDraft.description && (
                    <p className="line-clamp-3 text-xs leading-relaxed text-neutral-600 dark:text-neutral-300">
                      {isbnDraft.description}
                    </p>
                  )}
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-neutral-200 pt-4 dark:border-neutral-800">
                <div className="flex items-center gap-1 rounded-xl bg-neutral-100 p-1 dark:bg-neutral-950">
                  {(['pendiente', 'leyendo', 'leido'] as const).map((status) => (
                    <button
                      key={status}
                      type="button"
                      onClick={() => setIsbnStatus(status)}
                      className={`min-h-[44px] rounded-lg px-3 text-xs font-semibold capitalize transition-colors ${
                        isbnStatus === status
                          ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-950'
                          : 'text-neutral-600 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-neutral-100'
                      }`}
                    >
                      {status === 'leido' ? 'Leído' : status}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => prefillManualFromDraft(isbnDraft)}
                    className="min-h-[44px] rounded-xl border border-neutral-200 px-4 text-xs font-medium text-neutral-700 hover:bg-neutral-100 dark:border-neutral-800 dark:text-neutral-300 dark:hover:bg-neutral-800"
                  >
                    Editar antes
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleSaveIsbnDraft()}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-neutral-900 px-5 text-xs font-semibold text-white hover:bg-neutral-800 dark:bg-white dark:text-neutral-950 dark:hover:bg-neutral-200"
                  >
                    <Plus className="h-4 w-4" />
                    <span>Añadir a mi biblioteca</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Mode 2: Open Library Search */}
      {mode === 'search' && (
        <div className="space-y-4">
          <form onSubmit={handleOpenLibrarySearch} className="flex flex-col gap-2 sm:flex-row">
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Título, autor o palabras clave (ej. Borges Ficciones)"
              aria-label="Buscar libro en Open Library"
              className="min-h-[44px] flex-1 rounded-xl border border-neutral-200 bg-white px-4 text-sm text-neutral-900 placeholder:text-neutral-400 outline-none focus:border-neutral-900 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-100 dark:placeholder:text-neutral-500 dark:focus:border-white"
            />
            <button
              type="submit"
              disabled={searchLoading}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-neutral-900 px-5 text-xs font-semibold text-white transition-colors hover:bg-neutral-800 disabled:opacity-50 dark:bg-white dark:text-neutral-950 dark:hover:bg-neutral-200"
            >
              {searchLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
              <span>Buscar</span>
            </button>
          </form>

          {searchError && (
            <p className="text-xs font-medium text-neutral-600 dark:text-neutral-400">{searchError}</p>
          )}

          {searchResults.length > 0 && (
            <div className="divide-y divide-neutral-200 overflow-hidden rounded-2xl border border-neutral-200 bg-white dark:divide-neutral-800 dark:border-neutral-800 dark:bg-neutral-900">
              {searchResults.map((hit) => {
                const isAdded = Boolean(addedKeys[hit.key]);
                return (
                  <article key={hit.key} className="flex items-center justify-between gap-4 p-3.5 sm:p-4">
                    <div className="flex min-w-0 flex-1 items-center gap-3.5">
                      <div className="w-12 shrink-0">
                        <BookCover title={hit.title} authors={hit.authors} coverSrc={hit.coverUrl} size="sm" />
                      </div>
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <h3 className="truncate text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                          {hit.title}
                        </h3>
                        <p className="truncate text-xs text-neutral-600 dark:text-neutral-400">
                          {hit.authors.join(', ')}
                        </p>
                        <p className="truncate font-mono text-[11px] text-neutral-500 tabular-nums dark:text-neutral-400">
                          {[hit.publishYear, hit.pageCount ? `${hit.pageCount} págs.` : null, hit.isbn]
                            .filter(Boolean)
                            .join(' · ')}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={isAdded}
                      onClick={() => void handleQuickAddSearchHit(hit)}
                      className={`inline-flex min-h-[44px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl px-4 text-xs font-semibold transition-colors ${
                        isAdded
                          ? 'border border-neutral-200 bg-neutral-100 text-neutral-600 dark:border-neutral-800 dark:bg-neutral-950 dark:text-neutral-400'
                          : 'bg-neutral-900 text-white hover:bg-neutral-800 dark:bg-white dark:text-neutral-950 dark:hover:bg-neutral-200'
                      }`}
                    >
                      {isAdded ? (
                        <>
                          <Check className="h-4 w-4" />
                          <span>Añadido</span>
                        </>
                      ) : (
                        <>
                          <Plus className="h-4 w-4" />
                          <span>Añadir</span>
                        </>
                      )}
                    </button>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Mode 3: Full Manual Entry (works 100% Offline) */}
      {mode === 'manual' && (
        <form
          onSubmit={handleManualSubmit}
          className="space-y-4 rounded-2xl border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900 sm:p-6"
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block space-y-1.5 sm:col-span-2">
              <span className="text-xs font-medium text-neutral-600 dark:text-neutral-400">Título *</span>
              <input
                type="text"
                required
                value={manualTitle}
                onChange={(e) => setManualTitle(e.target.value)}
                placeholder="Nombre del libro"
                className="min-h-[44px] w-full rounded-xl border border-neutral-200 bg-neutral-50 px-3.5 text-sm text-neutral-900 outline-none focus:border-neutral-900 dark:border-neutral-800 dark:bg-neutral-950 dark:text-neutral-100 dark:focus:border-white"
              />
            </label>

            <label className="block space-y-1.5 sm:col-span-2">
              <span className="text-xs font-medium text-neutral-600 dark:text-neutral-400">
                Autor o autores (separados por coma)
              </span>
              <input
                type="text"
                value={manualAuthors}
                onChange={(e) => setManualAuthors(e.target.value)}
                placeholder="Ej. Ursula K. Le Guin"
                className="min-h-[44px] w-full rounded-xl border border-neutral-200 bg-neutral-50 px-3.5 text-sm text-neutral-900 outline-none focus:border-neutral-900 dark:border-neutral-800 dark:bg-neutral-950 dark:text-neutral-100 dark:focus:border-white"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-neutral-600 dark:text-neutral-400">ISBN</span>
              <input
                type="text"
                inputMode="numeric"
                value={manualIsbn}
                onChange={(e) => setManualIsbn(e.target.value)}
                placeholder="978..."
                className="min-h-[44px] w-full rounded-xl border border-neutral-200 bg-neutral-50 px-3.5 font-mono text-sm text-neutral-900 outline-none focus:border-neutral-900 dark:border-neutral-800 dark:bg-neutral-950 dark:text-neutral-100 dark:focus:border-white"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-neutral-600 dark:text-neutral-400">Editorial</span>
              <input
                type="text"
                value={manualPublisher}
                onChange={(e) => setManualPublisher(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-neutral-200 bg-neutral-50 px-3.5 text-sm text-neutral-900 outline-none focus:border-neutral-900 dark:border-neutral-800 dark:bg-neutral-950 dark:text-neutral-100 dark:focus:border-white"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-neutral-600 dark:text-neutral-400">Año</span>
              <input
                type="number"
                inputMode="numeric"
                value={manualYear}
                onChange={(e) => setManualYear(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-neutral-200 bg-neutral-50 px-3.5 font-mono text-sm text-neutral-900 outline-none focus:border-neutral-900 dark:border-neutral-800 dark:bg-neutral-950 dark:text-neutral-100 dark:focus:border-white"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-neutral-600 dark:text-neutral-400">Páginas</span>
              <input
                type="number"
                inputMode="numeric"
                value={manualPages}
                onChange={(e) => setManualPages(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-neutral-200 bg-neutral-50 px-3.5 font-mono text-sm text-neutral-900 outline-none focus:border-neutral-900 dark:border-neutral-800 dark:bg-neutral-950 dark:text-neutral-100 dark:focus:border-white"
              />
            </label>

            <label className="block space-y-1.5 sm:col-span-2">
              <span className="text-xs font-medium text-neutral-600 dark:text-neutral-400">
                URL de portada (opcional)
              </span>
              <input
                type="url"
                value={manualCoverUrl}
                onChange={(e) => setManualCoverUrl(e.target.value)}
                placeholder="https://..."
                className="min-h-[44px] w-full rounded-xl border border-neutral-200 bg-neutral-50 px-3.5 text-sm text-neutral-900 outline-none focus:border-neutral-900 dark:border-neutral-800 dark:bg-neutral-950 dark:text-neutral-100 dark:focus:border-white"
              />
            </label>

            <label className="block space-y-1.5 sm:col-span-2">
              <span className="text-xs font-medium text-neutral-600 dark:text-neutral-400">Sinopsis</span>
              <textarea
                rows={3}
                value={manualDescription}
                onChange={(e) => setManualDescription(e.target.value)}
                className="w-full rounded-xl border border-neutral-200 bg-neutral-50 p-3.5 text-sm leading-relaxed text-neutral-900 outline-none focus:border-neutral-900 dark:border-neutral-800 dark:bg-neutral-950 dark:text-neutral-100 dark:focus:border-white"
              />
            </label>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <div className="flex items-center gap-1 rounded-xl bg-neutral-100 p-1 dark:bg-neutral-950">
              {(['pendiente', 'leyendo', 'leido'] as const).map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => setManualStatus(status)}
                  className={`min-h-[44px] rounded-lg px-3 text-xs font-semibold capitalize transition-colors ${
                    manualStatus === status
                      ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-950'
                      : 'text-neutral-600 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-neutral-100'
                  }`}
                >
                  {status === 'leido' ? 'Leído' : status}
                </button>
              ))}
            </div>

            <button
              type="submit"
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-neutral-900 px-5 text-xs font-semibold text-white transition-colors hover:bg-neutral-800 dark:bg-white dark:text-neutral-950 dark:hover:bg-neutral-200"
            >
              <Plus className="h-4 w-4" />
              <span>Guardar libro</span>
            </button>
          </div>
        </form>
      )}
    </section>
  );
};
