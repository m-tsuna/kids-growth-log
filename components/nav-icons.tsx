// メニューの絵（手描き風の線の絵）

const P = { fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round" } as const;

export function HomeIcon() {
  return (
    <svg aria-hidden viewBox="0 0 24 24" width="24" height="24">
      <path {...P} d="M3.5 11.5 L12 4 L20.5 11.5" />
      <path {...P} d="M6 10 V20 H18 V10" />
      <path {...P} d="M10 20 V14.5 H14 V20" />
    </svg>
  );
}

export function PencilIcon() {
  return (
    <svg aria-hidden viewBox="0 0 24 24" width="24" height="24">
      <path {...P} d="M15.5 4.5 L19.5 8.5 L9 19 L4.5 19.5 L5 15 Z" />
      <path {...P} d="M13.5 6.5 L17.5 10.5" />
    </svg>
  );
}

export function BoxIcon() {
  return (
    <svg aria-hidden viewBox="0 0 24 24" width="24" height="24">
      <path {...P} d="M4 8 L12 4 L20 8 V16.5 L12 20.5 L4 16.5 Z" />
      <path {...P} d="M4 8 L12 12 L20 8 M12 12 V20.5" />
    </svg>
  );
}
