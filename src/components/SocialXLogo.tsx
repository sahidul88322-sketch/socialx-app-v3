interface SocialXLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showWordmark?: boolean;
  inverted?: boolean;
}

export function SocialXLogo({
  size = 'md',
  showWordmark = true,
  inverted = false,
}: SocialXLogoProps) {
  const boxSize = size === 'sm' ? 'w-8 h-8' : size === 'lg' ? 'w-11 h-11' : 'w-9 h-9';
  const textSize = size === 'sm' ? 'text-lg' : size === 'lg' ? 'text-2xl' : 'text-xl';

  return (
    <span className="inline-flex items-center gap-2.5 select-none shrink-0">
      <span
        className={`${boxSize} rounded-xl flex items-center justify-center shrink-0 ${
          inverted ? 'bg-white text-[#1877F2]' : 'bg-[#1877F2] text-white'
        }`}
        aria-hidden="true"
      >
        <svg viewBox="0 0 36 36" className="w-[68%] h-[68%]" fill="none">
          <path
            d="M9 10L18 18L27 10M9 26L18 18L27 26"
            stroke="currentColor"
            strokeWidth="4.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="18" cy="18" r="2.2" fill={inverted ? '#1877F2' : '#FFFFFF'} />
        </svg>
      </span>
      {showWordmark && (
        <span
          className={`${textSize} font-extrabold tracking-tight whitespace-nowrap shrink-0 ${
            inverted ? 'text-white' : 'text-[#0F172A]'
          }`}
          style={{ fontFamily: 'var(--font-display)' }}
        >
          Social<span className={inverted ? 'text-white' : 'text-[#1877F2]'}>X</span>
        </span>
      )}
    </span>
  );
}
