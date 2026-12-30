import { useEffect, useRef, useState } from 'react';
import { formatDate } from '../lib/report';

const HEIGHT = 200;
const SPACE = { top: 14, right: 40, bottom: 26, left: 30 };
const shortDate = (date) => new Date(date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });

/** The index over time. `points` is a list of { id, date, title, value }, oldest first. */
export default function TrendChart({ points, onOpen }) {
    const box = useRef(null);
    const [width, setWidth] = useState(0);
    const [active, setActive] = useState(null);

    useEffect(() => {
        const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
        observer.observe(box.current);
        return () => observer.disconnect();
    }, []);

    const last = points.length - 1;
    const x = (i) => SPACE.left + (i * (width - SPACE.left - SPACE.right)) / last;
    const y = (value) => SPACE.top + ((100 - value) * (HEIGHT - SPACE.top - SPACE.bottom)) / 100;
    const line = points.map((p, i) => `${i ? 'L' : 'M'}${x(i)},${y(p.value)}`).join('');

    const moveTo = (e) => {
        const position = (e.clientX - box.current.getBoundingClientRect().left - SPACE.left) / (width - SPACE.left - SPACE.right);
        setActive(Math.min(last, Math.max(0, Math.round(position * last))));
    };
    const handleKey = (e) => {
        if (e.key === 'ArrowLeft') setActive((i) => Math.max(0, (i ?? last + 1) - 1));
        if (e.key === 'ArrowRight') setActive((i) => Math.min(last, (i ?? last - 1) + 1));
        if (e.key === 'Enter' && active !== null) onOpen(points[active].id);
    };

    return (
        <div
            ref={box}
            role="img"
            tabIndex={0}
            aria-label={`Index over ${points.length} interviews, from ${points[0].value} to ${points[last].value}. The same numbers are in the list below.`}
            className="relative cursor-pointer rounded"
            style={{ height: HEIGHT }}
            onPointerMove={moveTo}
            onPointerLeave={() => setActive(null)}
            onBlur={() => setActive(null)}
            onKeyDown={handleKey}
            onClick={() => active !== null && onOpen(points[active].id)}
        >
            {width > 0 && (
                <svg width={width} height={HEIGHT} className="block" aria-hidden="true">
                    {[0, 50, 100].map((tick) => (
                        <g key={tick}>
                            <line x1={SPACE.left} x2={width - SPACE.right} y1={y(tick)} y2={y(tick)} className="stroke-slate-200" />
                            <text x={SPACE.left - 8} y={y(tick) + 4} textAnchor="end" className="fill-slate-500 text-xs tabular-nums">{tick}</text>
                        </g>
                    ))}
                    {active !== null && <line x1={x(active)} x2={x(active)} y1={SPACE.top} y2={HEIGHT - SPACE.bottom} className="stroke-slate-400" />}
                    <path d={line} className="fill-none stroke-blue-600" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
                    {points.map((p, i) => (last < 15 || i === last || i === active) && (
                        <circle key={p.id} cx={x(i)} cy={y(p.value)} r={i === active ? 6 : 4.5} className="fill-blue-600 stroke-white" strokeWidth="2" />
                    ))}
                    <text x={x(last) + 11} y={y(points[last].value) + 5} className="fill-slate-900 text-sm font-semibold">{points[last].value}</text>
                    <text x={SPACE.left} y={HEIGHT - 6} className="fill-slate-500 text-xs">{shortDate(points[0].date)}</text>
                    <text x={width - SPACE.right} y={HEIGHT - 6} textAnchor="end" className="fill-slate-500 text-xs">{shortDate(points[last].date)}</text>
                </svg>
            )}
            {active !== null && (
                <div
                    className="pointer-events-none absolute top-0 z-10 w-max max-w-52 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm shadow-md"
                    style={active > last / 2 ? { right: width - x(active) + 12 } : { left: x(active) + 12 }}
                >
                    <p className="text-base font-semibold text-slate-900">{points[active].value}</p>
                    <p className="text-slate-700">{points[active].title}</p>
                    <p className="text-slate-500">{formatDate(points[active].date)}</p>
                </div>
            )}
        </div>
    );
}
