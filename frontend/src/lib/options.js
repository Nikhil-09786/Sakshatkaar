export const TOPICS = {
    Software: ['MERN Stack', 'Data Structures & Algorithms', 'System Design', 'Databases & SQL', 'Operating Systems', 'Computer Networks'],
    'AI and data': ['Python & Machine Learning', 'Deep Learning', 'LLMs & Generative AI'],
    Electronics: ['Digital Electronics', 'Embedded Systems', 'Signals & Systems', 'Communication Systems', 'VLSI Design'],
    General: ['HR & Behavioural'],
};

export const LEVELS = { 'Entry-Level': 'Entry', Intermediate: 'Intermediate', Senior: 'Senior' };

// The question limit keeps one interview inside the free AI quota.
export const DURATIONS = {
    5: { label: '5 minutes, up to 6 questions', maxQuestions: 6 },
    10: { label: '10 minutes, up to 10 questions', maxQuestions: 10 },
    15: { label: '15 minutes, up to 12 questions', maxQuestions: 12 },
};

export const ACCENTS = { 'en-IN': 'Indian English', 'en-US': 'American English', 'en-GB': 'British English' };
