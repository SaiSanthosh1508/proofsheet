export default function Logo({ size = 30, compactOnMobile = false }: { size?: number; compactOnMobile?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
        <rect width="32" height="32" rx="9" fill="#c8f560" />
        <path d="M9 10.5h14M9 16h14M9 21.5h6" stroke="#0b0e06" strokeOpacity="0.38" strokeWidth="1.7" strokeLinecap="round" />
        <path d="M17.2 21.6l2.6 2.6 5-5.6" stroke="#0b0e06" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span className={`${compactOnMobile ? "hidden sm:inline" : ""} text-[17px] font-semibold tracking-[-0.02em] text-ink`}>ProofSheet</span>
    </span>
  );
}
