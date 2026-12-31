/** One request in, two responses out: a complete page and an app shell. */
export function Logo({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <path
        d="M2 16h7l6-9h4M9 16l6 9h4"
        fill="none"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <path d="M19 2h11v11H19z" fill="currentColor" />
      <path d="M20.5 20.5h8v8h-8z" fill="none" stroke="currentColor" strokeWidth="3" />
    </svg>
  );
}
