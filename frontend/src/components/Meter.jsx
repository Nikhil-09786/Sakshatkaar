/** One row of a list of bars: a name, a bar out of 100 and the number. */
export default function Meter({ label, value, about }) {
    return (
        <li className="grid grid-cols-[6rem_1fr_2.5rem] items-center gap-x-4 gap-y-1">
            <span className="font-semibold text-slate-900">{label}</span>
            <span className="h-2 rounded-full bg-blue-100" aria-hidden="true">
                <span className="block h-2 rounded-full bg-blue-600" style={{ width: `${value}%` }} />
            </span>
            <span className="text-right font-semibold tabular-nums text-slate-900">{value}</span>
            {about && <span className="col-span-3 text-sm text-slate-600 sm:col-start-2">{about}</span>}
        </li>
    );
}
