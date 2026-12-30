import { useCallback, useEffect, useRef, useState } from 'react';

const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;

const MESSAGES = {
    'not-allowed': 'The browser blocked your microphone. Allow it in the address bar, or type your answer.',
    'service-not-allowed': 'This browser does not allow voice input. Type your answer instead.',
    'audio-capture': 'No microphone was found. Connect one, or type your answer.',
    network: 'Voice input lost its connection. Try again, or type your answer.',
    aborted: 'Voice input was interrupted, maybe by another tab. Turn it on again, or type your answer.',
    'language-not-supported': 'This browser cannot understand the accent you chose. Pick another one before your next interview.',
};

/**
 * Turns speech into text with the browser's own speech recognition.
 * `onText` gets each finished phrase. `onSound` runs whenever words are heard, finished or not.
 */
export const useSpeechToText = ({ lang, onText, onSound }) => {
    const [isListening, setIsListening] = useState(false);
    const [partial, setPartial] = useState(''); // Words heard but not final yet.
    const [problem, setProblem] = useState('');
    const recognitionRef = useRef(null);
    const shouldListen = useRef(false);

    const start = () => {
        if (!Recognition || shouldListen.current) return;
        const recognition = new Recognition();
        recognition.lang = lang;
        recognition.continuous = true;
        recognition.interimResults = true;

        let previous = '';
        recognition.onresult = (event) => {
            let finished = '';
            let unfinished = '';
            for (let i = event.resultIndex; i < event.results.length; i += 1) {
                const phrase = event.results[i][0].transcript.trim();
                if (event.results[i].isFinal) {
                    // Chrome on Android can repeat everything said so far in each result. Keep only the new words.
                    const isRepeat = previous && phrase.toLowerCase().startsWith(previous.toLowerCase());
                    finished += ` ${isRepeat ? phrase.slice(previous.length).trim() : phrase}`;
                    previous = phrase;
                } else {
                    unfinished += ` ${phrase}`;
                }
            }
            setPartial(unfinished.trim());
            onSound();
            if (finished.trim()) onText(finished.trim());
        };
        recognition.onerror = ({ error }) => {
            // Silence and our own cancel() are normal. onend deals with both.
            if (error === 'no-speech' || !shouldListen.current) return;
            shouldListen.current = false;
            setProblem(MESSAGES[error] || 'Voice input stopped working. Type your answer instead.');
        };
        // The browser stops by itself after a silence, so start again until the user turns it off.
        recognition.onend = () => {
            setPartial('');
            if (shouldListen.current) recognition.start();
            else setIsListening(false);
        };

        recognitionRef.current = recognition;
        shouldListen.current = true;
        setProblem('');
        setIsListening(true);
        recognition.start();
    };

    /** Stops listening but still delivers the last words. */
    const stop = () => {
        shouldListen.current = false;
        recognitionRef.current?.stop();
    };

    /** Stops at once. Nothing more is delivered. */
    const cancel = useCallback(() => {
        shouldListen.current = false;
        if (recognitionRef.current) {
            recognitionRef.current.onresult = null;
            recognitionRef.current.abort();
        }
    }, []);

    useEffect(() => cancel, [cancel]);

    return { isSupported: Boolean(Recognition), isListening, partial, problem, start, stop, cancel };
};
