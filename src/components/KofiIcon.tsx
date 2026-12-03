import React from 'react';

export const KOFI_URL = 'https://ko-fi.com/U1D02BMLEE';

export const KofiIcon: React.FC<{ className?: string }> = ({ className = 'h-4 w-4' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.9"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    <path d="M17 8h1.5a2.5 2.5 0 0 1 0 5H17" />
    <path d="M3 8h14v7a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V8Z" />
    <path d="M9.6 11.4c-.9-.9-2.2-.2-2.2 1 0 1.4 2.2 2.7 2.6 2.9.4-.2 2.6-1.5 2.6-2.9 0-1.2-1.3-1.9-2.2-1l-.4.4-.4-.4Z" fill="currentColor" stroke="none" />
  </svg>
);
