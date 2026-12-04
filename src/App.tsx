import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowLeftRight,
  BookMarked,
  Library,
  Moon,
  PlusCircle,
  Sun,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { AddBookView } from './components/AddBookView';
import { BookDetailModal } from './components/BookDetailModal';
import { KofiDonationBanner } from './components/KofiDonationBanner';
import { KOFI_URL, KofiIcon } from './components/KofiIcon';
import { LibraryView } from './components/LibraryView';
import { LoansView } from './components/LoansView';
import { PWAInstallButton } from './components/PWAInstallButton';
import { useDynamicSeo } from './hooks/useDynamicSeo';
import { useLibrary } from './hooks/useLibrary';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import { useTheme } from './hooks/useTheme';
import type { AppTab, Book, LibraryFilter } from './types/book';

const LOGO_SRC = `${import.meta.env.BASE_URL}assets/aistudio/Gemini_Generated_Image_kvqlbnkvqlbnkvql_7d1e545e.jpg`;

const SIDEBAR_FILTERS: Array<{ value: LibraryFilter; label: string }> = [
  { value: 'todos', label: 'Todos' },
  { value: 'pendiente', label: 'Pendiente' },
  { value: 'leyendo', label: 'Leyendo' },
  { value: 'leido', label: 'Leído' },
  { value: 'prestados', label: 'Prestados' },
];

