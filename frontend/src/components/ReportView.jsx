import { METRIC_GROUPS, SKILLS, formatMetric, getBand, getObservations } from '../lib/report';
import AnswerCard from './AnswerCard';
import Meter from './Meter';

/** The report on one scored interview. Also used for the sample report. */
export default function ReportView({ evaluation }) {
    const { hireabilityIndex, feedback, strengths, focusAreas, criteria, metrics, answers, gradedBy, shortened } = evaluation;
    const band = getBand(hireabilityIndex);
    const observations = getObservations(metrics);
    const weakest = answers.findIndex((a) => a.score === metrics.weakestAnswer);

    return (
        <div className="space-y-12">
            <section className="grid gap-8 md:grid-cols-[auto_1fr] md:gap-12">
                <div>
                    <h2 className="font-semibold text-slate-700">Hireability Index</h2>
                    <p className="mt-1 text-7xl font-bold leading-none tracking-tight text-slate-900">{hireabilityIndex}</p>
                    <p className="mt-3 flex items-center gap-2 font-semibold text-slate-800">
                        <span className={`h-2.5 w-2.5 rounded-full ${band.dot}`} aria-hidden="true" />
                        {band.label}
                    </p>
                    <p className="mt-1 text-sm text-slate-600">Out of 100, from {answers.length} {answers.length === 1 ? 'answer' : 'answers'}</p>
                </div>
                <div className="max-w-prose">
                    <p className="text-lg leading-relaxed text-slate-800">{feedback}</p>
                    {answers.length < 3 && (
                        <p className="mt-3 text-slate-600">Fewer than three answers is too little to judge fairly, so treat this index as a rough guide.</p>
                    )}
                    {shortened && (
                        <p className="mt-3 text-slate-600">This interview was very long, so each answer was shortened before grading.</p>
                    )}
                </div>
            </section>

            <section className="grid gap-10 md:grid-cols-2 md:gap-12">
                <div>
                    <h2 className="text-xl font-bold text-slate-900">Your skills</h2>
                    <ul className="mt-5 space-y-4">
                        {Object.entries(SKILLS).map(([name, { label, about }]) => <Meter key={name} label={label} value={criteria[name]} about={about} />)}
                    </ul>
                </div>
                <div className="space-y-8">
                    <TextList title="Keep doing" items={strengths} />
                    <TextList title="Study next" items={focusAreas} />
                    <TextList title="What the numbers show" items={observations} />
                </div>
            </section>

            <section>
                <h2 className="text-xl font-bold text-slate-900">Answer by answer</h2>
                <p className="mt-1 text-slate-600">Your weakest answer is open, because fixing it will raise your index the most.</p>
                <div className="mt-4 border-t border-slate-200">
                    {answers.map((graded, i) => <AnswerCard key={i} number={i + 1} graded={graded} isOpen={i === weakest} />)}
                </div>
            </section>

            <section>
                <h2 className="text-xl font-bold text-slate-900">All the numbers</h2>
                <p className="mt-1 text-slate-600">None of these change your index. They show how you came across.</p>
                <div className="mt-6 grid gap-x-12 gap-y-9 md:grid-cols-2">
                    {Object.entries(METRIC_GROUPS).map(([group, items]) => (
                        <div key={group}>
                            <h3 className="font-semibold text-slate-900">{group}</h3>
                            <dl className="mt-2 divide-y divide-slate-200 border-y border-slate-200">
                                {Object.entries(items).map(([name, info]) => (
                                    <div key={name} className="grid grid-cols-[1fr_auto] gap-x-4 py-2.5">
                                        <dt className="text-slate-800">{info.label}</dt>
                                        <dd className={`text-right ${metrics[name] === null ? 'text-slate-500' : 'font-semibold text-slate-900'}`}>{formatMetric(info, metrics[name])}</dd>
                                        {info.about && <dd className="col-span-2 text-sm text-slate-600">{info.about}</dd>}
                                    </div>
                                ))}
                            </dl>
                        </div>
                    ))}
                </div>
            </section>

            <section className="max-w-prose text-slate-600">
                <h2 className="text-xl font-bold text-slate-900">How the index is worked out</h2>
                <p className="mt-2">
                    The AI grades each answer from 0 to 4 on five skills and has to quote the words that decided it. The app then works out the index from those grades:{' '}
                    {Object.values(SKILLS).map(({ label, weight }) => `${label.toLowerCase()} ${weight}%`).join(', ')}.
                </p>
                {gradedBy && <p className="mt-2">Graded by {gradedBy}. An AI can be wrong, so use this for practice and not as a verdict.</p>}
            </section>
        </div>
    );
}

function TextList({ title, items }) {
    if (!items?.length) return null;
    return (
        <div>
            <h2 className="text-xl font-bold text-slate-900">{title}</h2>
            <ul className="mt-3 list-disc space-y-1.5 pl-5 text-slate-700 marker:text-slate-400">
                {items.map((item) => <li key={item}>{item}</li>)}
            </ul>
        </div>
    );
}
