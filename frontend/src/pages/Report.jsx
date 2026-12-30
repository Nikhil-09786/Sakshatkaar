import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import axiosClient, { getErrorMessage } from '../api/axiosClient';
import ConfirmDialog from '../components/ConfirmDialog';
import Notice from '../components/Notice';
import ReportView from '../components/ReportView';
import { LEVELS } from '../lib/options';
import { formatDate } from '../lib/report';

export default function Report() {
    const { id } = useParams();
    const navigate = useNavigate();
    const [session, setSession] = useState(null);
    const [error, setError] = useState('');
    const [isGrading, setIsGrading] = useState(false);
    const [isDeleting, setIsDeleting] = useState(false);

    useEffect(() => {
        axiosClient.get(`/sessions/${id}`)
            .then(({ data }) => setSession(data.data))
            .catch((err) => setError(getErrorMessage(err)));
    }, [id]);

    const grade = async () => {
        setIsGrading(true);
        setError('');
        try {
            const { data } = await axiosClient.post(`/sessions/${id}/score`);
            setSession(data.data);
            if (!data.data.aiEvaluation) setError('The AI is still not available. Your interview is safe, so try again later.');
        } catch (err) {
            setError(getErrorMessage(err));
        }
        setIsGrading(false);
    };

    const remove = async () => {
        try {
            await axiosClient.delete(`/sessions/${id}`);
            navigate('/dashboard', { replace: true });
        } catch (err) {
            setIsDeleting(false);
            setError(getErrorMessage(err));
        }
    };

    return (
        <main className="min-h-dvh bg-white px-4 py-8 text-slate-800 sm:px-6 sm:py-10">
            <div className="mx-auto max-w-4xl space-y-10">
                <div>
                    <Link to="/dashboard" className="text-sm font-semibold text-blue-700 hover:underline">Back to your interviews</Link>
                    {session && (
                        <div className="mt-3 flex flex-wrap items-start justify-between gap-4">
                            <div>
                                <h1 className="text-3xl font-bold text-slate-900">{session.topic ?? session.questionPrompt}</h1>
                                <p className="mt-1 text-slate-600">
                                    {session.topic && `${LEVELS[session.difficulty]} level, ${session.durationMinutes} minutes, `}{formatDate(session.timestamp)}
                                </p>
                            </div>
                            <div className="flex gap-3">
                                <button type="button" onClick={() => setIsDeleting(true)} className="btn-secondary">Delete</button>
                                <Link to="/setup" className="btn-primary">New interview</Link>
                            </div>
                        </div>
                    )}
                </div>

                {error && <Notice>{error}</Notice>}
                {!session && !error && <p role="status" className="text-slate-600">Loading the report…</p>}
                {session?.aiEvaluation?.metrics && <ReportView evaluation={session.aiEvaluation} />}
                {session?.aiEvaluation && !session.aiEvaluation.metrics && (
                    <p>This interview was saved before full reports existed. Its index was {session.aiEvaluation.hireabilityIndex}. {session.aiEvaluation.feedback}</p>
                )}
                {session && !session.aiEvaluation && <NotGraded transcript={session.transcript} isGrading={isGrading} onGrade={grade} />}
            </div>

            {isDeleting && (
                <ConfirmDialog title="Delete this interview?" confirmLabel="Delete interview" keepLabel="Keep it" onConfirm={remove} onClose={() => setIsDeleting(false)}>
                    Your answers and this report will be removed for good.
                </ConfirmDialog>
            )}
        </main>
    );
}

function NotGraded({ transcript, isGrading, onGrade }) {
    return (
        <>
            <Notice type="info" action={<button type="button" onClick={onGrade} disabled={isGrading} className="btn-primary">{isGrading ? 'Grading…' : 'Grade it now'}</button>}>
                Your interview is saved, but the AI was not available to grade it.
            </Notice>
            <section>
                <h2 className="text-xl font-bold text-slate-900">What was said</h2>
                <dl className="mt-4 max-w-prose space-y-5">
                    {transcript.map((message, i) => (
                        <div key={i}>
                            <dt className="font-semibold text-slate-900">{message.role === 'interviewer' ? 'Interviewer' : 'You'}</dt>
                            <dd className="mt-0.5 whitespace-pre-line text-slate-700">{message.content}</dd>
                        </div>
                    ))}
                </dl>
            </section>
        </>
    );
}
