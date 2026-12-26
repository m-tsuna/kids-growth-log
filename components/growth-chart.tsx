"use client";

// 成長曲線のグラフ（F-05）
// 薄い砂色の帯：3〜97パーセンタイル（子どもの線の色と重ならない色）（同じ月齢の子の94%が入る範囲。母子手帳の帯と同じ）
// 少し濃い帯：10〜90パーセンタイル、点線：50パーセンタイル（真ん中）
// 色の付いた点と線：この子の記録

import { Area, CartesianGrid, ComposedChart, Line, ResponsiveContainer, XAxis, YAxis } from "recharts";
import { bandRows } from "@/lib/growth";
import type { MeasureKey, Sex } from "@/lib/types";

export type ChartPoint = { m: number; v: number; id: string };

type Props = {
  measure: MeasureKey;
  sex: Sex;
  points: ChartPoint[];
  /** 横の軸の右端（月齢） */
  maxMonths: number;
  color: string;
  /** 細い線で重ねる、きょうだいの記録 */
  overlays?: { id: string; color: string; points: ChartPoint[] }[];
  /** 大きく見せる点（保存したばかりの記録） */
  highlightId?: string | null;
};

/** 横の軸の目盛り：2歳までは3か月ごと、それより先は1歳ごと */
function ticks(max: number): number[] {
  const step = max <= 24 ? 3 : 12;
  const out: number[] = [];
  for (let m = 0; m <= max; m += step) out.push(m);
  return out;
}

function tickLabel(m: number, max: number): string {
  if (max <= 24) return m === 0 ? "0" : m % 12 === 0 ? `${m / 12}歳` : `${m}か月`;
  return `${m / 12}歳`;
}

/** 縦の軸の目盛り：きりのよい幅で、多くても8本 */
function yTicks(min: number, max: number): number[] {
  // 1・2・5 → 10・20・50 → 100… と、8本以内に収まるまで幅を広げる（けた外れの値でも画面が固まらないように）
  let step = 1;
  for (let i = 0; (max - min) / step > 7; i++) step = [2, 5, 10][i % 3] * 10 ** Math.floor(i / 3);
  const out: number[] = [];
  const first = Math.ceil(min / step) * step;
  for (let i = 0; i <= 7 && first + i * step <= max; i++) out.push(first + i * step);
  return out;
}

export function GrowthChart({ measure, sex, points, maxMonths, color, overlays = [], highlightId }: Props) {
  const band = bandRows(measure, sex, maxMonths).map((r) => ({
    m: r[0],
    outer: [r[1], r[7]] as [number, number],
    inner: [r[2], r[6]] as [number, number],
    mid: r[4],
  }));
  const inRange = band.filter((b) => b.m <= maxMonths + 6);
  const inside = (list: ChartPoint[]) => list.filter((p) => p.m <= maxMonths);
  // 期間の外へ続く線を右端まで引けるよう、1つ先の点まで渡す（点そのものは描かない）
  const toLine = (list: ChartPoint[]) => list.slice(0, inside(list).length + 1);
  const shown = [...inside(points), ...overlays.flatMap((o) => inside(o.points))];
  const values = [...inRange.flatMap((b) => b.outer), ...shown.map((p) => p.v)];
  const step = measure === "weight" || measure === "foot" ? 1 : 5;
  // 帯の無い足のサイズは、記録の上下に1cm ずつ余白を付ける（記録がまだ無ければ 8〜16cm）
  const pad = measure === "foot" ? 1 : 0;
  const yMin = values.length === 0 ? 8 : Math.max(0, Math.floor(Math.min(...values) / step) * step - pad);
  const yMax = values.length === 0 ? 16 : Math.ceil(Math.max(...values) / step) * step + pad;

  return (
    <div className="h-72 w-full" data-testid="growth-chart">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart margin={{ top: 8, right: 12, bottom: 4, left: -12 }}>
          <CartesianGrid stroke="#efe8da" />
          <XAxis
            type="number"
            dataKey="m"
            domain={[0, maxMonths]}
            ticks={ticks(maxMonths)}
            tickFormatter={(m: number) => tickLabel(m, maxMonths)}
            allowDataOverflow
            tick={{ fontSize: 11, fill: "#7d7366" }}
          />
          <YAxis type="number" domain={[yMin, yMax]} allowDataOverflow ticks={yTicks(yMin, yMax)} interval={0} tick={{ fontSize: 11, fill: "#7d7366" }} width={44} />
          <Area data={band} dataKey="outer" stroke="none" fill="#efe3c6" fillOpacity={0.85} activeDot={false} isAnimationActive={false} />
          <Area data={band} dataKey="inner" stroke="none" fill="#e2cfa3" fillOpacity={0.6} activeDot={false} isAnimationActive={false} />
          <Line data={band} dataKey="mid" stroke="#9a8460" strokeDasharray="4 4" strokeWidth={1} dot={false} activeDot={false} isAnimationActive={false} />
          {overlays.map((o) => (
            <Line
              key={o.id}
              data={toLine(o.points)}
              dataKey="v"
              stroke={o.color}
              strokeWidth={1.5}
              activeDot={false}
              isAnimationActive={false}
              dot={(p: { cx?: number; cy?: number; payload?: ChartPoint }) =>
                p.payload && p.payload.m > maxMonths ? <g key={p.payload.id} /> : <circle key={p.payload?.id} cx={p.cx} cy={p.cy} r={2} fill={o.color} data-overlay={o.id} />
              }
            />
          ))}
          <Line
            data={toLine(points)}
            dataKey="v"
            stroke={color}
            strokeWidth={2.5}
            activeDot={false}
            isAnimationActive={false}
            dot={(p: { cx?: number; cy?: number; payload?: ChartPoint }) => {
              if (p.payload && p.payload.m > maxMonths) return <g key={p.payload.id} />;
              const big = p.payload?.id === highlightId;
              return (
                <circle
                  key={p.payload?.id}
                  cx={p.cx}
                  cy={p.cy}
                  r={big ? 7 : 4}
                  fill={big ? "#fff" : color}
                  stroke={color}
                  strokeWidth={big ? 3 : 1}
                  data-record={p.payload?.id}
                />
              );
            }}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}
