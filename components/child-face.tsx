// 子どものマーク：まるい顔に、選んだ色の髪の毛（絵本のような素朴な顔）

export function ChildFace({ color, size = 28 }: { color: string; size?: number }) {
  return (
    <svg aria-hidden viewBox="0 0 40 40" width={size} height={size} className="shrink-0">
      <circle cx="20" cy="22" r="14" fill="#f8d9c2" stroke="#3e4645" strokeWidth="1.6" />
      <path d="M6.2 21 A13.8 13.8 0 0 1 33.8 21 Q27.5 14.5 20 17.5 Q12.5 14.5 6.2 21 Z" fill={color} stroke="#3e4645" strokeWidth="1.6" strokeLinejoin="round" />
      <circle cx="15" cy="24" r="1.6" fill="#3e4645" />
      <circle cx="25" cy="24" r="1.6" fill="#3e4645" />
      <ellipse cx="11.8" cy="28" rx="2.4" ry="1.6" fill="#ee9a8f" opacity="0.75" />
      <ellipse cx="28.2" cy="28" rx="2.4" ry="1.6" fill="#ee9a8f" opacity="0.75" />
      <path d="M17.2 28.6 Q20 31 22.8 28.6" fill="none" stroke="#3e4645" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}
