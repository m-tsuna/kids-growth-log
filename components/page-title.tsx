// ページの見出し：1文字ずつ色を変えて、子どもらしくする

const COLORS = ["text-pink-500", "text-orange-500", "text-amber-500", "text-emerald-500", "text-sky-500", "text-violet-500"];

export function PageTitle({ text, icon }: { text: string; icon: string }) {
  return (
    <h1 className="mb-4 flex items-center gap-2 text-2xl font-bold tracking-wide" aria-label={text}>
      <span aria-hidden className="text-3xl">
        {icon}
      </span>
      <span aria-hidden>
        {[...text].map((ch, i) => (
          <span key={i} className={COLORS[i % COLORS.length]}>
            {ch}
          </span>
        ))}
      </span>
    </h1>
  );
}
