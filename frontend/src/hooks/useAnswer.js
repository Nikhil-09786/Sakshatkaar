import { useCallback, useRef, useState } from 'react';
import { useSpeechToText } from './useSpeechToText';

export const MAX_CHARACTERS = 8000; // The server accepts no more than this in one answer.
const LONGEST_PAUSE = 4000;
const newTiming = () => ({ readyAt: null, startedAt: null, lastHeardAt: null, speakingMs: 0, spoke: false });
const join = (a, b) => (a && b ? `${a} ${b}` : a || b);

/** The answer being given: its text, the microphone, and how long the thinking and speaking took. */
export const useAnswer = (lang) => {
    const [text, setText] = useState('');
    const timing = useRef(newTiming());

    const noteStart = () => { timing.current.startedAt ??= Date.now(); };

    const onSound = () => {
        const now = Date.now();
        const { lastHeardAt } = timing.current;
        noteStart();
        // Speaking time is the time between heard words. A long silence counts as a short pause.
        if (lastHeardAt) timing.current.speakingMs += Math.min(now - lastHeardAt, LONGEST_PAUSE);
        timing.current.lastHeardAt = now;
        timing.current.spoke = true;
    };

    const mic = useSpeechToText({ lang, onSound, onText: (heard) => setText((current) => join(current, heard)) });

    const type = (value) => {
        noteStart();
        setText(value);
    };

    /** Call when the question has been read out. The thinking time counts from here. */
    const questionIsReady = useCallback(() => { timing.current.readyAt = Date.now(); }, []);

    /** Returns the answer as a message and clears it, or null if there is nothing to send. */
    const take = () => {
        const content = join(text.trim(), mic.partial).slice(0, MAX_CHARACTERS);
        mic.cancel();
        if (!content) return null;
        const { readyAt, startedAt, speakingMs, spoke } = timing.current;
        timing.current = newTiming();
        setText('');
        return {
            role: 'candidate',
            content,
            inputMode: spoke ? 'voice' : 'typed',
            // Not measured when the candidate starts before the question has been read out.
            thinkingMs: readyAt && startedAt >= readyAt ? startedAt - readyAt : undefined,
            speakingMs: spoke ? speakingMs : undefined,
        };
    };

    return { text, type, take, mic, questionIsReady };
};
