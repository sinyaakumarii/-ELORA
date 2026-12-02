import { useState } from 'react';

interface LuxuryImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
  loading?: 'eager' | 'lazy';
}

export function LuxuryImage({
  src,
  alt,
  className = '',
  fallbackLabel = 'ÉLORA',
  loading = 'lazy',
}: LuxuryImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#E8DCCB] via-[#F8F4EC] to-[#E8DCCB] text-[#4A101D] p-6 text-center ${className}`}
      >
        <svg viewBox="0 0 48 48" className="w-10 h-10 mb-3 opacity-70" fill="none">
          <rect x="16" y="6" width="16" height="7" stroke="#4A101D" strokeWidth="1.25" />
          <path d="M12 18H36L39 42H9L12 18Z" stroke="#4A101D" strokeWidth="1.25" />
          <circle cx="24" cy="29" r="3" stroke="#C5A46D" strokeWidth="1.25" />
        </svg>
        <span className="font-serif text-sm tracking-[0.2em] uppercase text-[#4A101D]/80">
          {fallbackLabel}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading={loading}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
