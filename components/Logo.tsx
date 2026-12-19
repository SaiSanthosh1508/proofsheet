export default function Logo({ size = 32 }: { size?: number }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
        <rect width="32" height="32" rx="9" fill="#0B6B45" />
        <path d="M9 10.5h14M9 16h14M9 21.5h6" stroke="#fff" strokeOpacity="0.35" strokeWidth="1.6" strokeLinecap="round" />
        <path d="M17.2 21.6l2.6 2.6 5-5.6" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span className="text-[17px] font-semibold tracking-[-0.02em] text-ink">ProofSheet</span>
    </span>
  );
}
