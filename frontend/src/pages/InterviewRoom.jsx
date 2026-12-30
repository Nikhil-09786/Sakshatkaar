import { useEffect, useRef, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import ConfirmDialog from '../components/ConfirmDialog';
import Icon from '../components/Icon';
import Notice from '../components/Notice';
import { MAX_CHARACTERS, useAnswer } from '../hooks/useAnswer';
import { useInterview } from '../hooks/useInterview';
import { useTextToSpeech } from '../hooks/useTextToSpeech';
import { ACCENTS, LEVELS } from '../lib/options';
import { loadDraft, loadSettings, saveSettings } from '../lib/storage';

const formatTime = (seconds) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

export default function InterviewRoom() {
    const { state } = useLocation();
    const [interview] = useState(() => {
        // After a refresh the browser still has the page state from the start, so the draft comes first.
        const draft = loadDraft();
        if (draft && (!state?.interview || draft.id === state.interview.id)) return draft;
        return state?.interview;
    });
    return interview ? <Room interview={interview} /> : <Navigate to="/setup" replace />;
}

function Room({ interview }) {
    const navigate = useNavigate();
    const [settings, setSettings] = useState(loadSettings);
    const [isConfirming, setIsConfirming] = useState(false);
    const endOfChat = useRef(null);
    const { speak, stop: stopSpeaking } = useTextToSpeech(settings.accent);
    const answer = useAnswer(settings.accent);

    const run = useInterview({
        interview,
        takeAnswer: () => {
            stopSpeaking();
            return answer.take();
        },
        onQuestion: (question) => {
            // Read from storage, because the sound can be switched off while the next question is on its way.
            if (loadSettings().readAloud) speak(question, answer.questionIsReady);
            else answer.questionIsReady();
        },
        onEnd: (id) => navigate(id ? `/report/${id}` : '/dashboard', { replace: true, state: { hadNoAnswers: !id } }),
    });

    const changeSettings = (changes) => {
        saveSettings(changes);
        setSettings(loadSettings());
        if (changes.readAloud === false) stopSpeaking();
    };
    const toggleMic = () => {
        if (answer.mic.isListening) {
            answer.mic.stop();
        } else {
            stopSpeaking(); // Otherwise the microphone hears the interviewer.
            answer.mic.start();
        }
    };

    useEffect(() => {
        endOfChat.current?.scrollIntoView({ block: 'end' });
    }, [run.messages, run.isThinking, run.phase]);

    if (run.phase === 'ready') {
        return <ReadyScreen interview={interview} settings={settings} onChange={changeSettings} onStart={run.start} />;
    }

    const isLive = run.phase === 'live';
    const canAnswer = isLive && !run.isThinking && !run.needsQuestion;
    // An answer that was typed or spoken but not sent yet is graded too.
    const hasAnswers = run.hasAnswers || Boolean(answer.text.trim() || answer.mic.partial);

    return (
        <div className="flex h-dvh flex-col bg-slate-900 text-slate-100">
            <header className="flex items-center gap-3 border-b border-slate-700 bg-slate-800 px-4 py-3 sm:px-6">
                <div className="min-w-0 flex-1">
                    <h1 className="truncate font-semibold text-white">{interview.topic}</h1>
                    <p className="text-sm text-slate-400">Question {run.questionNumber} of up to {interview.maxQuestions}</p>
                </div>
                <p role="timer" aria-label="Time left" className={`flex items-center gap-2 text-xl font-semibold tabular-nums ${run.secondsLeft <= 60 ? 'text-amber-300' : 'text-white'}`}>
                    <Icon name="clock" />
                    {formatTime(run.secondsLeft)}
                </p>
                <button type="button" onClick={() => changeSettings({ readAloud: !settings.readAloud })} aria-pressed={settings.readAloud} aria-label="Read questions aloud" title={settings.readAloud ? 'Turn sound off' : 'Turn sound on'} className="btn-dark px-2.5">
                    <Icon name={settings.readAloud ? 'soundOn' : 'soundOff'} />
                </button>
                <button type="button" onClick={() => setIsConfirming(true)} disabled={!isLive} className="btn-dark">Finish</button>
            </header>

            <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col overflow-hidden px-4 sm:px-6">
                <div role="log" aria-label="Interview" className="flex-1 space-y-4 overflow-y-auto py-6">
                    {run.messages.map((message, i) => <Message key={i} {...message} />)}
                    {run.isThinking && <p className="text-sm text-slate-400" role="status">The interviewer is thinking…</p>}
                    <div ref={endOfChat} />
                </div>

                <div className="space-y-3 pb-4 sm:pb-6">
                    {run.phase === 'saving' && (
                        <p role="status" className="flex items-center gap-3 rounded-lg bg-slate-800 px-4 py-5 text-slate-200">
                            <span className="h-5 w-5 animate-spin rounded-full border-2 border-slate-600 border-t-blue-400" />
                            Grading your answers. This can take up to a minute.
                        </p>
                    )}
                    {run.phase === 'unsaved' && (
                        <Notice type="darkError" action={<button type="button" onClick={run.retrySave} className="btn-dark">Save again</button>}>
                            Your interview is not saved yet, but it is safe in this tab. {run.problem}
                        </Notice>
                    )}
                    {run.needsQuestion && (
                        <Notice type="darkError" action={<button type="button" onClick={run.retryQuestion} className="btn-dark">Get the next question</button>}>
                            {run.problem || 'The page was reloaded before the next question arrived.'}
                        </Notice>
                    )}
                    {isLive && (
                        <AnswerBox answer={answer} isDisabled={!canAnswer} onToggleMic={toggleMic} onSend={run.sendAnswer} />
                    )}
                </div>
            </main>

            {isConfirming && isLive && (
                <ConfirmDialog
                    title={hasAnswers ? 'Finish now?' : 'Leave without a report?'}
                    confirmLabel={hasAnswers ? 'Finish and get my report' : 'Leave'}
                    keepLabel="Keep going"
                    onConfirm={run.finish}
                    onClose={() => setIsConfirming(false)}
                >
                    {hasAnswers
                        ? 'You will get a report on the answers you have given so far.'
                        : 'You have not answered a question yet, so there is nothing to grade.'}
                </ConfirmDialog>
            )}
        </div>
    );
}

function Message({ role, content }) {
    const isInterviewer = role === 'interviewer';
    return (
        <div className={isInterviewer ? 'pr-8 sm:pr-16' : 'flex justify-end pl-8 sm:pl-16'}>
            <div className={isInterviewer ? '' : 'rounded-xl rounded-br-sm bg-blue-600 px-4 py-3'}>
                <p className={`text-sm font-semibold ${isInterviewer ? 'text-blue-300' : 'text-blue-100'}`}>{isInterviewer ? 'Interviewer' : 'You'}</p>
                <p className={`mt-1 whitespace-pre-line break-words leading-relaxed ${isInterviewer ? 'text-lg text-white' : 'text-white'}`}>{content}</p>
            </div>
        </div>
    );
}

function AnswerBox({ answer, isDisabled, onToggleMic, onSend }) {
    const { mic, text } = answer;
    const isEmpty = !text.trim() && !mic.partial;
    return (
        <>
            {mic.problem && <Notice type="darkError">{mic.problem}</Notice>}
            <div className="rounded-xl border border-slate-700 bg-slate-800 p-3">
                <textarea
                    aria-label="Your answer"
                    value={text}
                    onChange={(e) => answer.type(e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && !isEmpty) onSend(); }}
                    placeholder={mic.isListening ? 'Listening. Speak your answer.' : 'Press Speak, or type your answer here.'}
                    rows={3}
                    maxLength={MAX_CHARACTERS}
                    disabled={isDisabled}
                    className="w-full resize-none rounded bg-transparent p-2 text-slate-100 placeholder:text-slate-400 disabled:opacity-50"
                />
                {mic.partial && <p className="px-2 pb-1 italic text-slate-400">{mic.partial}</p>}
                <div className="mt-2 flex flex-wrap items-center gap-3">
                    {mic.isSupported ? (
                        <button type="button" onClick={onToggleMic} disabled={isDisabled} aria-pressed={mic.isListening} className={`btn-dark ${mic.isListening ? '!bg-red-600 hover:!bg-red-500' : ''}`}>
                            <Icon name="mic" />
                            {mic.isListening ? 'Stop' : 'Speak'}
                        </button>
                    ) : (
                        <p className="text-sm text-slate-400">Voice input works in Chrome, Edge and Safari. You can type here.</p>
                    )}
                    <button type="button" onClick={onSend} disabled={isDisabled || isEmpty} title="Ctrl + Enter" className="btn-primary ml-auto">Send answer</button>
                </div>
            </div>
        </>
    );
}

