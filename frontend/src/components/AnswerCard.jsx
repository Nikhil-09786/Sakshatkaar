import { SKILLS, getBand, splitByQuote } from '../lib/report';
import Icon from './Icon';

/** One graded answer, laid out like a checked answer sheet: the marks in the margin, notes under the answer. */
export default function AnswerCard({ number, graded, isOpen }) {
    const { question, answer, score, quote, scores, good, improve, betterAnswer } = graded;
    const band = getBand(score);

    return (
        <details open={isOpen} className="group border-b border-slate-200 last:border-b-0">
            <summary className="grid cursor-pointer list-none grid-cols-[3.5rem_1fr_1.25rem] items-start gap-4 py-5 hover:bg-slate-50 sm:px-4 [&::-webkit-details-marker]:hidden">
                <span>
                    <span className="block text-2xl font-bold leading-none text-slate-900">{score}</span>
                    <span className={`mt-2 block h-1 w-8 rounded-full ${band.dot}`} aria-hidden="true" />
                    <span className="sr-only">out of 100, {band.label}</span>
                </span>
                <span className="font-semibold text-slate-900">{number}. {question}</span>
                <Icon name="chevron" className="mt-0.5 h-5 w-5 text-slate-500 transition-transform group-open:rotate-90" />
            </summary>

            <div className="space-y-5 pb-7 sm:pl-[5.5rem] sm:pr-12">
                <div>
                    <p className="whitespace-pre-line break-words leading-relaxed text-slate-700">
                        {splitByQuote(answer, quote).map(({ text, isQuoted }, i) => (
                            isQuoted
                                ? <mark key={i} className="bg-amber-200 text-slate-900">{text}</mark>
                                : <span key={i}>{text}</span>
                        ))}
                    </p>
                    {quote && <p className="mt-2 text-sm text-slate-600">The highlighted words decided this grade.</p>}
                </div>
                <dl className="flex flex-wrap gap-x-6 gap-y-1 text-sm text-slate-700">
                    {Object.entries(SKILLS).map(([name, { label }]) => (
                        <div key={name} className="flex gap-1.5">
                            <dt>{label}</dt>
                            <dd className="font-semibold tabular-nums text-slate-900">{scores[name]}/4</dd>
                        </div>
                    ))}
                </dl>
                <Note title="What worked">{good}</Note>
                <Note title="What to fix">{improve}</Note>
                {betterAnswer && (
                    <div className="rounded-lg bg-blue-50 px-4 py-3">
                        <Note title="A stronger answer">{betterAnswer}</Note>
                    </div>
                )}
            </div>
        </details>
    );
}

function Note({ title, children }) {
    if (!children) return null;
    return (
        <div>
            <h4 className="font-semibold text-slate-900">{title}</h4>
            <p className="mt-0.5 leading-relaxed text-slate-700">{children}</p>
        </div>
    );
}
