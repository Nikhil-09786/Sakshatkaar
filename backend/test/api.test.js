// Runs the whole API against a real MongoDB and a stand-in for Groq.
// Set TEST_MONGODB_URI to run it, for example mongodb://127.0.0.1:27017/sakshatkaar_test.
// The database is emptied first, so never point it at real data.
const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');

const DB = process.env.TEST_MONGODB_URI;
if (DB && !/test/i.test(new URL(DB).pathname)) throw new Error('TEST_MONGODB_URI must name a database with "test" in it.');

// ---- Stand-in for Groq: `groq.reply` decides what each request gets back. ----
const groq = { calls: [], reply: null };
const groqServer = http.createServer((req, res) => {
    let raw = '';
    req.on('data', (chunk) => { raw += chunk; });
    req.on('end', () => {
        const body = JSON.parse(raw);
        groq.calls.push(body);
        const { status = 200, content = 'Next question?', headers = {} } = groq.reply?.(body) ?? {};
        res.writeHead(status, { 'content-type': 'application/json', ...headers });
        res.end(JSON.stringify(status === 200
            ? { choices: [{ message: { role: 'assistant', content } }] }
            : { error: { message: 'stand-in failure' } }));
    });
});

const gradeAll = (body) => ({
    content: JSON.stringify({
        answers: [...body.messages[1].content.matchAll(/<answer number="(\d+)">\n(.*)/g)].map(([, n, said]) => ({
            answerNumber: Number(n), quote: said.split(' ').slice(0, 3).join(' '), good: 'g', improve: 'i', betterAnswer: 'b',
            accuracy: 3, depth: 2, relevance: 4, clarity: 3, evidence: 1,
        })),
        summary: 'Solid basics.', strengths: ['Clear'], focusAreas: ['Depth'],
    }),
});
const isScoring = (body) => Boolean(body.response_format);

const history = [
    { role: 'interviewer', content: 'What is an index?' },
    { role: 'candidate', content: 'It is a sorted copy of a column.', inputMode: 'typed', thinkingMs: 1500 },
];
const interview = { topic: 'SQL', difficulty: 'Senior', duration: 5, conversationHistory: history };

