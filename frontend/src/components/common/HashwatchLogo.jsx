/** HASHWATCH shield-hash logo — Amber accent, Mist body. */
export function HashwatchLogo({ className = 'w-5 h-5' }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Shield outline — Amber */}
      <path
        d="M16 2.5L27.5 7.5V15.5C27.5 22.3 22.6 27.6 16 29.5C9.4 27.6 4.5 22.3 4.5 15.5V7.5L16 2.5Z"
        stroke="#FFB547"
        strokeWidth="1.75"
      />
      {/* Hash mark — Mist */}
      <path
        d="M11 12.5H21M11 19.5H21M13.5 9.5L12 22.5M20 9.5L18.5 22.5"
        stroke="#E8F1E8"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}
