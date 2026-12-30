import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axiosClient, { getErrorMessage } from '../api/axiosClient';
import Notice from '../components/Notice';
import { DURATIONS, LEVELS, TOPICS } from '../lib/options';
import { clearDraft } from '../lib/storage';

const OTHER = 'other';

export default function InterviewSetup() {
    const [choice, setChoice] = useState('MERN Stack');
    const [customTopic, setCustomTopic] = useState('');
    const [difficulty, setDifficulty] = useState('Intermediate');
    const [duration, setDuration] = useState(10);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');
    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();
        setIsLoading(true);
        setError('');
        const topic = choice === OTHER ? customTopic.trim() : choice;
        try {
            const { data } = await axiosClient.post('/generate-question', { topic, difficulty });
            clearDraft();
            navigate('/interview', {
                state: {
                    interview: {
                        id: Date.now(), topic, difficulty, duration, question: data.question, maxQuestions: DURATIONS[duration].maxQuestions,
                    },
                },
            });
        } catch (err) {
            setError(getErrorMessage(err));
            setIsLoading(false);
        }
    };

    return (
        <main className="min-h-dvh bg-slate-50 px-4 py-10 text-slate-800 sm:py-16">
            <form onSubmit={handleSubmit} className="mx-auto max-w-lg space-y-7">
                <div>
                    <Link to="/dashboard" className="text-sm font-semibold text-blue-700 hover:underline">Back to your interviews</Link>
                    <h1 className="mt-3 text-3xl font-bold text-slate-900">Set up your interview</h1>
                </div>

                <label className="block">
                    <span className="mb-2 block font-semibold">Topic</span>
                    <select value={choice} onChange={(e) => setChoice(e.target.value)} className="field">
                        {Object.entries(TOPICS).map(([group, topics]) => (
                            <optgroup key={group} label={group}>
                                {topics.map((topic) => <option key={topic}>{topic}</option>)}
                            </optgroup>
                        ))}
                        <option value={OTHER}>Something else…</option>
                    </select>
                </label>
                {choice === OTHER && (
                    <label className="block">
                        <span className="mb-2 block font-semibold">Your topic</span>
                        <input value={customTopic} onChange={(e) => setCustomTopic(e.target.value)} required minLength={2} maxLength={80} placeholder="For example, Signal integrity" className="field" />
                    </label>
                )}

                <fieldset>
                    <legend className="mb-2 font-semibold">Level</legend>
                    <div className="grid grid-cols-3 gap-3">
                        {Object.entries(LEVELS).map(([value, label]) => (
                            <label key={value} className="cursor-pointer rounded-lg border border-slate-300 bg-white py-3 text-center has-[:checked]:border-blue-600 has-[:checked]:bg-blue-50 has-[:checked]:font-semibold has-[:checked]:text-blue-800 has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-blue-500">
                                <input type="radio" name="level" value={value} checked={difficulty === value} onChange={() => setDifficulty(value)} className="sr-only" />
                                {label}
                            </label>
                        ))}
                    </div>
                </fieldset>

                <label className="block">
                    <span className="mb-2 block font-semibold">Length</span>
                    <select value={duration} onChange={(e) => setDuration(Number(e.target.value))} className="field">
                        {Object.entries(DURATIONS).map(([minutes, { label }]) => <option key={minutes} value={minutes}>{label}</option>)}
                    </select>
                </label>

                {error && <Notice>{error}</Notice>}
                <button type="submit" disabled={isLoading} className="btn-primary w-full py-3.5 text-base">
                    {isLoading ? 'Preparing your first question…' : 'Continue'}
                </button>
            </form>
        </main>
    );
}