test('API', { skip: !DB && 'set TEST_MONGODB_URI to run these' }, async (t) => {
    await new Promise((resolve) => { groqServer.listen(0, '127.0.0.1', resolve); });
    Object.assign(process.env, {
        ACCESS_TOKEN_SECRET: 'test-secret',
        GROQ_API_KEY: 'test-key',
        GROQ_BASE_URL: `http://127.0.0.1:${groqServer.address().port}`,
        GROQ_MODEL_NAME: 'openai/gpt-oss-120b',
        GROQ_BACKUP_MODEL_NAME: 'openai/gpt-oss-20b',
    });
    const mongoose = require('mongoose');
    const app = require('../app');
    const Session = require('../models/Session');
    const User = require('../models/User');
    await mongoose.connect(DB);
    await mongoose.connection.dropDatabase();
    const server = await new Promise((resolve) => { const s = app.listen(0, '127.0.0.1', () => resolve(s)); });

    const call = async (method, path, { body, token } = {}) => {
        const response = await fetch(`http://127.0.0.1:${server.address().port}${path}`, {
            method,
            headers: { 'content-type': 'application/json', ...(token && { authorization: `Bearer ${token}` }) },
            body: body && JSON.stringify(body),
        });
        return { status: response.status, ...(await response.json()) };
    };
    const signUp = async (email) => (await call('POST', '/create-account', { body: { fullName: 'Asha', email, password: 'long-enough' } })).accessToken;
    const token = await signUp('Asha@Example.com');
    t.beforeEach(() => { groq.calls = []; groq.reply = null; });

    await t.test('email capitals do not create a second account or block login', async () => {
        assert.equal((await call('POST', '/create-account', { body: { fullName: 'A', email: 'ASHA@example.com', password: 'long-enough' } })).status, 400);
        assert.equal((await call('POST', '/login', { body: { email: 'aSHA@example.com', password: 'long-enough' } })).status, 200);
    });

    await t.test('an account saved with capitals before this version can still log in', async () => {
        const { password } = await User.findOne({ email: 'asha@example.com' });
        await User.create({ fullName: 'Old', email: 'Old@Example.com', password });
        assert.equal((await call('POST', '/login', { body: { email: 'Old@Example.com', password: 'long-enough' } })).user.fullName, 'Old');
    });

    await t.test('login needs a real email, not a database operator', async () => {
        const attempt = await call('POST', '/login', { body: { email: { $gt: '' }, password: 'long-enough' } });
        assert.equal(attempt.status, 400);
        assert.equal(attempt.accessToken, undefined);
    });

    await t.test('repeated wrong passwords are blocked', async () => {
        const statuses = [];
        for (let i = 0; i < 11; i += 1) {
            statuses.push((await call('POST', '/login', { body: { email: 'guess@example.com', password: `wrong-${i}` } })).status);
        }
        assert.deepEqual([...new Set(statuses)], [400, 429]);
        assert.equal((await call('POST', '/login', { body: { email: 'asha@example.com', password: 'long-enough' } })).status, 200);
    });

    await t.test('the interview is private to its owner', async () => {
        groq.reply = gradeAll;
        const { data } = await call('POST', '/submit-session', { token, body: interview });
        const other = await signUp('other@example.com');
        for (const [method, path] of [['GET', ''], ['POST', '/score'], ['DELETE', '']]) {
            assert.equal((await call(method, `/sessions/${data._id}${path}`, { token: other })).status, 404, method);
        }
        assert.equal((await call('GET', '/sessions/not-an-id', { token })).status, 404);
        assert.equal((await call('GET', `/sessions/${data._id}`)).status, 401);
        assert.equal((await call('GET', `/sessions/${data._id}`, { token })).data.transcript.length, 2);
    });

    await t.test('a finished interview is saved with its report', async () => {
        groq.reply = gradeAll;
        const { status, data } = await call('POST', '/submit-session', { token, body: interview });
        assert.equal(status, 201);
        assert.equal(data.aiEvaluation.hireabilityIndex, 66); // .35*75 + .2*50 + .15*100 + .15*75 + .15*25
        assert.equal(data.aiEvaluation.metrics.averageThinkingSeconds, 1.5);
        assert.equal(data.aiEvaluation.answers[0].quote, 'It is a');
        assert.equal(data.aiEvaluation.gradedBy, 'openai/gpt-oss-120b');
        assert.equal(groq.calls.length, 1);
        assert.equal(groq.calls[0].response_format.json_schema.strict, true);
    });

    await t.test('if the first model fails, the backup model takes over', async () => {
        groq.reply = (body) => (body.model.endsWith('120b') ? { status: 429, headers: { 'retry-after': '3600' } } : gradeAll(body));
        const { data } = await call('POST', '/submit-session', { token, body: interview });
        assert.equal(data.aiEvaluation.gradedBy, 'openai/gpt-oss-20b');
        assert.deepEqual(groq.calls.map((c) => c.response_format.type), ['json_schema', 'json_object']);
    });

    await t.test('a short limit is waited out, so the same model grades every report', async () => {
        let isLimited = true;
        groq.reply = (body) => {
            if (!isLimited) return gradeAll(body);
            isLimited = false;
            return { status: 429, headers: { 'retry-after': '1' } };
        };
        const { data } = await call('POST', '/submit-session', { token, body: interview });
        assert.equal(data.aiEvaluation.gradedBy, 'openai/gpt-oss-120b');
        assert.equal(groq.calls.length, 2);
    });

    await t.test('if scoring fails completely, the interview is kept and can be scored later', async () => {
        groq.reply = () => ({ content: '{"hireabilityIndex": 71, "feedback": "Good."}' });
        const { status, data } = await call('POST', '/submit-session', { token, body: interview });
        assert.equal(status, 201);
        assert.equal(data.aiEvaluation, null);
        assert.equal((await Session.findById(data._id)).transcript[1].content, history[1].content);

        groq.reply = gradeAll;
        const scored = await call('POST', `/sessions/${data._id}/score`, { token });
        assert.equal(scored.data.aiEvaluation.hireabilityIndex, 66);
        groq.calls = [];
        await call('POST', `/sessions/${data._id}/score`, { token });
        assert.equal(groq.calls.length, 0, 'a scored interview is not graded again');
    });

    await t.test('an interview without answers is not scored', async () => {
        const { status, message } = await call('POST', '/submit-session', { token, body: { ...interview, conversationHistory: [history[0]] } });
        assert.equal(status, 400);
        assert.match(message, /at least one question/);
        assert.equal(groq.calls.length, 0);
    });

    await t.test('questions: at most two AI requests, and a clear message when both fail', async () => {
        groq.reply = () => ({ status: 503 });
        const down = await call('POST', '/generate-question', { token, body: { topic: 'SQL', difficulty: 'Senior' } });
        assert.equal(down.status, 502);
        assert.match(down.message, /not responding/);
        assert.equal(groq.calls.length, 2);

        groq.reply = () => ({ status: 429 });
        assert.match((await call('POST', '/interview-turn', { token, body: interview })).message, /usage limit/);

        groq.calls = [];
        groq.reply = () => ({ status: 401 });
        await call('POST', '/generate-question', { token, body: { topic: 'SQL', difficulty: 'Senior' } });
        assert.equal(groq.calls.length, 1, 'a wrong API key is not tried twice');
    });

    await t.test('the interviewer gets its rules, the time left and the conversation', async () => {
        const { response } = await call('POST', '/interview-turn', { token, body: { ...interview, secondsLeft: 40 } });
        assert.equal(response, 'Next question?');
        const { messages } = groq.calls[0];
        assert.deepEqual(messages.map((m) => m.role), ['system', 'assistant', 'user']);
        assert.match(messages[0].content, /Less than a minute is left/);
        assert.ok(!isScoring(groq.calls[0]));
    });

    await t.test('the list is light, and interviews from the first version still show', async () => {
        const { id } = JSON.parse(Buffer.from(token.split('.')[1], 'base64url'));
        await Session.collection.insertOne({
            candidateId: new mongoose.Types.ObjectId(id), questionPrompt: 'MERN Stack (Senior - 5 Min Session)',
            candidateResponse: 'Multi-turn dialogue transcript archived.', timestamp: new Date('2026-11-20'),
            aiEvaluation: { keywordDensity: 60, logicalStructure: 70, confidenceMarker: 65, hireabilityIndex: 68, feedback: 'Old feedback.' },
        });
        const { data } = await call('GET', '/sessions', { token });
        const old = data.at(-1);
        assert.equal(old.aiEvaluation.hireabilityIndex, 68);
        assert.equal(old.topic, undefined);
        assert.ok(data.every((s) => s.transcript === undefined && !s.aiEvaluation?.answers?.length));
        assert.equal((await call('POST', `/sessions/${old._id}/score`, { token })).status, 400);
    });

    await t.test('an interview can be deleted', async () => {
        const { data } = await call('GET', '/sessions', { token });
        assert.equal((await call('DELETE', `/sessions/${data[0]._id}`, { token })).status, 200);
        assert.equal((await call('GET', `/sessions/${data[0]._id}`, { token })).status, 404);
    });

    server.close();
    groqServer.close();
    await mongoose.disconnect();
});
