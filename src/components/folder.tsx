export function Folder({ ready }: { ready: boolean }) {
  return (
    <svg
      aria-hidden="true"
      className="folder"
      viewBox="0 0 148 104"
      fill="none"
    >
      <ellipse cx="75" cy="94" rx="60" ry="4" fill="#d6e7df" />
      <g
        stroke="#184d48"
        strokeWidth="1.7"
        strokeLinejoin="round"
        strokeLinecap="round"
      >
        <path
          fill="#f4bd4c"
          d="M24 87 14 31q-1-5 4-5l32-2 10 8 55-3q5 0 5 5l6 53z"
        />
        <g transform="rotate(10 82 50)">
          <rect x="55" y="10" width="62" height="72" rx="2" fill="#8bcfc0" />
          <path d="M62 18h45m-45 5h30" />
        </g>
        <g transform="rotate(-7 70 48)">
          <path d="M38 8h56l10 10v64H38z" fill="#fff" />
          <path d="M94 8v11h10" fill="#d5ece8" />
          <circle cx="53" cy="25" r="8" fill="#b7e7da" stroke="none" />
          <circle cx="53" cy="23" r="2.8" fill="#184d48" stroke="none" />
          <path d="M48 31q5-10 10 0" fill="#184d48" stroke="none" />
          <path d="M67 23h20m-20 5h12m-32 12h45m-45 5h35" />
        </g>
        <path
          d="M25 89 34 52q1-4 5-4l90-3q5 0 4 5l-11 38q-1 4-6 4H29q-5 0-4-3Z"
          fill="#ffdb79"
        />
        <path d="M35 86h12" stroke="#bc832c" />
        <circle cx="111" cy="77" r="17" fill="#086459" />
        <path
          d={ready ? "m103 77 5 5 10-11" : "M111 85V69m-7 7 7-7 7 7"}
          stroke="white"
          strokeWidth="2.4"
        />
      </g>
    </svg>
  );
}
