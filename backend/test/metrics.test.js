const test = require('node:test');
const assert = require('node:assert/strict');
const { computeScoreMetrics, computeSpeechMetrics, isDontKnow } = require('../utils/metrics');

const answer = (text, extra = {}) => ({ question: 'What is a process?', answer: text, ...extra });
const measure = (text, extra) => computeSpeechMetrics([answer(text, extra)]);

test('counts filler words, including two in a row', () => {
    assert.equal(measure('um um it is basically a program').fillersPer100, 42.9); // 3 of 7 words
});

test('does not count normal uses of "you know" and "kind of" as fillers', () => {
    assert.equal(measure('as you know this kind of index is a tree').fillersPer100, 0);
    assert.equal(measure('it is kind of a tree you know').fillersPer100, 25); // 2 of 8 words
});

test('counts repeated words but not correct ones', () => {
    assert.equal(measure('the the server had had a load that that proxy hid').repeatedWords, 1);
});

test('recognises "trade-off" however it is written', () => {
    assert.equal(measure('one trade-off and one tradeoff').reasoningPer100, 33.3); // 2 of 6 words
});

test('speaking pace uses only spoken answers with enough speech', () => {
    const words = Array(60).fill('word').join(' ');
    assert.equal(measure(words, { inputMode: 'voice', speakingMs: 30000 }).speakingPace, 120);
    assert.equal(measure(words, { inputMode: 'typed', speakingMs: 30000 }).speakingPace, null);
    assert.equal(measure(words, { inputMode: 'voice', speakingMs: 2000 }).speakingPace, null);
});

test('thinking time is empty when it was not recorded', () => {
    assert.equal(measure('a b c').averageThinkingSeconds, null);
    const timed = computeSpeechMetrics([answer('a', { thinkingMs: 2000 }), answer('b', { thinkingMs: 5000 }), answer('c')]);
    assert.equal(timed.averageThinkingSeconds, 3.5);
    assert.equal(timed.longestThinkingSeconds, 5);
});

test('vocabulary needs at least 50 words', () => {
    assert.equal(measure('too short to judge').vocabularyVariety, null);
    assert.equal(measure(Array(80).fill('same').join(' ')).vocabularyVariety, 2);
});

test('"I think" does not count as taking ownership', () => {
    assert.equal(measure('i think we built it and i tested our api').ownershipShare, 33); // I, we, our
    assert.equal(measure('it works').ownershipShare, null);
});

test('spots "I don\'t know" without punishing a real answer', () => {
    assert.ok(isDontKnow("Sorry, I don’t know that one."));
    assert.ok(isDontKnow('skip'));
    assert.ok(!isDontKnow("I don't remember the name, but it stores rows in a tree."));
});

test('score metrics need enough answers', () => {
    assert.deepEqual(computeScoreMetrics([50, 70]), { strongestAnswer: 70, weakestAnswer: 50, spread: null, momentum: null });
    assert.deepEqual(computeScoreMetrics([40, 40, 99, 80, 80]), { strongestAnswer: 99, weakestAnswer: 40, spread: 24, momentum: 40 });
});