export default function App() {
  const { theme, toggleTheme } = useTheme();
  const isOnline = useOnlineStatus();
  const {
    books,
    isLoading,
    coverObjectUrls,
    addBook,
    updateBook,
    removeBook,
    setBookLoan,
    exportBackup,
    importBackup,
  } = useLibrary();

  const [activeTab, setActiveTab] = useState<AppTab>('biblioteca');
  const [filter, setFilter] = useState<LibraryFilter>('todos');
  const [selectedBookId, setSelectedBookId] = useState<string | null>(null);

  const selectedBook = useMemo(
    () => books.find((b) => b.id === selectedBookId) ?? null,
    [books, selectedBookId]
  );

  const stats = useMemo(() => {
    return {
      todos: books.length,
      pendiente: books.filter((b) => b.status === 'pendiente').length,
      leyendo: books.filter((b) => b.status === 'leyendo').length,
      leido: books.filter((b) => b.status === 'leido').length,
      prestados: books.filter((b) => b.loan !== null).length,
    };
  }, [books]);

  useDynamicSeo(activeTab, selectedBook, stats.todos, stats.prestados);

  const handleOpenBook = (book: Book) => {
    setSelectedBookId(book.id);
  };

  const handleSelectSidebarFilter = (nextFilter: LibraryFilter) => {
    setFilter(nextFilter);
    setActiveTab('biblioteca');
  };

  return (
    <div className="min-h-screen bg-[#fafafa] text-neutral-900 dark:bg-[#0f0f0f] dark:text-neutral-100 lg:flex">
      {/* Mobile Compact Header */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-2 border-b border-neutral-200 bg-[#fafafa]/90 px-3 backdrop-blur-md dark:border-neutral-800 dark:bg-[#0f0f0f]/90 lg:hidden">
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <img
            src={LOGO_SRC}
            alt="Logotipo Biblioteca by XivIoT"
            className="h-8 w-8 shrink-0 rounded-lg border border-neutral-200 object-cover dark:border-neutral-800"
          />
          <span className="min-w-0 truncate text-sm font-bold tracking-tight text-neutral-900 dark:text-neutral-100">
            Biblioteca by XivIoT
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <a
            href="https://xivitoo.github.io/"
            aria-label="Volver a la Suite"
            className="inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border border-neutral-200 bg-white px-2.5 text-[11px] font-semibold text-neutral-800 transition-colors hover:bg-neutral-100 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-100 dark:hover:bg-neutral-700"
          >
            <ArrowLeft className="h-3.5 w-3.5 shrink-0" />
            <span>Volver a la Suite</span>
          </a>

          <span
            className="inline-flex items-center gap-1 px-1.5 font-mono text-[11px] font-medium text-neutral-600 dark:text-neutral-400"
            aria-label={isOnline ? 'Conexión Online' : 'Modo Offline'}
            title={isOnline ? 'Online' : 'Offline'}
          >
            {isOnline ? <Wifi className="h-3.5 w-3.5" /> : <WifiOff className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />}
            <span className="hidden sm:inline">{isOnline ? 'Online' : 'Offline'}</span>
          </span>

          <PWAInstallButton compact />

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
            className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl text-neutral-700 transition-colors hover:bg-neutral-200/70 dark:text-neutral-300 dark:hover:bg-neutral-800"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </div>
      </header>

      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-80 lg:shrink-0 lg:flex-col lg:justify-between lg:border-r lg:border-neutral-200 lg:bg-white lg:p-5 dark:lg:border-neutral-800 dark:lg:bg-neutral-950">
        <div className="space-y-5 overflow-y-auto pr-1">
          {/* Brand + Back to Suite Header */}
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2.5">
                <img
                  src={LOGO_SRC}
                  alt="Logotipo Biblioteca by XivIoT"
                  className="h-9 w-9 shrink-0 rounded-xl border border-neutral-200 object-cover dark:border-neutral-800"
                />
                <span className="min-w-0 truncate text-sm font-bold tracking-tight text-neutral-900 dark:text-neutral-100">
                  Biblioteca by XivIoT
                </span>
              </div>

              <a
                href="https://xivitoo.github.io/"
                aria-label="Volver a la Suite"
                className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border border-neutral-200 bg-neutral-50 px-3 text-xs font-semibold text-neutral-800 transition-colors hover:bg-neutral-100 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-100 dark:hover:bg-neutral-700"
              >
                <ArrowLeft className="h-3.5 w-3.5 shrink-0" />
                <span>Volver a la Suite</span>
              </a>
            </div>

            <div className="flex items-center justify-between gap-2 border-t border-neutral-100 pt-2.5 dark:border-neutral-900">
              <span className="flex items-center gap-1.5 font-mono text-[11px] text-neutral-500 dark:text-neutral-400">
                {isOnline ? <Wifi className="h-3.5 w-3.5" /> : <WifiOff className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />}
                <span>{isOnline ? 'Online' : 'Offline'}</span>
              </span>

              <button
                type="button"
                onClick={toggleTheme}
                aria-label={theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
                className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl border border-neutral-200 text-neutral-700 transition-colors hover:bg-neutral-100 dark:border-neutral-800 dark:text-neutral-300 dark:hover:bg-neutral-900"
              >
                {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {/* Primary 3-Tab Navigation */}
          <nav aria-label="Navegación principal" className="space-y-1">
            <button
              type="button"
              onClick={() => setActiveTab('biblioteca')}
              className={`flex min-h-[44px] w-full items-center justify-between rounded-xl px-3.5 text-xs font-semibold transition-colors ${
                activeTab === 'biblioteca'
                  ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-950'
                  : 'text-neutral-700 hover:bg-neutral-100 dark:text-neutral-300 dark:hover:bg-neutral-900'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <Library className="h-4 w-4" />
                <span>Biblioteca</span>
              </span>
              <span className="font-mono text-[11px] opacity-75 tabular-nums">{stats.todos}</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('anadir')}
              className={`flex min-h-[44px] w-full items-center gap-2.5 rounded-xl px-3.5 text-xs font-semibold transition-colors ${
                activeTab === 'anadir'
                  ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-950'
                  : 'text-neutral-700 hover:bg-neutral-100 dark:text-neutral-300 dark:hover:bg-neutral-900'
              }`}
            >
              <PlusCircle className="h-4 w-4" />
              <span>Añadir</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('prestamos')}
              className={`flex min-h-[44px] w-full items-center justify-between rounded-xl px-3.5 text-xs font-semibold transition-colors ${
                activeTab === 'prestamos'
                  ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-950'
                  : 'text-neutral-700 hover:bg-neutral-100 dark:text-neutral-300 dark:hover:bg-neutral-900'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <ArrowLeftRight className="h-4 w-4" />
                <span>Préstamos</span>
              </span>
              <span className="font-mono text-[11px] opacity-75 tabular-nums">{stats.prestados}</span>
            </button>
          </nav>

          {/* Quick Filters */}
          <div className="space-y-1.5 border-t border-neutral-200 pt-4 dark:border-neutral-800">
            <p className="px-2 text-xs font-semibold text-neutral-500 dark:text-neutral-400">
              Filtros rápidos
            </p>
            <div className="space-y-0.5">
              {SIDEBAR_FILTERS.map((item) => {
                const isSelected = activeTab === 'biblioteca' && filter === item.value;
                return (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() => handleSelectSidebarFilter(item.value)}
                    className={`flex min-h-[44px] w-full items-center justify-between rounded-xl px-3 text-xs font-medium transition-colors ${
                      isSelected
                        ? 'bg-neutral-100 font-semibold text-neutral-900 dark:bg-neutral-900 dark:text-white'
                        : 'text-neutral-600 hover:bg-neutral-50 hover:text-neutral-900 dark:text-neutral-400 dark:hover:bg-neutral-900/60 dark:hover:text-neutral-100'
                    }`}
                  >
                    <span>{item.label}</span>
                    <span className="font-mono text-[11px] text-neutral-500 tabular-nums dark:text-neutral-400">
                      {stats[item.value]}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Brief Collection Stats */}
          <div className="grid grid-cols-3 divide-x divide-neutral-200 rounded-xl border border-neutral-200 py-3 text-center dark:divide-neutral-800 dark:border-neutral-800">
            <div className="px-1">
              <p className="font-mono text-base font-bold text-neutral-900 tabular-nums dark:text-neutral-100">
                {stats.todos}
              </p>
              <p className="text-[11px] text-neutral-500 dark:text-neutral-400">Total</p>
            </div>
            <div className="px-1">
              <p className="font-mono text-base font-bold text-neutral-900 tabular-nums dark:text-neutral-100">
                {stats.leido}
              </p>
              <p className="text-[11px] text-neutral-500 dark:text-neutral-400">Leídos</p>
            </div>
            <div className="px-1">
              <p className="font-mono text-base font-bold text-neutral-900 tabular-nums dark:text-neutral-100">
                {stats.prestados}
              </p>
              <p className="text-[11px] text-neutral-500 dark:text-neutral-400">Prestados</p>
            </div>
          </div>

          <PWAInstallButton />
        </div>

        {/* Permanent Desktop Footer */}
        <footer className="mt-4 space-y-2.5 border-t border-neutral-200 pt-4 dark:border-neutral-800">
          <a
            href={KOFI_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-neutral-200 bg-neutral-50 px-4 text-xs font-semibold text-neutral-900 transition-colors hover:bg-neutral-100 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-100 dark:hover:bg-neutral-800"
          >
            <KofiIcon className="h-4 w-4" />
            <span>Donación</span>
          </a>
          <p className="text-center text-[11px] text-neutral-500 dark:text-neutral-400">
            Biblioteca by XivIoT
          </p>
        </footer>
      </aside>

      {/* Main Content Area */}
      <main className="min-w-0 flex-1 px-4 py-5 pb-28 sm:px-6 lg:px-10 lg:py-8 lg:pb-10">
        <div className="mx-auto max-w-6xl">
          {activeTab === 'biblioteca' && (
            <LibraryView
              books={books}
              isLoading={isLoading}
              coverObjectUrls={coverObjectUrls}
              filter={filter}
              onFilterChange={setFilter}
              onSelectBook={handleOpenBook}
              onGoToAdd={() => setActiveTab('anadir')}
              onExportBackup={exportBackup}
              onImportBackup={importBackup}
            />
          )}

          {activeTab === 'anadir' && (
            <AddBookView
              existingBooks={books}
              isOnline={isOnline}
              onAddBook={addBook}
              onOpenBook={handleOpenBook}
            />
          )}

          {activeTab === 'prestamos' && (
            <LoansView
              books={books}
              coverObjectUrls={coverObjectUrls}
              onSelectBook={handleOpenBook}
              onReturnLoan={(bookId) => void setBookLoan(bookId, null)}
            />
          )}

          {/* Mobile Footer (in-flow, non-sticky) */}
          <footer className="mt-10 flex items-center justify-between gap-4 border-t border-neutral-200 pt-5 dark:border-neutral-800 lg:hidden">
            <div className="flex items-center gap-2 text-xs text-neutral-500 dark:text-neutral-400">
              <BookMarked className="h-4 w-4" />
              <span>Biblioteca by XivIoT</span>
            </div>
            <a
              href={KOFI_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-xl border border-neutral-200 bg-white px-4 text-xs font-semibold text-neutral-900 transition-colors hover:bg-neutral-100 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-100 dark:hover:bg-neutral-800"
            >
              <KofiIcon className="h-4 w-4" />
              <span>Donación</span>
            </a>
          </footer>
        </div>
      </main>

      {/* Mobile Fixed Bottom Tab Bar */}
      <nav
        aria-label="Navegación móvil"
        className="tab-bar-mobile fixed bottom-0 left-0 right-0 z-40 grid h-14 grid-cols-3 border-t border-neutral-200 bg-white/95 pb-safe backdrop-blur-md dark:border-neutral-800 dark:bg-neutral-950/95 lg:hidden"
      >
        <button
          type="button"
          onClick={() => setActiveTab('biblioteca')}
          className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
            activeTab === 'biblioteca'
              ? 'font-semibold text-neutral-900 dark:text-white'
              : 'text-neutral-500 dark:text-neutral-400'
          }`}
        >
          <Library className="h-5 w-5" strokeWidth={activeTab === 'biblioteca' ? 2.2 : 1.8} />
          <span>Biblioteca</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('anadir')}
          className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
            activeTab === 'anadir'
              ? 'font-semibold text-neutral-900 dark:text-white'
              : 'text-neutral-500 dark:text-neutral-400'
          }`}
        >
          <PlusCircle className="h-5 w-5" strokeWidth={activeTab === 'anadir' ? 2.2 : 1.8} />
          <span>Añadir</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('prestamos')}
          className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
            activeTab === 'prestamos'
              ? 'font-semibold text-neutral-900 dark:text-white'
              : 'text-neutral-500 dark:text-neutral-400'
          }`}
        >
          <ArrowLeftRight className="h-5 w-5" strokeWidth={activeTab === 'prestamos' ? 2.2 : 1.8} />
          <span>
            Préstamos{stats.prestados > 0 ? ` (${stats.prestados})` : ''}
          </span>
        </button>
      </nav>

      {/* Book Detail Modal */}
      {selectedBook && (
        <BookDetailModal
          book={selectedBook}
          coverSrc={coverObjectUrls[selectedBook.id] || selectedBook.coverUrl}
          onClose={() => setSelectedBookId(null)}
          onUpdate={updateBook}
          onSetLoan={setBookLoan}
          onDelete={removeBook}
        />
      )}

      {/* Non-intrusive Ko-fi Donation Notification */}
      <KofiDonationBanner />
    </div>
  );
}
