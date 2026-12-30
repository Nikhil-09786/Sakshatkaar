import { useCallback, useEffect, useRef } from 'react';

const synth = window.speechSynthesis;

/** Reads text aloud. `onDone` runs when the reading finishes, but not if it is interrupted. */
export const useTextToSpeech = (lang) => {
    const latest = useRef(0);

    const stop = useCallback(() => {
        latest.current += 1;
        synth?.cancel();
    }, []);

    const speak = useCallback((text, onDone) => {
        stop();
        if (!synth) {
            onDone?.();
            return;
        }
        const id = latest.current;
        const voices = synth.getVoices();
        const voice = voices.find((v) => v.lang.replace('_', '-') === lang) || voices.find((v) => v.lang.startsWith('en'));

        // Chrome can go silent in the middle of a long text, so each sentence is read separately.
        const sentences = text.match(/[^.!?]+[.!?]*/g) || [text];
        sentences.forEach((sentence, i) => {
            const utterance = new SpeechSynthesisUtterance(sentence.trim());
            utterance.lang = lang;
            if (voice) utterance.voice = voice;
            if (i === sentences.length - 1) {
                utterance.onend = () => { if (id === latest.current) onDone?.(); };
            }
            synth.speak(utterance);
        });
    }, [lang, stop]);

    useEffect(() => stop, [stop]);

    return { speak, stop };
};
