import React, {useRef, useState} from 'react';
import {RotateCcw} from 'lucide-react';
import {CurvePoint} from '../types/studio';

type CurveChannel = 'master' | 'red' | 'green' | 'blue';

interface CurveEditorProps {
  curves: {
    master: CurvePoint[];
    red: CurvePoint[];
    green: CurvePoint[];
    blue: CurvePoint[];
  };
  onChange: (channel: CurveChannel, points: CurvePoint[]) => void;
  onCommit: (label: string) => void;
}

const CHANNEL_COLOR: Record<CurveChannel, string> = {
  master: '#F1F0E8',
  red: '#EF4444',
  green: '#78947D',
  blue: '#60A5FA',
};

export const CurveEditor: React.FC<CurveEditorProps> = ({
  curves,
  onChange,
  onCommit,
}) => {
  const [channel, setChannel] = useState<CurveChannel>('master');
  const [draggingIdx, setDraggingIdx] = useState<number | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);

  const points = [...curves[channel]].sort((a, b) => a[0] - b[0]);

  const toNorm = (clientX: number, clientY: number): CurvePoint => {
    const rect = svgRef.current!.getBoundingClientRect();
    const x = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    const y = Math.max(0, Math.min(1, 1 - (clientY - rect.top) / rect.height));
    return [Number(x.toFixed(3)), Number(y.toFixed(3))];
  };

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!svgRef.current) return;
    const [nx, ny] = toNorm(e.clientX, e.clientY);
    let hitIdx = -1;
    let bestDist = 0.08;
    points.forEach((pt, idx) => {
      const d = Math.hypot(pt[0] - nx, pt[1] - ny);
      if (d < bestDist) {
        bestDist = d;
        hitIdx = idx;
      }
    });

    if (hitIdx !== -1) {
      setDraggingIdx(hitIdx);
      svgRef.current.setPointerCapture(e.pointerId);
    } else if (points.length < 8) {
      const next = [...points, [nx, ny] as CurvePoint].sort((a, b) => a[0] - b[0]);
      const newIdx = next.findIndex((p) => p[0] === nx && p[1] === ny);
      onChange(channel, next);
      setDraggingIdx(newIdx);
      svgRef.current.setPointerCapture(e.pointerId);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (draggingIdx === null || !svgRef.current) return;
    const [nx, ny] = toNorm(e.clientX, e.clientY);
    const updated = [...points];
    if (draggingIdx === 0) {
      updated[0] = [0, ny];
    } else if (draggingIdx === updated.length - 1) {
      updated[updated.length - 1] = [1, ny];
    } else {
      const minX = updated[draggingIdx - 1][0] + 0.03;
      const maxX = updated[draggingIdx + 1][0] - 0.03;
      updated[draggingIdx] = [Math.max(minX, Math.min(maxX, nx)), ny];
    }
    onChange(channel, updated);
  };

  const handlePointerUp = () => {
    if (draggingIdx !== null) {
      setDraggingIdx(null);
      onCommit(`Adjust ${channel} curve`);
    }
  };

  const handleReset = () => {
    const def: CurvePoint[] =
      channel === 'master'
        ? [
            [0, 0],
            [0.25, 0.25],
            [0.5, 0.5],
            [0.75, 0.75],
            [1, 1],
          ]
        : [
            [0, 0],
            [0.5, 0.5],
            [1, 1],
          ];
    onChange(channel, def);
    onCommit(`Reset ${channel} curve`);
  };

  const polylinePoints = points
    .map(([x, y]) => `${(x * 200).toFixed(1)},${((1 - y) * 200).toFixed(1)}`)
    .join(' ');

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1 rounded-lg bg-[#E4EAE5] p-0.5 dark:bg-[#101713] border border-transparent dark:border-[#303D34]">
          {(['master', 'red', 'green', 'blue'] as CurveChannel[]).map((ch) => (
            <button
              key={ch}
              type="button"
              onClick={() => setChannel(ch)}
              className={`rounded-md px-2.5 py-1 text-[11px] font-medium capitalize transition-colors ${
                channel === ch
                  ? 'bg-white text-[#151D18] shadow-xs dark:bg-[#1D3027] dark:text-[#F1F0E8]'
                  : 'text-[#5A675F] hover:text-[#151D18] dark:text-[#A7B2A8] dark:hover:text-[#F1F0E8]'
              }`}
            >
              {ch}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={handleReset}
          className="inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] text-[#5A675F] hover:text-[#151D18] dark:text-[#A7B2A8] dark:hover:text-[#F1F0E8]"
        >
          <RotateCcw className="h-3 w-3" />
          Reset
        </button>
      </div>

      <div className="relative aspect-square w-full overflow-hidden rounded-lg border border-[#D6DDD7] bg-[#101713] dark:border-[#303D34]">
        <svg
          ref={svgRef}
          viewBox="0 0 200 200"
          className="h-full w-full touch-none select-none cursor-crosshair"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
        >
          {[50, 100, 150].map((pos) => (
            <React.Fragment key={pos}>
              <line x1={pos} y1={0} x2={pos} y2={200} stroke="#233028" strokeWidth="1" />
              <line x1={0} y1={pos} x2={200} y2={pos} stroke="#233028" strokeWidth="1" />
            </React.Fragment>
          ))}
          <line x1={0} y1={200} x2={200} y2={0} stroke="#3C4E42" strokeWidth="1" strokeDasharray="3 3" />

          <polyline
            fill="none"
            stroke={CHANNEL_COLOR[channel]}
            strokeWidth="2"
            points={polylinePoints}
          />

          {points.map(([x, y], idx) => (
            <circle
              key={`${idx}-${x}`}
              cx={x * 200}
              cy={(1 - y) * 200}
              r={draggingIdx === idx ? 6 : 4.5}
              fill="#101713"
              stroke={CHANNEL_COLOR[channel]}
              strokeWidth="2"
              onDoubleClick={(e) => {
                e.stopPropagation();
                if (idx > 0 && idx < points.length - 1) {
                  const next = points.filter((_, i) => i !== idx);
                  onChange(channel, next);
                  onCommit(`Remove ${channel} curve point`);
                }
              }}
            />
          ))}
        </svg>
      </div>
      <p className="text-[11px] text-[#5A675F] dark:text-[#A7B2A8]">
        Click to add points, drag to shape tone response, double-click interior points to remove.
      </p>
    </div>
  );
};
