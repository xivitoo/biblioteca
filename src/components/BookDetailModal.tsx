import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Edit3,
  RotateCcw,
  Star,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import type { Book, LoanInfo, ReadingStatus } from '../types/book';
import { daysBetweenIso, formatShortDate, todayIsoDate } from '../utils/dates';
import { BookCover } from './BookCover';

interface BookDetailModalProps {
  book: Book;
  coverSrc?: string;
  onClose: () => void;
  onUpdate: (bookId: string, patch: Partial<Book>) => Promise<unknown>;
  onSetLoan: (bookId: string, loan: LoanInfo | null) => Promise<unknown>;
  onDelete: (bookId: string) => Promise<void>;
}

const STATUS_OPTIONS: Array<{ value: ReadingStatus; label: string }> = [
  { value: 'pendiente', label: 'Pendiente' },
  { value: 'leyendo', label: 'Leyendo' },
  { value: 'leido', label: 'Leído' },
];

export const BookDetailModal: React.FC<BookDetailModalProps> = ({
  book,
  coverSrc,
  onClose,
  onUpdate,
  onSetLoan,
  onDelete,
}) => {
  const [notes, setNotes] = useState(book.notes);
  const [currentPageInput, setCurrentPageInput] = useState(book.currentPage ? String(book.currentPage) : '');
  const [readDateInput, setReadDateInput] = useState(book.readDate || todayIsoDate());

  const [borrowerInput, setBorrowerInput] = useState(book.loan?.borrower || '');
  const [loanDateInput, setLoanDateInput] = useState(book.loan?.loanDate || todayIsoDate());

  const [isEditingMeta, setIsEditingMeta] = useState(false);
  const [editTitle, setEditTitle] = useState(book.title);
  const [editAuthors, setEditAuthors] = useState(book.authors.join(', '));
  const [editIsbn, setEditIsbn] = useState(book.isbn || '');
  const [editPublisher, setEditPublisher] = useState(book.publisher || '');
  const [editYear, setEditYear] = useState(book.publishYear ? String(book.publishYear) : '');
  const [editPages, setEditPages] = useState(book.pageCount ? String(book.pageCount) : '');
  const [editCoverUrl, setEditCoverUrl] = useState(book.coverUrl || '');
  const [editDescription, setEditDescription] = useState(book.description || '');

  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    setNotes(book.notes);
    setCurrentPageInput(book.currentPage ? String(book.currentPage) : '');
    setReadDateInput(book.readDate || todayIsoDate());
    setBorrowerInput(book.loan?.borrower || '');
    setLoanDateInput(book.loan?.loanDate || todayIsoDate());
    setEditTitle(book.title);
    setEditAuthors(book.authors.join(', '));
    setEditIsbn(book.isbn || '');
    setEditPublisher(book.publisher || '');
    setEditYear(book.publishYear ? String(book.publishYear) : '');
    setEditPages(book.pageCount ? String(book.pageCount) : '');
    setEditCoverUrl(book.coverUrl || '');
    setEditDescription(book.description || '');
    setConfirmDelete(false);
  }, [book]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const handleStatusChange = (nextStatus: ReadingStatus) => {
    const patch: Partial<Book> = { status: nextStatus };
    if (nextStatus === 'leido' && !book.readDate) {
      const today = todayIsoDate();
      setReadDateInput(today);
      patch.readDate = today;
    }
    void onUpdate(book.id, patch);
  };

  const handleNotesChange = (value: string) => {
    setNotes(value);
    void onUpdate(book.id, { notes: value });
  };

  const handleRating = (star: number) => {
    const nextRating = book.rating === star ? 0 : star;
    void onUpdate(book.id, { rating: nextRating });
  };

  const handleSaveMeta = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTitle.trim()) return;
    const authors = editAuthors
      .split(',')
      .map((a) => a.trim())
      .filter(Boolean);

    void onUpdate(book.id, {
      title: editTitle.trim(),
      authors: authors.length > 0 ? authors : ['Autor desconocido'],
      isbn: editIsbn.trim() || undefined,
      publisher: editPublisher.trim() || undefined,
      publishYear: editYear ? Number(editYear) || undefined : undefined,
      pageCount: editPages ? Number(editPages) || undefined : undefined,
      coverUrl: editCoverUrl.trim() || undefined,
      description: editDescription.trim() || undefined,
    });
    setIsEditingMeta(false);
  };

  const handleLoanSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!borrowerInput.trim()) return;
    void onSetLoan(book.id, {
      borrower: borrowerInput.trim(),
      loanDate: loanDateInput || todayIsoDate(),
    });
  };

  const handleReturnBook = () => {
    setBorrowerInput('');
    setLoanDateInput(todayIsoDate());
    void onSetLoan(book.id, null);
  };

  const loanDays = book.loan ? daysBetweenIso(book.loan.loanDate) : 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-xs sm:items-center sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="book-detail-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-t-3xl border border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-950 sm:rounded-2xl">
        {/* Top Bar */}
        <div className="flex items-center justify-between gap-3 border-b border-neutral-200 px-4 py-3 dark:border-neutral-800 sm:px-6">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl px-2 text-xs font-medium text-neutral-600 transition-colors hover:bg-neutral-100 hover:text-neutral-900 dark:text-neutral-400 dark:hover:bg-neutral-900 dark:hover:text-neutral-100"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Volver</span>
          </button>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setIsEditingMeta((v) => !v)}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-3 text-xs font-medium text-neutral-700 transition-colors hover:bg-neutral-100 dark:text-neutral-300 dark:hover:bg-neutral-900"
            >
              <Edit3 className="h-4 w-4" />
              <span>{isEditingMeta ? 'Cancelar edición' : 'Editar ficha'}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar ficha del libro"
              className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-neutral-500 transition-colors hover:bg-neutral-100 hover:text-neutral-900 dark:text-neutral-400 dark:hover:bg-neutral-900 dark:hover:text-neutral-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 space-y-6 overflow-y-auto p-4 sm:p-6">
          {isEditingMeta ? (
            <form onSubmit={handleSaveMeta} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block space-y-1.5 sm:col-span-2">
                  <span className="text-xs font-medium text-neutral-600 dark:text-neutral-400">Título *</span>
                  <input
                    type="text"
                    required
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    className="min-h-[44px] w-full rounded-xl border border-neutral-200 bg-neutral-50 px-3.5 text-sm text-neutral-900 outline-none focus:border-neutral-900 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-100 dark:focus:border-white"
                  />
                </label>

                <label className="block space-y-1.5 sm:col-span-2">
                  <span className="text-xs font-medium text-neutral-600 dark:text-neutral-400">
                    Autores (separados por coma)
                  </span>
                  <input
                    type="text"
                    value={editAuthors}
                    onChange={(e) => setEditAuthors(e.target.value)}
                    className="min-h-[44px] w-full rounded-xl border border-neutral-200 bg-neutral-50 px-3.5 text-sm text-neutral-900 outline-none focus:border-neutral-900 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-100 dark:focus:border-white"
                  />
                </label>

                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-neutral-600 dark:text-neutral-400">ISBN</span>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={editIsbn}
                    onChange={(e) => setEditIsbn(e.target.value)}
                    className="min-h-[44px] w-full rounded-xl border border-neutral-200 bg-neutral-50 px-3.5 font-mono text-sm text-neutral-900 outline-none focus:border-neutral-900 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-100 dark:focus:border-white"
                  />
                </label>

                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-neutral-600 dark:text-neutral-400">Editorial</span>
                  <input
                    type="text"
                    value={editPublisher}
                    onChange={(e) => setEditPublisher(e.target.value)}
                    className="min-h-[44px] w-full rounded-xl border border-neutral-200 bg-neutral-50 px-3.5 text-sm text-neutral-900 outline-none focus:border-neutral-900 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-100 dark:focus:border-white"
                  />
                </label>

                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-neutral-600 dark:text-neutral-400">Año</span>
                  <input
                    type="number"
                    inputMode="numeric"
                    value={editYear}
                    onChange={(e) => setEditYear(e.target.value)}
                    className="min-h-[44px] w-full rounded-xl border border-neutral-200 bg-neutral-50 px-3.5 font-mono text-sm text-neutral-900 outline-none focus:border-neutral-900 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-100 dark:focus:border-white"
                  />
                </label>

                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-neutral-600 dark:text-neutral-400">Páginas</span>
                  <input
                    type="number"
                    inputMode="numeric"
                    value={editPages}
                    onChange={(e) => setEditPages(e.target.value)}
                    className="min-h-[44px] w-full rounded-xl border border-neutral-200 bg-neutral-50 px-3.5 font-mono text-sm text-neutral-900 outline-none focus:border-neutral-900 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-100 dark:focus:border-white"
                  />
                </label>

                <label className="block space-y-1.5 sm:col-span-2">
                  <span className="text-xs font-medium text-neutral-600 dark:text-neutral-400">URL de portada</span>
                  <input
                    type="url"
                    value={editCoverUrl}
                    onChange={(e) => setEditCoverUrl(e.target.value)}
                    className="min-h-[44px] w-full rounded-xl border border-neutral-200 bg-neutral-50 px-3.5 text-sm text-neutral-900 outline-none focus:border-neutral-900 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-100 dark:focus:border-white"
                  />
                </label>

                <label className="block space-y-1.5 sm:col-span-2">
                  <span className="text-xs font-medium text-neutral-600 dark:text-neutral-400">Sinopsis</span>
                  <textarea
                    rows={4}
                    value={editDescription}
                    onChange={(e) => setEditDescription(e.target.value)}
                    className="w-full rounded-xl border border-neutral-200 bg-neutral-50 p-3.5 text-sm leading-relaxed text-neutral-900 outline-none focus:border-neutral-900 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-100 dark:focus:border-white"
                  />
                </label>
              </div>

              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsEditingMeta(false)}
                  className="min-h-[44px] rounded-xl border border-neutral-200 px-4 text-xs font-medium text-neutral-700 hover:bg-neutral-100 dark:border-neutral-800 dark:text-neutral-300 dark:hover:bg-neutral-900"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-neutral-900 px-5 text-xs font-semibold text-white hover:bg-neutral-800 dark:bg-white dark:text-neutral-950 dark:hover:bg-neutral-200"
                >
                  <Check className="h-4 w-4" />
                  <span>Guardar cambios</span>
                </button>
              </div>
            </form>
          ) : (
            <div className="flex flex-col gap-5 sm:flex-row">
              <div className="w-32 shrink-0 sm:w-40">
                <BookCover
                  title={book.title}
                  authors={book.authors}
                  coverSrc={coverSrc || book.coverUrl}
                  size="lg"
                />
              </div>

              <div className="min-w-0 flex-1 space-y-3">
                <div>
                  <h2
                    id="book-detail-title"
                    className="text-xl font-bold tracking-tight text-neutral-900 dark:text-neutral-100"
                  >
                    {book.title}
                  </h2>
                  <p className="mt-1 text-sm font-medium text-neutral-600 dark:text-neutral-400">
                    {book.authors.join(', ')}
                  </p>
                </div>

                {/* Unboxed clean metadata */}
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 font-mono text-xs text-neutral-500 dark:text-neutral-400">
                  {book.publishYear && <span>{book.publishYear}</span>}
                  {book.publishYear && book.pageCount && <span aria-hidden="true">·</span>}
                  {book.pageCount && <span>{book.pageCount} págs.</span>}
                  {(book.publishYear || book.pageCount) && book.publisher && <span aria-hidden="true">·</span>}
                  {book.publisher && <span className="font-sans">{book.publisher}</span>}
                  {book.isbn && (
                    <>
                      {(book.publishYear || book.pageCount || book.publisher) && <span aria-hidden="true">·</span>}
                      <span>ISBN {book.isbn}</span>
                    </>
                  )}
                </div>

                {book.loan && (
                  <p className="flex items-center gap-2 text-xs font-semibold text-amber-700 dark:text-amber-400">
                    <UserCheck className="h-4 w-4 shrink-0" />
                    <span>
                      Prestado a {book.loan.borrower} · <span className="font-mono tabular-nums">{loanDays} d</span> (desde{' '}
                      <span className="font-mono tabular-nums">{formatShortDate(book.loan.loanDate)}</span>)
                    </span>
                  </p>
                )}

                {book.description && (
                  <p className="text-sm leading-relaxed text-neutral-600 dark:text-neutral-300">{book.description}</p>
                )}
              </div>
            </div>
          )}

          {/* Reading status & progress */}
          <section className="space-y-3 border-t border-neutral-200 pt-5 dark:border-neutral-800">
            <h3 className="text-xs font-semibold tracking-wide text-neutral-500 dark:text-neutral-400">
              Estado de lectura
            </h3>
            <div className="grid grid-cols-3 gap-2 rounded-xl bg-neutral-100 p-1 dark:bg-neutral-900">
              {STATUS_OPTIONS.map((opt) => {
                const active = book.status === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => handleStatusChange(opt.value)}
                    className={`min-h-[44px] whitespace-nowrap rounded-lg px-3 text-xs font-semibold transition-colors ${
                      active
                        ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-950'
                        : 'text-neutral-600 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-neutral-100'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            {book.status === 'leyendo' && (
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <label className="flex items-center gap-2 text-xs text-neutral-600 dark:text-neutral-400">
                  <span>Página actual</span>
                  <input
                    type="number"
                    min={0}
                    max={book.pageCount || undefined}
                    inputMode="numeric"
                    value={currentPageInput}
                    onChange={(e) => {
                      const val = e.target.value;
                      setCurrentPageInput(val);
                      const num = val ? Math.max(0, Number(val)) : undefined;
                      void onUpdate(book.id, { currentPage: Number.isFinite(num) ? num : undefined });
                    }}
                    placeholder="0"
                    className="min-h-[44px] w-24 rounded-xl border border-neutral-200 bg-neutral-50 px-3 font-mono text-sm text-neutral-900 outline-none focus:border-neutral-900 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-100 dark:focus:border-white"
                  />
                </label>
                {book.pageCount && currentPageInput ? (
                  <span className="font-mono text-xs text-neutral-500 tabular-nums dark:text-neutral-400">
                    {Math.min(100, Math.round((Number(currentPageInput) / book.pageCount) * 100))}% leído
                  </span>
                ) : null}
              </div>
            )}

            {book.status === 'leido' && (
              <div className="flex items-center gap-3 pt-1">
                <label className="flex items-center gap-2 text-xs text-neutral-600 dark:text-neutral-400">
                  <span>Fecha de lectura</span>
                  <input
                    type="date"
                    value={readDateInput}
                    onChange={(e) => {
                      setReadDateInput(e.target.value);
                      void onUpdate(book.id, { readDate: e.target.value || undefined });
                    }}
                    className="min-h-[44px] rounded-xl border border-neutral-200 bg-neutral-50 px-3 font-mono text-xs text-neutral-900 outline-none focus:border-neutral-900 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-100 dark:focus:border-white"
                  />
                </label>
              </div>
            )}
          </section>

          {/* Rating */}
          <section className="space-y-2 border-t border-neutral-200 pt-5 dark:border-neutral-800">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold tracking-wide text-neutral-500 dark:text-neutral-400">
                Valoración personal
              </h3>
              {book.rating > 0 && (
                <button
                  type="button"
                  onClick={() => void onUpdate(book.id, { rating: 0 })}
                  className="min-h-[44px] px-2 text-xs font-medium text-neutral-500 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-neutral-100"
                >
                  Quitar puntuación
                </button>
              )}
            </div>
            <div className="flex items-center gap-1" role="group" aria-label="Puntuación de 1 a 5 estrellas">
              {[1, 2, 3, 4, 5].map((star) => {
                const filled = star <= book.rating;
                return (
                  <button
                    key={star}
                    type="button"
                    onClick={() => handleRating(star)}
                    aria-label={`${star} ${star === 1 ? 'estrella' : 'estrellas'}`}
                    aria-pressed={filled}
                    className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl transition-colors hover:bg-neutral-100 dark:hover:bg-neutral-900"
                  >
                    <Star
                      className={`h-5 w-5 ${
                        filled
                          ? 'fill-neutral-900 text-neutral-900 dark:fill-white dark:text-white'
                          : 'text-neutral-300 dark:text-neutral-700'
                      }`}
                    />
                  </button>
                );
              })}
              <span className="ml-2 font-mono text-xs text-neutral-500 tabular-nums dark:text-neutral-400">
                {book.rating > 0 ? `${book.rating}/5` : 'Sin puntuar'}
              </span>
            </div>
          </section>

          {/* Personal Notes */}
          <section className="space-y-2 border-t border-neutral-200 pt-5 dark:border-neutral-800">
            <label htmlFor="book-notes" className="block text-xs font-semibold tracking-wide text-neutral-500 dark:text-neutral-400">
              Notas personales (se guardan al instante en local)
            </label>
            <textarea
              id="book-notes"
              rows={3}
              value={notes}
              onChange={(e) => handleNotesChange(e.target.value)}
              placeholder="Citas favoritas, reflexiones, edición o ubicación en estantería..."
              className="w-full rounded-xl border border-neutral-200 bg-neutral-50 p-3.5 text-sm leading-relaxed text-neutral-900 placeholder:text-neutral-400 outline-none focus:border-neutral-900 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-100 dark:placeholder:text-neutral-500 dark:focus:border-white"
            />
          </section>

          {/* Loans Control */}
          <section className="space-y-3 border-t border-neutral-200 pt-5 dark:border-neutral-800">
            <h3 className="text-xs font-semibold tracking-wide text-neutral-500 dark:text-neutral-400">
              Control de préstamo
            </h3>

            {book.loan ? (
              <div className="flex flex-col justify-between gap-3 rounded-xl border border-neutral-200 bg-neutral-50 p-4 dark:border-neutral-800 dark:bg-neutral-900 sm:flex-row sm:items-center">
                <div className="space-y-0.5">
                  <p className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                    Prestado a {book.loan.borrower}
                  </p>
                  <p className="font-mono text-xs text-neutral-500 tabular-nums dark:text-neutral-400">
                    Fecha: {formatShortDate(book.loan.loanDate)} · {loanDays}{' '}
                    {loanDays === 1 ? 'día transcurrido' : 'días transcurridos'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleReturnBook}
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-neutral-900 px-4 text-xs font-semibold text-white transition-colors hover:bg-neutral-800 dark:bg-white dark:text-neutral-950 dark:hover:bg-neutral-200"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>Marcar como devuelto</span>
                </button>
              </div>
            ) : (
              <form onSubmit={handleLoanSubmit} className="grid gap-2.5 sm:grid-cols-[1fr_auto_auto]">
                <input
                  type="text"
                  required
                  value={borrowerInput}
                  onChange={(e) => setBorrowerInput(e.target.value)}
                  placeholder="Nombre de a quién lo prestas..."
                  aria-label="Nombre de la persona a quien prestas el libro"
                  className="min-h-[44px] rounded-xl border border-neutral-200 bg-neutral-50 px-3.5 text-sm text-neutral-900 placeholder:text-neutral-400 outline-none focus:border-neutral-900 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-100 dark:placeholder:text-neutral-500 dark:focus:border-white"
                />
                <input
                  type="date"
                  value={loanDateInput}
                  onChange={(e) => setLoanDateInput(e.target.value)}
                  aria-label="Fecha del préstamo"
                  className="min-h-[44px] rounded-xl border border-neutral-200 bg-neutral-50 px-3 font-mono text-xs text-neutral-900 outline-none focus:border-neutral-900 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-100 dark:focus:border-white"
                />
                <button
                  type="submit"
                  className="inline-flex min-h-[44px] items-center justify-center whitespace-nowrap rounded-xl bg-neutral-900 px-4 text-xs font-semibold text-white transition-colors hover:bg-neutral-800 dark:bg-white dark:text-neutral-950 dark:hover:bg-neutral-200"
                >
                  Registrar préstamo
                </button>
              </form>
            )}
          </section>

          {/* Delete Book */}
          <section className="flex items-center justify-between border-t border-neutral-200 pt-5 dark:border-neutral-800">
            {confirmDelete ? (
              <div className="flex w-full flex-wrap items-center justify-between gap-3">
                <span className="text-xs font-medium text-red-600 dark:text-red-400">
                  ¿Eliminar este libro definitivamente de tu biblioteca?
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    className="min-h-[44px] rounded-xl border border-neutral-200 px-4 text-xs font-medium text-neutral-700 hover:bg-neutral-100 dark:border-neutral-800 dark:text-neutral-300 dark:hover:bg-neutral-900"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await onDelete(book.id);
                      onClose();
                    }}
                    className="min-h-[44px] rounded-xl bg-red-600 px-4 text-xs font-semibold text-white hover:bg-red-700"
                  >
                    Sí, eliminar
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl px-3 text-xs font-medium text-neutral-500 transition-colors hover:bg-red-50 hover:text-red-600 dark:text-neutral-400 dark:hover:bg-red-950/40 dark:hover:text-red-400"
              >
                <Trash2 className="h-4 w-4" />
                <span>Eliminar de la biblioteca</span>
              </button>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};
