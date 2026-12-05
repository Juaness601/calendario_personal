interface AgendaJLogoProps {
  size?: number;
  className?: string;
}

export function AgendaJLogo({ size = 36, className = '' }: AgendaJLogoProps) {
  return (
    <img
      src="/logo.png"
      alt="Logo de AgendaJ"
      width={size}
      height={size}
      className={`object-cover select-none ring-1 ring-black/10 ${className}`}
      style={{ width: size, height: size }}
    />
  );
}
