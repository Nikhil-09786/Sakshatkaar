const { rateLimit, ipKeyGenerator } = require('express-rate-limit');

const limiter = (options) => rateLimit({
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    ...options,
    message: { error: true, message: options.message },
});

// Counted per network and email together: a whole hostel can share one address.
const loginLimit = limiter({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    skipSuccessfulRequests: true,
    keyGenerator: (req) => `${ipKeyGenerator(req.ip)}|${req.body.email.toLowerCase()}`,
    message: 'Too many failed attempts. Wait 15 minutes and try again.',
});

const signUpLimit = limiter({
    windowMs: 60 * 60 * 1000,
    limit: 30,
    message: 'Too many new accounts from this network. Try again in an hour.',
});

// Protects the shared Groq quota. One interview uses at most 13 requests.
const aiLimit = limiter({
    windowMs: 15 * 60 * 1000,
    limit: 45,
    keyGenerator: (req) => req.user.id,
    message: 'You have used the interviewer a lot in the last 15 minutes. Take a short break and try again.',
});

module.exports = { loginLimit, signUpLimit, aiLimit };
