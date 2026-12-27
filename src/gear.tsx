export function Gear({ color, mobile }: { color: string; mobile: boolean }) {
  return (
    <svg aria-hidden="true" width="132" height="128" viewBox="0 0 140 140">
      <defs>
        <linearGradient id="shell">
          <stop stopColor="#101619" />
          <stop offset=".16" stopColor="#444b4c" />
          <stop offset=".76" stopColor="#262c2f" />
          <stop offset="1" stopColor="#101415" />
        </linearGradient>
      </defs>
      {mobile ? (
        <g transform="translate(6 47)">
          <rect width="128" height="54" rx="8" fill="url(#shell)" />
          <rect x="9" y="10" width="74" height="24" rx="3" fill="#829d92" />
          <text
            x="16"
            y="27"
            fontFamily="monospace"
            fontSize="14"
            fill="#152321"
          >
            MR 001
          </text>
          <circle
            cx="105"
            cy="26"
            r="17"
            fill="#111"
            stroke="#596261"
            strokeWidth="3"
          />
          <path
            d="M105 12v6M10 43h71"
            stroke="#ccc"
            strokeDasharray="6 3"
            strokeWidth="3"
          />
        </g>
      ) : (
        <g transform="translate(44 4)">
          <path
            d="M9 47L10 3"
            stroke="#262b2d"
            strokeWidth="6"
            strokeLinecap="round"
          />
          <rect x="4" y="33" width="11" height="16" rx="2" fill="url(#shell)" />
          <rect
            x="33"
            y="36"
            width="14"
            height="12"
            rx="3"
            fill="url(#shell)"
          />
          <rect x="-3" y="59" width="9" height="22" rx="3" fill="#23272c" />
          <rect y="44" width="52" height="88" rx="8" fill="url(#shell)" />
          <rect
            x="3"
            y="47"
            width="46"
            height="81"
            rx="6"
            fill={color}
            stroke="#0003"
          />
          <path d="M7 52h38v32l-5 5H12l-5-5Z" fill="#232829" />
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <path
              key={i}
              d={"M12 " + (57 + i * 5) + "h28"}
              stroke="#505758"
              strokeWidth="2"
            />
          ))}
          <rect x="10" y="94" width="32" height="13" rx="2" fill="#243234" />
          <text
            x="14"
            y="104"
            fontSize="9"
            fontFamily="monospace"
            fill="#cbdfcd"
          >
            CH 01
          </text>
          <path
            d="M10 116h32"
            stroke="#242a2c"
            strokeWidth="5"
            strokeDasharray="9 3"
          />
        </g>
      )}
    </svg>
  );
}
