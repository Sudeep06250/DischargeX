export default function Logo({ size = 48 }) {
  return (
    <div className="inline-flex items-center gap-3">
      <svg
        width={size}
        height={size}
        viewBox="0 0 48 48"
        xmlns="http://www.w3.org/2000/svg"
        aria-label="DischargeX logo"
      >
        <rect width="48" height="48" rx="12" fill="#0f766e" />
        {/* plus (medical cross) */}
        <path d="M22 11h4v8h8v4h-8v8h-4v-8h-8v-4h8z" fill="#ffffff" />
        {/* exit arrow (discharge) */}
        <path
          d="M14 37h16m0 0-4-4m4 4-4 4"
          stroke="#99f6e4"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
      </svg>
      <span className="text-xl font-extrabold tracking-tight text-teal-700">
        Discharge<span className="text-slate-900">X</span>
      </span>
    </div>
  )
}