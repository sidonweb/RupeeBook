// Rupee sign with two sound arcs: a ledger you talk to.
export default function BrandMark({ size = 40 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden className="shrink-0">
      <rect width="40" height="40" rx="10" fill="var(--color-brand-700)" />
      <path
        d="M11 12h13M11 17h13M14 12c5 0 7 2 7 5s-2 5-7 5h-2l9 8"
        fill="none"
        stroke="#fff"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M28 15.5a6 6 0 0 1 0 9" fill="none" stroke="var(--color-marigold-400)" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M31.5 12.5a10.5 10.5 0 0 1 0 15" fill="none" stroke="var(--color-marigold-400)" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}
