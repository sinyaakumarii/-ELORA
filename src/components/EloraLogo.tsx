interface EloraLogoProps {
  variant?: 'dark' | 'light';
  showTagline?: boolean;
  className?: string;
}

export function EloraLogo({
  variant = 'dark',
  showTagline = false,
  className = '',
}: EloraLogoProps) {
  const primaryColor = variant === 'light' ? 'text-[#F8F4EC]' : 'text-[#1C1614]';
  const accentColor = 'text-[#C5A46D]';
  const borderColor = variant === 'light' ? 'border-[#C5A46D]/60' : 'border-[#4A101D]/40';

  return (
    <span className={`inline-flex items-center gap-3 shrink-0 select-none ${className}`}>
      <span
        aria-hidden="true"
        className={`relative inline-flex items-center justify-center w-8 h-8 border ${borderColor} transition-colors duration-200`}
      >
        <svg viewBox="0 0 32 32" className="w-5 h-5" fill="none">
          <path
            d="M16 4V8M16 24V28"
            stroke="#C5A46D"
            strokeWidth="1.2"
          />
          <text
            x="16"
            y="21"
            textAnchor="middle"
            fontFamily="'Cormorant Garamond', Georgia, serif"
            fontSize="16"
            fontWeight="600"
            fill={variant === 'light' ? '#F8F4EC' : '#4A101D'}
          >
            É
          </text>
        </svg>
      </span>
      <span className="flex flex-col leading-none">
        <span
          className={`font-serif text-xl md:text-2xl font-semibold tracking-[0.22em] whitespace-nowrap ${primaryColor}`}
        >
          ÉLORA
        </span>
        {showTagline && (
          <span
            className={`text-[10px] tracking-[0.26em] uppercase mt-1 whitespace-nowrap ${accentColor}`}
          >
            The Art of Fragrance
          </span>
        )}
      </span>
    </span>
  );
}
