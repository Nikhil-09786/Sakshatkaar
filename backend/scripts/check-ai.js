// Checks your Groq key and models with three real requests. Run it with: npm run check-ai
require('dotenv').config({ quiet: true });

const { askNextQuestion, generateOpeningQuestion } = require('../utils/interviewer');
const { MODELS } = require('../utils/llm');
const { scoreInterview } = require('../utils/scoring');

const interview = { topic: 'Operating Systems', difficulty: 'Intermediate' };
const transcript = [
    { role: 'interviewer', content: 'What is the difference between a process and a thread?' },
    { role: 'candidate', content: 'A process has its own memory, while threads inside one process share it. So switching threads is cheaper, but one bad thread can crash the whole process. In my project I used worker threads to resize images, because they needed the same buffer and copying it between processes was slow.' },
    { role: 'interviewer', content: 'When would you choose processes instead?' },
    { role: 'candidate', content: 'I don\'t know.' },
];

(async () => {
    console.log(`Models: ${MODELS.join(', then ')}\n`);
    console.log('Opening question:', await generateOpeningQuestion(interview.topic, interview.difficulty));
    console.log('\nFollow-up question:', await askNextQuestion({ ...interview, secondsLeft: 300, conversationHistory: transcript.slice(0, 2) }));

    const { hireabilityIndex, answers, metrics, gradedBy } = await scoreInterview({ ...interview, transcript });
    console.log(`\nGraded by ${gradedBy}. Index ${hireabilityIndex}. Real quotes: ${metrics.quotesVerified}%`);
    console.log(`Good answer: ${answers[0].score}. "I don't know": ${answers[1].score}.`);
    if (answers[0].score <= answers[1].score) throw new Error('The good answer should have scored higher.');
    console.log('\nEverything works.');
})().catch((error) => {
    console.error('\nCheck failed:', error.message);
    process.exit(1);
});