function ReadyScreen({ interview, settings, onChange, onStart }) {
    return (
        <main className="flex min-h-dvh items-center justify-center bg-slate-900 p-4 text-slate-200">
            <div className="w-full max-w-lg">
                <h1 className="text-3xl font-bold text-white">{interview.topic}</h1>
                <p className="mt-2 text-lg text-slate-300">
                    {LEVELS[interview.difficulty]} level, {interview.duration} minutes, up to {interview.maxQuestions} questions
                </p>
                <ul className="mt-6 list-disc space-y-2 pl-5 text-slate-300 marker:text-slate-500">
                    <li>The interviewer asks one question at a time and follows up on what you say.</li>
                    <li>Speak or type. You can correct the text before you send it.</li>
                    <li>You can finish early. You get a report on every answer you gave.</li>
                    <li>Your answers are saved in your account. You can delete an interview at any time.</li>
                </ul>
                <div className="mt-8 grid gap-4 rounded-xl border border-slate-700 bg-slate-800 p-4 sm:grid-cols-2 sm:items-center">
                    <label className="flex items-center gap-3">
                        <input type="checkbox" checked={settings.readAloud} onChange={(e) => onChange({ readAloud: e.target.checked })} className="h-5 w-5 accent-blue-500" />
                        Read questions aloud
                    </label>
                    <label className="flex items-center gap-3">
                        <span className="shrink-0">Accent</span>
                        <select value={settings.accent} onChange={(e) => onChange({ accent: e.target.value })} className="w-full rounded-lg border border-slate-600 bg-slate-900 px-3 py-2 text-slate-100">
                            {Object.entries(ACCENTS).map(([code, name]) => <option key={code} value={code}>{name}</option>)}
                        </select>
                    </label>
                </div>
                <div className="mt-6 flex flex-wrap gap-3">
                    <button type="button" onClick={onStart} className="btn-primary flex-1 py-3.5 text-base">Start interview</button>
                    <Link to="/setup" className="btn-dark py-3.5 text-base">Change setup</Link>
                </div>
            </div>
        </main>
    );
}
