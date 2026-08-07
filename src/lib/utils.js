import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

/** shadcn's className merge: conditional classes, last-wins on conflicts. */
export function cn(...inputs) {
  return twMerge(clsx(inputs));
}

export const initials = (name) =>
  (name || '?')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();
