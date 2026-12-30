import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import axiosClient, { getErrorMessage } from '../api/axiosClient';
import Icon from '../components/Icon';
import Meter from '../components/Meter';
import Notice from '../components/Notice';
import TrendChart from '../components/TrendChart';
import { SKILLS, formatDate, getBand } from '../lib/report';
import { clearDraft, loadDraft, loadUser } from '../lib/storage';

const average = (numbers) => Math.round(numbers.reduce((sum, n) => sum + n, 0) / numbers.length);

export default function Dashboard() {
    const [sessions, setSessions] = useState(null);
    const [error, setError] = useState('');
    const [draft, setDraft] = useState(loadDraft);
    const { state } = useLocation();
    const navigate = useNavigate();

    useEffect(() => {
        axiosClient.get('/sessions')
            .then(({ data }) => setSessions(data.data))
            .catch((err) => setError(getErrorMessage(err)));
    }, []);

    const handleLogout = () => {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        clearDraft();
        navigate('/');
    };

    return (
        <div className="min-h-dvh bg-slate-50 text-slate-800">
            <header className="border-b border-slate-200 bg-white">
                <div className="mx-auto flex max-w-4xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
                    <p className="flex items-center gap-2 text-lg font-bold text-slate-900">
                        <Icon name="chat" className="h-6 w-6 text-blue-600" />
                        Sakshatkaar
                    </p>
                    <button type="button" onClick={handleLogout} className="btn-secondary">Log out</button>
                </div>
            </header>

            <main className="mx-auto max-w-4xl space-y-10 px-4 py-8 sm:px-6 sm:py-10">
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <h1 className="text-3xl font-bold text-slate-900">{loadUser()?.fullName ? `${loadUser().fullName}'s interviews` : 'Your interviews'}</h1>
                    <Link to="/setup" className="btn-primary"><Icon name="plus" className="h-4 w-4" />New interview</Link>
                </div>

                {draft && (
                    <Notice
                        type="info"
                        action={(
                            <span className="flex gap-3">
                                <button type="button" onClick={() => { clearDraft(); setDraft(null); }} className="btn-secondary">Discard</button>
                                <Link to="/interview" className="btn-primary">Open it</Link>
                            </span>
                        )}
                    >
                        You have an unfinished interview on {draft.topic}.
                    </Notice>
                )}
                {state?.hadNoAnswers && <Notice type="info">Your last interview ended without an answer, so there was nothing to grade.</Notice>}
                {error && <Notice>{error}</Notice>}
                {!sessions && !error && <p role="status" className="text-slate-600">Loading your interviews…</p>}
                {sessions?.length === 0 && <EmptyState />}
                {sessions?.length > 0 && (
                    <>
                        <Progress sessions={sessions} />
                        <SessionList sessions={sessions} />
                    </>
                )}
            </main>
        </div>
    );
}

function EmptyState() {
    return (
        <div className="max-w-prose">
            <p className="text-lg text-slate-700">Your first interview takes as little as 5 minutes. You answer out loud or by typing, then get a grade and a note on every answer.</p>
            <div className="mt-5 flex flex-wrap gap-3">
                <Link to="/setup" className="btn-primary">Start your first interview</Link>
                <Link to="/sample" className="btn-secondary">See a sample report</Link>
            </div>
        </div>
    );
}

function Progress({ sessions }) {
    const navigate = useNavigate();
    // Interviews from the first version were scored in a different way, so they are left out here.
    const scored = sessions.filter((s) => s.topic && s.aiEvaluation).reverse();
    if (scored.length === 0) return null;

    const skills = Object.keys(SKILLS).map((name) => ({ name, value: average(scored.map((s) => s.aiEvaluation.criteria[name])) }));
    const weakest = skills.reduce((a, b) => (b.value < a.value ? b : a));

    return (
        <section aria-label="Your progress" className="grid gap-10 rounded-xl border border-slate-200 bg-white p-5 sm:p-6 md:grid-cols-2">
            <div>
                <h2 className="text-lg font-bold text-slate-900">Hireability Index over time</h2>
                <div className="mt-4">
                    {scored.length > 1 ? (
                        <TrendChart
                            points={scored.map((s) => ({ id: s._id, date: s.timestamp, title: s.topic, value: s.aiEvaluation.hireabilityIndex }))}
                            onOpen={(id) => navigate(`/report/${id}`)}
                        />
                    ) : (
                        <p className="text-slate-600">
                            Your first index is <strong className="text-slate-900">{scored[0].aiEvaluation.hireabilityIndex}</strong>. Do one more interview to see whether you are improving.
                        </p>
                    )}
                </div>
            </div>
            <div>
                <h2 className="text-lg font-bold text-slate-900">Average for each skill</h2>
                <ul className="mt-4 space-y-3">
                    {skills.map(({ name, value }) => <Meter key={name} label={SKILLS[name].label} value={value} />)}
                </ul>
                <p className="mt-4 text-slate-700">Work on <strong>{SKILLS[weakest.name].label.toLowerCase()}</strong> next. {SKILLS[weakest.name].about}</p>
            </div>
        </section>
    );
}

function SessionList({ sessions }) {
    return (
        <section>
            <h2 className="text-lg font-bold text-slate-900">All interviews</h2>
            <ul className="mt-3 divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
                {sessions.map((session) => <SessionRow key={session._id} session={session} />)}
            </ul>
        </section>
    );
}

function SessionRow({ session }) {
    const { _id: id, topic, questionPrompt, aiEvaluation, timestamp } = session;
    const isOldFormat = !topic;
    const band = aiEvaluation && getBand(aiEvaluation.hireabilityIndex);

    const content = (
        <>
            <span className="w-28 shrink-0">
                <span className="block text-2xl font-bold leading-none text-slate-900">{aiEvaluation?.hireabilityIndex ?? '–'}</span>
                <span className="mt-1.5 flex items-center gap-1.5 text-sm text-slate-600">
                    {band && <span className={`h-2 w-2 rounded-full ${band.dot}`} aria-hidden="true" />}
                    {band ? band.label : 'Not graded'}
                </span>
            </span>
            <span className="min-w-0 flex-1">
                <span className="block font-semibold text-slate-900">{questionPrompt}</span>
                <span className="mt-0.5 block text-sm text-slate-600">{formatDate(timestamp)}{isOldFormat && ', saved before full reports existed'}</span>
                {isOldFormat && <span className="mt-2 block text-sm text-slate-700">{aiEvaluation?.feedback}</span>}
            </span>
        </>
    );

    if (isOldFormat) return <li className="flex items-start gap-4 p-4 sm:px-5">{content}</li>;
    return (
        <li>
            <Link to={`/report/${id}`} className="flex items-center gap-4 p-4 hover:bg-slate-50 sm:px-5">
                {content}
                <Icon name="chevron" className="h-5 w-5 text-slate-500" />
            </Link>
        </li>
    );
}
