interface FocusDayLogoProps {
  size?: number;
  className?: string;
}

export function FocusDayLogo({ size = 32, className = '' }: FocusDayLogoProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
    >
      <rect width="36" height="36" rx="10" fill="#18181B" />
      <rect
        x="8.25"
        y="8.25"
        width="19.5"
        height="19.5"
        rx="5"
        stroke="#F8F7F4"
        strokeWidth="2.2"
      />
      <circle cx="18" cy="18" r="3.2" fill="#F59E0B" />
    </svg>
  );
}
