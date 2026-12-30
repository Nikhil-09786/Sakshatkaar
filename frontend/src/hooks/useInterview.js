import { useEffect, useEffectEvent, useRef, useState } from 'react';
import axiosClient, { getErrorMessage } from '../api/axiosClient';
import { clearDraft, saveDraft } from '../lib/storage';

const secondsUntil = (time) => Math.max(0, Math.ceil((time - Date.now()) / 1000));
const countAnswers = (messages) => messages.filter((m) => m.role === 'candidate').length;

/**
 * Runs one interview: the clock, the conversation and saving.
 *
 * phase: 'ready' (not started), 'live', 'saving' or 'unsaved' (saving failed, can be tried again).
 * `takeAnswer` returns the current answer as a message, or null.
 * `onQuestion` gets each new question to read aloud. `onEnd` gets the id of the saved interview, or null if
 * nothing was answered.
 */
export const useInterview = ({ interview, takeAnswer, onQuestion, onEnd }) => {
    const { topic, difficulty, duration, maxQuestions } = interview;
    const [endsAt, setEndsAt] = useState(interview.endsAt ?? null);
    const [phase, setPhase] = useState(interview.endsAt ? 'live' : 'ready');
    const [messages, setMessages] = useState(interview.messages ?? []);
    const [secondsLeft, setSecondsLeft] = useState(() => (
        interview.endsAt ? secondsUntil(interview.endsAt) : duration * 60
    ));
    const [isThinking, setIsThinking] = useState(false);
    const [problem, setProblem] = useState('');
    const request = useRef(null);
    const isEnding = useRef(false);

    const start = () => {
        setEndsAt(Date.now() + duration * 60 * 1000);
        setMessages([{ role: 'interviewer', content: interview.question }]);
        setPhase('live');
        // The greeting is only spoken, so that the report shows just the question.
        onQuestion(`Hello. We have ${duration} minutes to talk about ${topic}. ${interview.question}`);
    };

    const save = async (history) => {
        setPhase('saving');
        setProblem('');
        try {
            const { data } = await axiosClient.post('/submit-session', { topic, difficulty, duration, conversationHistory: history });
            clearDraft();
            onEnd(data.data._id);
        } catch (error) {
            setProblem(getErrorMessage(error));
            setPhase('unsaved');
        }
    };

    /** Ends the interview. An answer that was not sent yet still counts. */
    const finish = (sent = messages) => {
        if (isEnding.current) return;
        isEnding.current = true;
        request.current?.abort();
        const last = takeAnswer();
        const history = last ? [...sent, last] : sent;
        setMessages(history);
        if (countAnswers(history) > 0) {
            save(history);
        } else {
            clearDraft();
            onEnd(null);
        }
    };

    const askNext = async (history) => {
        const controller = new AbortController();
        request.current = controller;
        setIsThinking(true);
        setProblem('');
        try {
            const { data } = await axiosClient.post('/interview-turn', {
                topic, difficulty, secondsLeft: secondsUntil(endsAt), conversationHistory: history,
            }, { signal: controller.signal });
            setMessages([...history, { role: 'interviewer', content: data.response }]);
            onQuestion(data.response);
        } catch (error) {
            if (!controller.signal.aborted) setProblem(getErrorMessage(error));
        }
        setIsThinking(false);
    };

    const sendAnswer = () => {
        const answer = takeAnswer();
        if (!answer) return;
        const history = [...messages, answer];
        setMessages(history);
        if (countAnswers(history) >= maxQuestions) finish(history);
        else askNext(history);
    };

    // The clock runs on real time, so a sleeping tab or a refresh does not give extra minutes.
    const onTick = useEffectEvent(() => {
        const left = secondsUntil(endsAt);
        setSecondsLeft(left);
        if (left === 0) finish();
    });
    useEffect(() => {
        if (phase !== 'live') return undefined;
        const timer = setInterval(onTick, 500);
        return () => clearInterval(timer);
    }, [phase]);

    // Kept until the interview is saved, so a refresh can pick it up again.
    useEffect(() => {
        if (phase !== 'ready') saveDraft({ ...interview, endsAt, messages });
    }, [phase, interview, endsAt, messages]);

    useEffect(() => () => request.current?.abort(), []);

    return {
        phase,
        messages,
        secondsLeft,
        isThinking,
        problem,
        questionNumber: Math.min(countAnswers(messages) + 1, maxQuestions),
        hasAnswers: countAnswers(messages) > 0,
        // True after a failed request or a refresh, when an answer was sent but no question came back.
        needsQuestion: phase === 'live' && !isThinking && messages.at(-1)?.role === 'candidate',
        start,
        sendAnswer,
        finish: () => finish(),
        retryQuestion: () => askNext(messages),
        retrySave: () => save(messages),
    };
};
