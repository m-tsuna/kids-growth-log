// 日付と月齢の計算
//
// 月齢はピヨログ・母子手帳と同じ数え方：生まれた日が 0歳0か月0日。
// 例）2023-10-16 生まれ → 2023-12-18 は 0歳2か月2日
// 生まれた日が月末で、その月に同じ日が無いとき（1/31 生まれの 2月）は、その月の最後の日を「〇か月ちょうど」とする。

/** グラフの横の軸で使う「1か月の平均の日数」 */
export const DAYS_PER_MONTH = 30.4375;

const YMD = /^(\d{4})-(\d{2})-(\d{2})$/;

/** "YYYY-MM-DD" を年・月・日に分ける。ありえない日付（2月30日・1900年より前など）は null */
export function parseYmd(s: string): { y: number; m: number; d: number } | null {
  const hit = YMD.exec(s);
  if (!hit) return null;
  const y = Number(hit[1]);
  const m = Number(hit[2]);
  const d = Number(hit[3]);
  if (y < 1900 || m < 1 || m > 12 || d < 1 || d > daysInMonth(y, m)) return null;
  return { y, m, d };
}

export function isValidYmd(s: string): boolean {
  return parseYmd(s) !== null;
}

/** その月の日数 */
export function daysInMonth(y: number, m: number): number {
  // Date.UTC の月は 0 始まり。翌月の0日＝その月の最後の日
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}

/** 日付を「1970年からの日数」にする（時差の影響を受けないよう UTC で数える） */
function dayNumber(y: number, m: number, d: number): number {
  const t = new Date(0);
  t.setUTCFullYear(y, m - 1, d); // Date.UTC は 0〜99年を 1900年代にするので setUTCFullYear を使う
  return Math.round(t.getTime() / 86400000);
}

/** 2つの日付の間の日数（b − a） */
export function daysBetween(a: string, b: string): number {
  const p = parseYmd(a);
  const q = parseYmd(b);
  if (!p || !q) return NaN;
  return dayNumber(q.y, q.m, q.d) - dayNumber(p.y, p.m, p.d);
}

/** 生まれてからの年・か月・日。測った日が生まれる前なら null */
export function ageParts(birth: string, date: string): { years: number; months: number; days: number } | null {
  const b = parseYmd(birth);
  const t = parseYmd(date);
  if (!b || !t) return null;
  if (daysBetween(birth, date) < 0) return null;

  let total = (t.y - b.y) * 12 + (t.m - b.m);
  // 「total か月ちょうど」の日（月末は詰める）が測った日より後なら、まだ1か月足りない
  const anchor = (n: number) => {
    const y = b.y + Math.floor((b.m - 1 + n) / 12);
    const m = ((b.m - 1 + n) % 12) + 1;
    return { y, m, d: Math.min(b.d, daysInMonth(y, m)) };
  };
  let a = anchor(total);
  if (dayNumber(a.y, a.m, a.d) > dayNumber(t.y, t.m, t.d)) {
    total -= 1;
    a = anchor(total);
  }
  const days = dayNumber(t.y, t.m, t.d) - dayNumber(a.y, a.m, a.d);
  return { years: Math.floor(total / 12), months: total % 12, days };
}

/** グラフ用の月齢（小数）。例）2か月15日 → 約 2.49 */
export function ageInMonths(birth: string, date: string): number | null {
  const p = ageParts(birth, date);
  if (!p) return null;
  return p.years * 12 + p.months + p.days / DAYS_PER_MONTH;
}

/** 「3歳1か月」の形 */
export function formatAge(birth: string, date: string): string {
  const p = ageParts(birth, date);
  if (!p) return "—";
  return `${p.years}歳${p.months}か月`;
}

/** 端末の時計で今日の "YYYY-MM-DD"（画面の部品の外で呼ぶ） */
export function todayYmd(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/** 「2か月で」「12日で」のような間隔の言い方 */
export function formatInterval(from: string, to: string): string {
  const days = daysBetween(from, to);
  if (!(days >= 0)) return "";
  const p = ageParts(from, to);
  if (!p) return "";
  const months = p.years * 12 + p.months;
  if (months === 0) return `${days}日で`;
  return `${months}か月で`;
}
