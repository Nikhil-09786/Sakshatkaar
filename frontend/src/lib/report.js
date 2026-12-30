// How the numbers in a report are named and explained. They are worked out in the backend, in
// utils/scoring.js and utils/metrics.js.

export const SKILLS = {
    accuracy: { label: 'Accuracy', weight: 35, about: 'Is what you said correct?' },
    depth: { label: 'Depth', weight: 20, about: 'Do you explain why, and what can go wrong?' },
    relevance: { label: 'Relevance', weight: 15, about: 'Do you answer the question that was asked?' },
    clarity: { label: 'Clarity', weight: 15, about: 'Is your answer easy to follow?' },
    evidence: { label: 'Evidence', weight: 15, about: 'Do you give an example, a number or your own experience?' },
};

/** Bands follow the 0-4 grades: 75 is an average of 3, "right with small gaps". */
export const getBand = (score) => {
    if (score >= 75) return { label: 'Strong', dot: 'bg-emerald-600' };
    if (score >= 50) return { label: 'Getting there', dot: 'bg-amber-500' };
    return { label: 'Needs work', dot: 'bg-red-600' };
};

const signed = (n) => (n > 0 ? `+${n}` : String(n).replace('-', '−'));

export const METRIC_GROUPS = {
    'Your scores': {
        strongestAnswer: { label: 'Best answer', unit: 'out of 100' },
        weakestAnswer: { label: 'Weakest answer', unit: 'out of 100' },
        spread: { label: 'Spread between answers', unit: 'points', about: 'How much your scores jump around. Lower is steadier.' },
        momentum: { label: 'Second half against first half', unit: 'points', format: signed, about: 'Below zero means your later answers scored lower.' },
        quotesVerified: { label: 'AI quotes that were real', unit: '%', about: 'The AI must quote you to justify a grade. Every quote is checked against your answer, and made-up ones are removed.' },
    },
    'How much you said': {
        questionsAnswered: { label: 'Questions answered' },
        dontKnowAnswers: { label: '"I don\'t know" answers' },
        averageWords: { label: 'Average answer', unit: 'words' },
        longestAnswerWords: { label: 'Longest answer', unit: 'words' },
        shortestAnswerWords: { label: 'Shortest answer', unit: 'words' },
        totalWords: { label: 'All answers together', unit: 'words' },
        talkShare: { label: 'Your share of the talking', unit: '%' },
    },
    'How you spoke': {
        speakingPace: { label: 'Speaking pace', unit: 'words a minute', about: 'Around 110 to 160 is comfortable to follow. Counted for spoken answers only.' },
        averageThinkingSeconds: { label: 'Average pause before answering', unit: 'seconds' },
        longestThinkingSeconds: { label: 'Longest pause before answering', unit: 'seconds' },
        fillersPer100: { label: 'Filler words', unit: 'per 100 words', about: 'Words like "basically" and "you know". Browsers often leave out "um" and "uh", so the real number can be higher.' },
        hedgesPer100: { label: 'Unsure phrases', unit: 'per 100 words', about: 'Phrases like "I think", "maybe" and "not sure".' },
        repeatedWords: { label: 'Repeated words', about: 'The same word twice in a row.' },
    },
    'What you said': {
        reasoningPer100: { label: 'Words that explain why', unit: 'per 100 words', about: 'Such as "because", "which means" and "depends on".' },
        examplePhrases: { label: 'Signs of an example', about: 'Phrases like "for example", "in my project" and "I built".' },
        numbersUsed: { label: 'Numbers used' },
        vocabularyVariety: { label: 'Different words', unit: '%', about: 'Share of different words in every 50 you say.' },
        ownershipShare: { label: '"I" rather than "we"', unit: '%', about: 'Interviewers want to know what you did yourself.' },
    },
};

export const formatMetric = ({ unit = '', format = String }, value) => {
    if (value === null || value === undefined) return 'Not enough speech';
    return unit === '%' ? `${format(value)}%` : `${format(value)} ${unit}`.trim();
};

/** Turns numbers that stand out into advice, most useful first. */
export const getObservations = (m) => [
    m.dontKnowAnswers >= 2 && `You said you didn't know ${m.dontKnowAnswers} times. Say what you do know about the topic first, then name the part you're unsure of.`,
    m.examplePhrases === 0 && 'You gave no examples. Add one from your own project to at least every second answer.',
    m.averageWords < 30 && `Your answers were short, ${m.averageWords} words on average. Three or four full sentences give the interviewer something to grade.`,
    m.momentum !== null && m.momentum <= -15 && `Your later answers scored ${Math.abs(m.momentum)} points lower than your first ones. Either you got tired, or the questions left the area you know.`,
    m.speakingPace > 170 && `You spoke at ${m.speakingPace} words a minute. Slow down a little so that the key point lands.`,
    m.speakingPace !== null && m.speakingPace < 90 && `You spoke at ${m.speakingPace} words a minute. Planning the first sentence before you start helps you keep a steady pace.`,
    m.fillersPer100 >= 4 && `About ${Math.round(m.fillersPer100)} in every 100 words were fillers. A short silence sounds more confident.`,
    m.hedgesPer100 >= 3 && 'You used many unsure phrases, such as "I think" and "maybe". Drop them when you know the answer.',
    m.ownershipShare !== null && m.ownershipShare < 40 && 'You said "we" more than "I". Say clearly which part you did yourself.',
].filter(Boolean).slice(0, 3);

/** Splits an answer into parts so that the quoted words can be highlighted. */
export const splitByQuote = (answer, quote) => {
    const patterns = (quote || '').split(/\.{3}|…/)
        .map((part) => part.match(/[\p{L}\p{M}\p{N}'’‘]+/gu)?.map((w) => w.replace(/['’‘]/g, '[\'’‘]')).join('[^\\p{L}\\p{M}\\p{N}]+'))
        .filter(Boolean);
    if (!patterns.length) return [{ text: answer }];
    return answer.split(new RegExp(`(${patterns.join('|')})`, 'iu'))
        .map((text, i) => ({ text, isQuoted: i % 2 === 1 }))
        .filter((part) => part.text);
};

export const formatDate = (date) => new Date(date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
