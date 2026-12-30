const mongoose = require('mongoose');

const { Schema } = mongoose;

const MessageSchema = new Schema({
    role: { type: String, enum: ['interviewer', 'candidate'], required: true },
    content: { type: String, required: true },
    // Only on the candidate's messages.
    inputMode: { type: String, enum: ['voice', 'typed'] },
    thinkingMs: Number,
    speakingMs: Number,
}, { _id: false });

const EvaluationSchema = new Schema({
    hireabilityIndex: { type: Number, required: true },
    feedback: { type: String, required: true },
    strengths: [String],
    focusAreas: [String],
    // The shapes of these three are set in utils/scoring.js and utils/metrics.js.
    criteria: Schema.Types.Mixed,
    metrics: Schema.Types.Mixed,
    answers: [Schema.Types.Mixed],
    gradedBy: String,
    shortened: Boolean,
}, { _id: false });

const SessionSchema = new Schema({
    candidateId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    questionPrompt: { type: String, required: true },
    // Sessions saved before reports existed have no topic and no transcript.
    topic: String,
    difficulty: String,
    durationMinutes: Number,
    transcript: { type: [MessageSchema], default: undefined },
    // Null until the interview has been scored.
    aiEvaluation: { type: EvaluationSchema, default: null },
    timestamp: { type: Date, default: Date.now },
});

module.exports = mongoose.model('Session', SessionSchema);
