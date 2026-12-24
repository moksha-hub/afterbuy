import React from "react";
export function Parcel() {
  return (
    <svg className="parcel" viewBox="0 0 360 240" aria-hidden="true">
      <defs>
        <linearGradient id="gold" x2=".6" y2="1">
          <stop stopColor="#ffdf99" />
          <stop offset="1" stopColor="#e9a658" />
        </linearGradient>
        <linearGradient id="green" x2=".3" y2="1">
          <stop stopColor="#cfffea" />
          <stop offset="1" stopColor="#48c29b" />
        </linearGradient>
      </defs>
      <ellipse cx="183" cy="205" rx="118" ry="17" fill="#04251e" opacity=".4" />
      <g transform="translate(0 9) rotate(-7 173 125)">
        <path d="M78 73L181 40 273 76 171 113Z" fill="#ffe2a8" />
        <path d="M78 73L171 113V209L78 166Z" fill="#cb8347" />
        <path d="M171 113L273 76V171L171 209Z" fill="url(#gold)" />
        <path d="M116 61L143 52 236 90V132L210 142V99Z" fill="#fff2c9" />
        <path d="M116 61L143 52 236 90 210 99Z" fill="#fff9ea" />
        <path d="M92 123l47 21v33l-47-22Z" fill="#fff3d9" />
        {[0, 4, 7, 13, 17, 23, 26, 31].map((x, i) => (
          <path
            key={i}
            stroke="#473327"
            strokeWidth={(i % 3) + 1}
            d={"M" + (99 + x) + " " + (133 + x * 0.45) + "v17"}
          />
        ))}
      </g>
      <g transform="rotate(14 255 163)">
        <path
          d="M255 106Q274 120 303 121V162Q302 198 255 221Q209 201 207 162V121Q234 120 255 106"
          fill="url(#green)"
          stroke="#e4fff3"
          strokeWidth="4"
        />
        <path
          d="M232 159l16 16 31-35"
          stroke="#145848"
          strokeWidth="11"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
      </g>
      {[
        [50, 106, 1],
        [285, 56, 0.7],
        [73, 186, 0.5],
        [106, 33, 0.6],
      ].map(([x, y, s]) => (
        <path
          key={x}
          transform={"translate(" + x + " " + y + ") scale(" + s + ")"}
          d="M0-17Q2-2 14 0Q2 2 0 17Q-2 2-14 0Q-2-2 0-17"
          fill="#c1f4dc"
        />
      ))}
    </svg>
  );
}
export function ProductArt({ type }) {
  return (
    <div className="art">
      <svg viewBox="0 0 80 80" width="100%" aria-hidden="true">
        {{
          phones: (
            <g transform="rotate(-22 40 40)">
              <path
                d="M13 45C4-5 75-5 67 45"
                fill="none"
                stroke="#292b31"
                strokeWidth="8"
              />
              {[10, 49].map((x) => (
                <g key={x}>
                  <rect
                    x={x}
                    y="34"
                    width="22"
                    height="35"
                    rx="10"
                    fill="#17181d"
                  />
                  <rect
                    x={x + 3}
                    y="35"
                    width="14"
                    height="30"
                    rx="7"
                    fill="#41454e"
                  />
                  <path
                    d={"M" + (x + 5) + " 54v-9q0-7 7-7"}
                    fill="none"
                    stroke="#81858d"
                  />
                </g>
              ))}
            </g>
          ),
          watch: (
            <g transform="rotate(24 40 40)">
              <rect x="24" y="2" width="32" height="76" rx="9" fill="#e8bc9d" />
              <rect
                x="14"
                y="13"
                rx="14"
                width="52"
                height="54"
                fill="#b69378"
              />
              <rect
                x="17"
                y="16"
                rx="12"
                width="46"
                height="48"
                fill="#17151a"
              />
              {["#ff5d74", "#ccff62", "#65e2ed"].map((c, i) => (
                <circle
                  key={c}
                  cx="40"
                  cy="40"
                  r={17 - i * 5}
                  stroke={c}
                  strokeDasharray={80 - i * 24 + " 40"}
                  fill="none"
                  strokeWidth="4"
                />
              ))}
            </g>
          ),
          shoe: (
            <g transform="rotate(-15 40 40)">
              <path
                d="M5 54Q3 47 18 44L41 23Q50 35 66 26L75 54Q43 65 5 58Z"
                fill="#d5d5d4"
                stroke="#a6a7ad"
              />
              <path d="M7 51L34 43 74 37V55L7 57" fill="#515660" />
              <path d="M7 54H75V61H7Z" fill="white" />
              <path d="M26 38Q19 60 61 33Q25 47 26 38" fill="#ed6346" />
            </g>
          ),
          camera: (
            <g>
              <rect x="5" y="24" width="70" height="43" rx="7" fill="#25272a" />
              <path d="M24 26L31 15H53L59 26" fill="#292b2c" />
              <circle cx="43" cy="46" r="21" stroke="#666" strokeWidth="5" />
              <circle cx="43" cy="46" r="11" fill="#283d4b" />
              <circle cx="39" cy="41" r="4" fill="#98b7ca" />
            </g>
          ),
          tablet: (
            <g transform="rotate(15 40 40)">
              <rect
                x="15"
                y="6"
                width="50"
                height="68"
                rx="6"
                fill="#8c9dae"
                stroke="#222"
                strokeWidth="4"
              />
              <circle cx="40" cy="40" r="17" fill="#bbdbeb" />
            </g>
          ),
        }[type] || <path fill="#d69956" d="M9 24L40 9 71 24V58L40 73 9 58Z" />}
      </svg>
    </div>
  );
}
