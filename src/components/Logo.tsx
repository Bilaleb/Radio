import { useEffect, useState } from 'react';

type Props = {
  src?: string;
  name: string;
  className?: string;
};

function initials(name: string) {
  const words = name
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .split(/\s+/)
    .filter(Boolean);
  const letters = words.slice(0, 2).map((word) => [...word][0] ?? '');
  return letters.join('').toUpperCase() || '?';
}

export default function Logo({ src, name, className }: Props) {
  const [failed, setFailed] = useState(false);

  useEffect(() => setFailed(false), [src]);

  const blocked = src?.startsWith('http:') && window.location.protocol === 'https:';
  const usable = Boolean(src) && !failed && !blocked;

  if (!usable) {
    return (
      <span className={`logo-fallback ${className ?? ''}`.trim()} aria-hidden="true">
        {initials(name)}
      </span>
    );
  }

  return (
    <img
      className={`logo ${className ?? ''}`.trim()}
      src={src}
      alt=""
      // No lazy loading: inside the scrolling grid the browser never asked for
      // off-screen logos, so the cards stayed blank.
      decoding="async"
      onError={() => setFailed(true)}
    />
  );
}
