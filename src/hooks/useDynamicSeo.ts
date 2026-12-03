import { useEffect } from 'react';
import type { AppTab, Book } from '../types/book';

const BASE_DESCRIPTION =
  'Cataloga tu biblioteca personal, escanea códigos ISBN con la cámara, controla tus préstamos y consulta tus libros 100% offline con Biblioteca by XivIoT.';

export function useDynamicSeo(activeTab: AppTab, selectedBook: Book | null, totalBooks: number, loanedCount: number) {
  useEffect(() => {
    let title = 'Biblioteca by XivIoT – Organiza tu colección de libros';
    let description = BASE_DESCRIPTION;

    if (selectedBook) {
      title = `${selectedBook.title} · Biblioteca by XivIoT`;
      description = `Ficha de "${selectedBook.title}" (${selectedBook.authors.join(', ')}) en Biblioteca by XivIoT. Estado, puntuación, notas personales y control de préstamos offline.`;
    } else if (activeTab === 'anadir') {
      title = 'Añadir libro y escáner ISBN · Biblioteca by XivIoT';
      description =
        'Escanea el código de barras ISBN con la cámara o busca por título y autor en Open Library para catalogar libros en Biblioteca by XivIoT.';
    } else if (activeTab === 'prestamos') {
      title = `Préstamos (${loanedCount}) · Biblioteca by XivIoT`;
      description =
        'Consulta tus libros prestados, comprueba los días transcurridos desde el préstamo y registra devoluciones en un toque con Biblioteca by XivIoT.';
    } else if (totalBooks > 0) {
      title = `Mi colección (${totalBooks}) · Biblioteca by XivIoT`;
    }

    document.title = title;

    const setMeta = (selector: string, content: string) => {
      const el = document.querySelector(selector);
      if (el) el.setAttribute('content', content);
    };

    setMeta('meta[name="description"]', description);
    setMeta('meta[property="og:title"]', title);
    setMeta('meta[property="og:description"]', description);
    setMeta('meta[name="twitter:title"]', title);
    setMeta('meta[name="twitter:description"]', description);
  }, [activeTab, selectedBook, totalBooks, loanedCount]);
}
