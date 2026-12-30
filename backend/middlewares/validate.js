const { z } = require('zod');

const MAX_ANSWERS = 12;

const email = z.string('Enter your email address.').trim().toLowerCase().pipe(z.email('Enter a valid email address.'));
const topic = z.string('Choose a topic.').transform((value) => value.replace(/\s+/g, ' ').trim())
    .pipe(z.string().min(2, 'Choose a topic.').max(80, 'Keep the topic under 80 characters.'));
const difficulty = z.enum(['Entry-Level', 'Intermediate', 'Senior'], 'Choose a difficulty.');
const duration = z.number('Choose a duration.').int().min(5).max(15);
const milliseconds = z.number().min(0).max(60 * 60 * 1000).optional();

const conversationHistory = z.array(z.object({
    role: z.enum(['interviewer', 'candidate']),
    content: z.string().trim().min(1).max(8000, 'Keep each answer under 8,000 characters.'),
    inputMode: z.enum(['voice', 'typed']).optional(),
    thinkingMs: milliseconds,
    speakingMs: milliseconds,
}), 'The interview transcript is missing.').max(MAX_ANSWERS * 2 + 1, 'This interview is too long to process.');

const schemas = {
    signUp: z.object({
        fullName: z.string('Enter your name.').trim().min(1, 'Enter your name.').max(80, 'Keep your name under 80 characters.'),
        email,
        // bcrypt only reads the first 72 bytes of a password.
        password: z.string('Choose a password.').min(8, 'Use at least 8 characters for your password.')
            .refine((value) => Buffer.byteLength(value) <= 72, 'Use a shorter password (72 characters at most).'),
    }),
    // Old accounts may have shorter passwords or capital letters in the email, so login checks only the type.
    login: z.object({
        email: z.string('Enter your email address.').trim().min(1, 'Enter your email address.').max(254),
        password: z.string('Enter your password.').min(1, 'Enter your password.').max(200),
    }),
    openingQuestion: z.object({ topic, difficulty }),
    turn: z.object({ topic, difficulty, secondsLeft: z.number().min(0).max(900).default(300), conversationHistory }),
    submit: z.object({ topic, difficulty, duration, conversationHistory }).refine(
        (body) => body.conversationHistory.some((message) => message.role === 'candidate'),
        'Answer at least one question to get a report.',
    ),
};

/** Replaces req.body with checked values, or replies 400 with the first problem. */
const validate = (name) => (req, res, next) => {
    const result = schemas[name].safeParse(req.body);
    if (!result.success) {
        return res.status(400).json({ error: true, message: result.error.issues[0].message });
    }
    req.body = result.data;
    return next();
};

module.exports = { validate, MAX_ANSWERS };
