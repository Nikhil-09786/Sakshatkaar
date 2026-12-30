const bcrypt = require('bcryptjs');
const cors = require('cors');
const express = require('express');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const User = require('./models/User');
const Session = require('./models/Session');
const { authenticateToken } = require('./middlewares/authMiddleware');
const { aiLimit, loginLimit, signUpLimit } = require('./middlewares/limits');
const { validate } = require('./middlewares/validate');
const { askNextQuestion, generateOpeningQuestion } = require('./utils/interviewer');
const { MODELS } = require('./utils/llm');
const { scoreInterview } = require('./utils/scoring');

const app = express();

app.set('trust proxy', 1); // Render puts a proxy in front of the app, so read the visitor's address from its header.
app.use(cors({ origin: process.env.CLIENT_ORIGIN || '*' }));
app.use(express.json({ limit: '300kb' }));

const signInReply = (user) => ({
    error: false,
    user: { fullName: user.fullName, email: user.email },
    accessToken: jwt.sign({ id: user._id }, process.env.ACCESS_TOKEN_SECRET, { expiresIn: '2d' }),
});

app.get('/health', (_req, res) => res.json({
    ok: true,
    database: mongoose.connection.readyState === 1 ? 'connected' : 'not connected',
    model: MODELS[0],
}));

app.post('/create-account', validate('signUp'), signUpLimit, async (req, res) => {
    const { fullName, email, password } = req.body;
    // The collation makes this match any mix of capital and small letters.
    if (await User.exists({ email }).collation({ locale: 'en', strength: 2 })) {
        return res.status(400).json({ error: true, message: 'An account with this email already exists.' });
    }
    const user = await User.create({ fullName, email, password: await bcrypt.hash(password, 10) });
    return res.status(201).json(signInReply(user));
});

app.post('/login', validate('login'), loginLimit, async (req, res) => {
    const { email, password } = req.body;
    // Accounts made before emails were stored in small letters are found by the first lookup.
    const user = await User.findOne({ email }) || await User.findOne({ email: email.toLowerCase() });
    if (!user || !(await bcrypt.compare(password, user.password))) {
        return res.status(400).json({ error: true, message: 'Wrong email or password.' });
    }
    return res.json(signInReply(user));
});

app.get('/get-user', authenticateToken, async (req, res) => {
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ error: true, message: 'User not found.' });
    return res.json({ error: false, user: { fullName: user.fullName, email: user.email } });
});

app.post('/generate-question', authenticateToken, validate('openingQuestion'), aiLimit, async (req, res) => {
    const { topic, difficulty } = req.body;
    res.json({ error: false, question: await generateOpeningQuestion(topic, difficulty) });
});

app.post('/interview-turn', authenticateToken, validate('turn'), aiLimit, async (req, res) => {
    res.json({ error: false, response: await askNextQuestion(req.body) });
});

/** Scores a saved session. If the AI fails, the session stays saved and can be scored later. */
const scoreAndSave = async (session) => {
    try {
        session.aiEvaluation = await scoreInterview(session);
        await session.save();
    } catch (error) {
        console.error(`Scoring session ${session._id} failed:`, error.message);
    }
    return session;
};

app.post('/submit-session', authenticateToken, validate('submit'), aiLimit, async (req, res) => {
    const { topic, difficulty, duration, conversationHistory } = req.body;
    // Saved before scoring, so an AI failure can never lose the interview.
    const session = await Session.create({
        candidateId: req.user.id,
        questionPrompt: `${topic} (${difficulty}, ${duration} min)`,
        topic,
        difficulty,
        durationMinutes: duration,
        transcript: conversationHistory,
    });
    res.status(201).json({ error: false, data: await scoreAndSave(session) });
});

app.get('/sessions', authenticateToken, async (req, res) => {
    const sessions = await Session.find({ candidateId: req.user.id })
        .select('-transcript -aiEvaluation.answers')
        .sort({ timestamp: -1 });
    res.json({ error: false, data: sessions });
});

/** Loads a session into req.session, but only for the person it belongs to. */
const loadOwnSession = async (req, res, next) => {
    const { id } = req.params;
    const session = mongoose.isValidObjectId(id)
        && await Session.findOne({ _id: id, candidateId: req.user.id });
    if (!session) return res.status(404).json({ error: true, message: 'This interview was not found in your account.' });
    req.session = session;
    return next();
};

app.get('/sessions/:id', authenticateToken, loadOwnSession, (req, res) => {
    res.json({ error: false, data: req.session });
});

app.post('/sessions/:id/score', authenticateToken, loadOwnSession, aiLimit, async (req, res) => {
    if (!req.session.transcript?.length) {
        return res.status(400).json({ error: true, message: 'This interview has no saved transcript, so it cannot be scored.' });
    }
    return res.json({ error: false, data: req.session.aiEvaluation ? req.session : await scoreAndSave(req.session) });
});

app.delete('/sessions/:id', authenticateToken, loadOwnSession, async (req, res) => {
    await req.session.deleteOne();
    res.json({ error: false });
});

// Express 5 sends every error thrown in the routes above to this handler.
app.use((error, req, res, _next) => {
    if (error.type === 'entity.parse.failed' || error.type === 'entity.too.large') {
        return res.status(error.status).json({ error: true, message: 'The request could not be read.' });
    }
    if (error.code === 11000) {
        return res.status(400).json({ error: true, message: 'An account with this email already exists.' });
    }
    const isAiRequest = ['/generate-question', '/interview-turn'].includes(req.path);
    console.error(`${req.method} ${req.path} failed:`, isAiRequest ? error.message : error);
    if (isAiRequest) {
        const message = error.status === 429
            ? 'The AI interviewer has reached its free usage limit. Wait a minute and try again. If that fails, try again tomorrow.'
            : 'The AI interviewer is not responding. Try again in a minute.';
        return res.status(502).json({ error: true, message });
    }
    return res.status(500).json({ error: true, message: 'Something went wrong on our side. Try again.' });
});

module.exports = app;
