// ページの見出し：落ち着いた文字の下に、三角の旗（ガーランド）を並べる

const FLAGS = ["#7fb07c", "#6f9fd1", "#3f5f78", "#e0b443", "#dc7457", "#7fb07c", "#a08cc8"];

export function PageTitle({ text }: { text: string }) {
  return (
    <div className="mb-4">
      <h1 className="text-2xl font-bold tracking-wider text-ink">{text}</h1>
      <Garland />
    </div>
  );
}

/** 三角の旗のガーランド（飾り） */
export function Garland({ className = "" }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 140 18" className={`mt-1 h-4 w-36 ${className}`}>
      <path d="M2 3 Q70 9 138 3" fill="none" stroke="#8a8174" strokeWidth="1" />
      {FLAGS.map((c, i) => {
        const x = 8 + i * 19;
        const y = 3 + Math.sin((x / 140) * Math.PI) * 3.4;
        return <path key={i} d={`M${x - 6} ${y} L${x + 6} ${y} L${x} ${y + 11} Z`} fill={c} opacity="0.92" />;
      })}
    </svg>
  );
}
