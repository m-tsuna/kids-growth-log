// ホームの上の絵：ガーランド・木・小鳥・おひさま・虹の線（水彩の絵本のような飾り。オリジナルの絵）

const LEAF_DOTS = [
  [276, 30], [290, 22], [304, 28], [318, 22], [330, 32], [284, 42], [298, 38], [312, 40], [326, 46], [292, 54], [308, 52], [320, 60],
];

export function Scenery() {
  return (
    <svg aria-hidden viewBox="0 0 360 110" className="mb-1 block h-auto w-full">
      {/* 虹の線 */}
      {["#e8876b", "#e0b443", "#f3e3a8", "#7fb07c", "#6f9fd1"].map((c, i) => (
        <path key={c} d={`M-10 ${118 - i * 7} Q60 ${70 - i * 7} 150 ${112 - i * 6}`} fill="none" stroke={c} strokeWidth="6" strokeLinecap="round" opacity="0.55" />
      ))}
      {/* おひさま */}
      <circle cx="196" cy="30" r="16" fill="#e0b443" opacity="0.85" />
      <circle cx="196" cy="30" r="22" fill="none" stroke="#e0b443" strokeWidth="2" strokeDasharray="3 6" opacity="0.7" />
      {/* ガーランド */}
      <path d="M0 8 Q90 30 180 6" fill="none" stroke="#8a8174" strokeWidth="1" />
      {["#7fb07c", "#6f9fd1", "#3f5f78", "#e0b443", "#7fb07c", "#dc7457", "#3f5f78", "#a08cc8"].map((c, i) => {
        const x = 12 + i * 22;
        const y = 8 + Math.sin((x / 180) * Math.PI) * 11 - (x > 150 ? 2 : 0);
        return <path key={i} d={`M${x - 7} ${y} L${x + 7} ${y} L${x} ${y + 14} Z`} fill={c} opacity="0.9" />;
      })}
      {/* 木 */}
      <path d="M296 108 L300 62 L306 62 L311 108 Z" fill="#e28fae" opacity="0.85" />
      <path d="M303 80 L288 66" stroke="#e28fae" strokeWidth="4" strokeLinecap="round" opacity="0.85" />
      <ellipse cx="302" cy="40" rx="38" ry="32" fill="#a9cf9b" opacity="0.9" />
      {LEAF_DOTS.map(([x, y]) => (
        <ellipse key={`${x}-${y}`} cx={x} cy={y} rx="3.4" ry="4.4" fill="#5f8f5f" opacity="0.75" />
      ))}
      {/* 小鳥 */}
      <g transform="translate(238 44)">
        <path d="M0 8 Q8 -2 20 4 Q28 0 32 4 Q24 6 22 12 Q12 18 0 8 Z" fill="#6f9fd1" />
        <path d="M10 6 Q16 -6 24 -2 Q18 2 16 8 Z" fill="#3f6f9f" />
        <circle cx="27" cy="5" r="1.2" fill="#3e4645" />
        <path d="M32 4 L37 5 L32 6.5 Z" fill="#e0b443" />
      </g>
      {/* 草 */}
      {[214, 226, 340, 352].map((x) => (
        <path key={x} d={`M${x} 108 Q${x - 3} 98 ${x - 6} 92 M${x} 108 Q${x + 1} 96 ${x + 4} 90`} fill="none" stroke="#7fb07c" strokeWidth="2" strokeLinecap="round" />
      ))}
    </svg>
  );
}
