// Everything here is counted from the transcript and its timings. No AI is involved, so the
// same interview always gives the same numbers. A metric is null when there is not enough
// speech to measure it fairly.

const FILLERS = [
    'um', 'umm', 'uh', 'uhh', 'uhm', 'erm', 'hmm', 'i mean', 'basically', 'actually', 'literally',
    'so yeah', 'and all', 'and stuff', 'or something',
    '(?<!(?:do|did|if|as|how) )you know',
    '(?<!(?:what|which|this|that|some|any|a|the|each|every|one|same|different) )(?:kind|sort) of',
];
const HEDGES = [
    'i think', 'i guess', 'i suppose', 'i believe', 'i feel like', 'maybe', 'probably', 'perhaps',
    'not sure', 'might be', 'something like that',
];
const REASONING = [
    'because', 'therefore', 'so that', 'due to', 'as a result', 'which means', 'that means', 'the reason',
    'trade ?offs?', 'whereas', 'however', 'instead of', 'compared (?:to|with)', 'depends on',
];
const EXAMPLES = [
    'for example', 'for instance', 'such as', 'in (?:my|our) (?:project|internship|team)',
    '(?:i|we) (?:built|used|implemented|designed|tested|measured|deployed|worked on)',
];
const NUMBER_WORDS = new Set(['percent', 'hundred', 'thousand', 'million', 'billion', 'half', 'twice', 'double', 'triple']);
const SINGULAR = new Set(['i', "i'm", "i've", "i'd", "i'll", 'my', 'me', 'myself']);
const PLURAL = new Set(['we', "we're", "we've", "we'd", "we'll", 'our', 'us', 'ourselves']);

const getWords = (text) => text.toLowerCase().replace(/[’‘]/g, "'").match(/[\p{L}\p{M}\p{N}']+/gu) || [];

const countPhrases = (words, phrases) => {
    const pattern = new RegExp(`(?<= )(?:${phrases.join('|')})(?= )`, 'g');
    return (` ${words.join(' ')} `.match(pattern) || []).length;
};

const sum = (numbers) => numbers.reduce((total, n) => total + n, 0);
const mean = (numbers) => (numbers.length ? sum(numbers) / numbers.length : null);
const round = (n, places = 0) => (n === null ? null : Number(n.toFixed(places)));

const isDontKnow = (answer) => {
    const words = getWords(answer);
    const text = words.join(' ');
    if (/^(?:skip|pass|next|next question)(?: please)?$/.test(text)) return true;
    // "I don't remember the exact name, but it works like..." is still an answer.
    return words.length <= 15
        && !words.includes('but')
        && /\b(?:don't|dont|do not) (?:really |actually )?(?:know|remember)\b|\bno idea\b|\bnever (?:heard|studied|used)\b/.test(text);
};

// Share of different words inside a sliding 50-word window. Counting over the whole
// transcript instead would punish people for saying more.
const vocabularyVariety = (words, size = 50) => {
    if (words.length < size) return null;
    const shares = [];
    for (let i = 0; i + size <= words.length; i += 1) {
        shares.push(new Set(words.slice(i, i + size)).size / size);
    }
    return round(mean(shares) * 100);
};

const speakingPace = (answers) => {
    const spoken = answers.filter((a) => a.inputMode === 'voice' && a.speakingMs >= 5000);
    if (!spoken.length) return null;
    const minutes = sum(spoken.map((a) => a.speakingMs)) / 60000;
    return round(sum(spoken.map((a) => getWords(a.answer).length)) / minutes);
};

const ownershipShare = (words) => {
    const text = ` ${words.join(' ')} `.replace(/ i (?:think|guess|suppose|believe|mean|feel like)(?= )/g, ' ');
    const said = text.trim().split(' ');
    const singular = said.filter((w) => SINGULAR.has(w)).length;
    const plural = said.filter((w) => PLURAL.has(w)).length;
    return singular + plural < 3 ? null : round((singular / (singular + plural)) * 100);
};

/** `answers` is a list of { question, answer, inputMode, thinkingMs, speakingMs }. */
const computeSpeechMetrics = (answers) => {
    const perAnswer = answers.map((a) => getWords(a.answer));
    const lengths = perAnswer.map((words) => words.length);
    const all = perAnswer.flat();
    const questionWords = sum(answers.map((a) => getWords(a.question).length));
    const thinking = answers.map((a) => a.thinkingMs).filter(Number.isFinite).map((ms) => ms / 1000);
    const per100 = (count) => (all.length ? round((count / all.length) * 100, 1) : null);
    // Counted answer by answer, so a phrase never spans two answers.
    const count = (phrases) => sum(perAnswer.map((words) => countPhrases(words, phrases)));

    return {
        questionsAnswered: answers.length,
        dontKnowAnswers: answers.filter((a) => isDontKnow(a.answer)).length,
        totalWords: all.length,
        averageWords: round(mean(lengths)),
        longestAnswerWords: Math.max(...lengths),
        shortestAnswerWords: Math.min(...lengths),
        talkShare: round((all.length / (all.length + questionWords)) * 100),
        speakingPace: speakingPace(answers),
        averageThinkingSeconds: round(mean(thinking), 1),
        longestThinkingSeconds: thinking.length ? round(Math.max(...thinking), 1) : null,
        fillersPer100: per100(count(FILLERS)),
        hedgesPer100: per100(count(HEDGES)),
        repeatedWords: sum(perAnswer.map((words) => (
            words.filter((w, i) => w === words[i - 1] && !/^\d+$/.test(w) && w !== 'that' && w !== 'had').length
        ))),
        vocabularyVariety: vocabularyVariety(all),
        reasoningPer100: per100(count(REASONING)),
        examplePhrases: count(EXAMPLES),
        numbersUsed: all.filter((w) => /\d/.test(w) || NUMBER_WORDS.has(w)).length,
        ownershipShare: ownershipShare(all),
    };
};

/** `scores` holds one 0-100 score per answer, in the order they were given. */
const computeScoreMetrics = (scores) => {
    const average = mean(scores);
    const half = Math.floor(scores.length / 2);
    return {
        strongestAnswer: Math.max(...scores),
        weakestAnswer: Math.min(...scores),
        spread: scores.length < 3 ? null : round(Math.sqrt(mean(scores.map((s) => (s - average) ** 2)))),
        momentum: scores.length < 4 ? null : round(mean(scores.slice(-half)) - mean(scores.slice(0, half))),
    };
};

module.exports = { computeSpeechMetrics, computeScoreMetrics, getWords, isDontKnow, mean, round };
