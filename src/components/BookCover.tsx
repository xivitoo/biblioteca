import React, { useEffect, useState } from 'react';

interface BookCoverProps {
  title: string;
  authors?: string[];
  coverSrc?: string;
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}

export const BookCover: React.FC<BookCoverProps> = ({
  title,
  authors = [],
  coverSrc,
  className = '',
  size = 'md',
}) => {
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [coverSrc]);

  const showImage = Boolean(coverSrc) && !hasError;

  const titleClasses =
    size === 'sm'
      ? 'text-[10px] leading-tight line-clamp-3'
      : size === 'lg'
        ? 'text-base leading-snug line-clamp-4'
        : 'text-xs leading-snug line-clamp-4';

  const authorClasses =
    size === 'sm'
      ? 'text-[9px] line-clamp-1'
      : size === 'lg'
        ? 'text-xs line-clamp-2'
        : 'text-[11px] line-clamp-2';

  return (
    <div
      className={`relative aspect-[2/3] w-full overflow-hidden rounded-lg border border-neutral-200 bg-neutral-100 dark:border-neutral-800 dark:bg-neutral-900 ${className}`}
    >
      {showImage ? (
        <img
          src={coverSrc}
          alt={`Portada de ${title}`}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setHasError(true)}
          className="h-full w-full object-cover"
        />
      ) : (
        <div className="flex h-full w-full flex-col justify-between bg-gradient-to-br from-neutral-100 via-neutral-50 to-neutral-200 p-3 text-neutral-800 dark:from-neutral-900 dark:via-neutral-950 dark:to-neutral-800 dark:text-neutral-200">
          <div className="flex items-center justify-between border-b border-neutral-300/70 pb-1.5 dark:border-neutral-700/70">
            <span className="font-mono text-[9px] uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
              ISBN
            </span>
            <span className="h-1.5 w-1.5 rounded-xs bg-neutral-400 dark:bg-neutral-600" />
          </div>
          <div className="my-auto space-y-1.5 py-1">
            <p className={`font-semibold tracking-tight ${titleClasses}`}>{title}</p>
            {authors.length > 0 && (
              <p className={`text-neutral-500 dark:text-neutral-400 ${authorClasses}`}>{authors[0]}</p>
            )}
          </div>
          <div className="border-t border-neutral-300/70 pt-1.5 dark:border-neutral-700/70">
            <span className="block truncate text-[9px] font-medium text-neutral-400 dark:text-neutral-500">
              Biblioteca by XivIoT
            </span>
          </div>
        </div>
      )}
    </div>
  );
};
