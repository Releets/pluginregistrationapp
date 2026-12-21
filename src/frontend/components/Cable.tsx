export function Cable() {
  return (
    <svg
      aria-hidden="true"
      className="cable"
      preserveAspectRatio="xMidYMax meet"
      viewBox="0 0 284 220"
      fill="none">
      <defs>
        <pattern id="dots" width="14" height="14" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r="1.3" fill="#7b92fa" opacity=".43" />
        </pattern>
        <linearGradient id="insulation" x2="0.3" y2="1">
          <stop stopColor="#899aff" />
          <stop offset="1" stopColor="#4860db" />
        </linearGradient>
      </defs>
      <rect width="284" height="220" fill="url(#dots)" />
      <path
        d="M93 122C32 162 66 212 122 183S212 145 220 189S175 242 120 259"
        stroke="#121f57"
        strokeWidth="21"
      />
      <path
        d="M93 116C32 156 66 206 122 177S212 139 220 183S175 236 120 253"
        stroke="url(#insulation)"
        strokeWidth="18"
      />
      <path
        d="M93 112C32 152 66 202 122 173S212 135 220 179"
        stroke="#aebcff"
        strokeWidth="3"
      />
      <g
        transform="translate(135 90) rotate(49)"
        stroke="#162257"
        strokeLinejoin="round"
        strokeWidth="3.5">
        <rect x="-15" y="24" width="30" height="32" rx="8" fill="#8194fa" />
        <path d="M-11 41H11M-11 48H11" />
        <rect x="-24" y="-62" width="13" height="43" rx="6" fill="white" />
        <rect x="11" y="-62" width="13" height="43" rx="6" fill="white" />
        <path d="M-40-20H40V5Q40 36 0 36T-40 5Z" fill="#f69b56" />
        <path d="M-39-20H34V4Q34 28-2 28T-39 4Z" fill="#ffcb74" stroke="none" />
        <rect x="-46" y="-29" width="92" height="17" rx="7" fill="#ffe2a3" />
        <path
          d="M-29-4V4Q-29 14-18 17"
          stroke="white"
          strokeLinecap="round"
          strokeWidth="5"
        />
      </g>
      <path
        d="M201 45l14-9m-29-5 4-15m22 48 15 2M70 55l-5-9m-4 19-10-2"
        stroke="#ffda92"
        strokeWidth="5"
        strokeLinecap="round"
      />
    </svg>
  )
}
