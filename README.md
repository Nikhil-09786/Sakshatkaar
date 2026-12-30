# Sakshatkaar

Practise interviews out loud with an AI interviewer, then see which answers lost you marks and why. *Sakshatkaar* (साक्षात्कार) is Hindi for *interview*.

**[Open the app](https://sakshatkaar.netlify.app)** or **[see a sample report](https://sakshatkaar.netlify.app/sample)** without an account.

![The top of a report: a Hireability Index of 64, five skills and what to study next](docs/report.png)

## What it does

- Asks one question at a time, out loud, and follows up on what you say.
- Takes spoken or typed answers. You can correct the text before you send it.
- Covers 15 topics, from the MERN stack to VLSI and HR rounds, or any topic you type in.
- Grades every answer, highlights the words that decided the grade, and shows a stronger answer.
- Tracks your index and your five skills from one interview to the next.

| During the interview | One graded answer |
| --- | --- |
| ![The interview screen with a question, an answer and a timer](docs/interview.png) | ![An answer with a score of 36, the deciding words highlighted, and a stronger answer](docs/answer.png) |

## How the grading works

Asking a language model "how good was this interview, out of 100?" gives a number that nobody can explain. So the work is split:

1. **The model grades one answer at a time**, from 0 to 4 on five skills, against written rules for each grade. It must quote the words that decided the grade.
2. **The app checks every quote** against the transcript. A quote the candidate never said is removed and counted.
3. **The app works out the Hireability Index** from those grades with fixed weights: accuracy 35%, depth 20%, relevance 15%, clarity 15%, evidence 15%. The model never sees or picks this number.
4. **23 more numbers**, such as speaking pace and filler words, are counted from the transcript, its timings and the grades. They are there to learn from and don't change the index.

<details>
<summary>All 29 metrics</summary>

| Group | Metrics |
| --- | --- |
| Index | Hireability Index |
| Skills | Accuracy, depth, relevance, clarity, evidence |
| Scores | Best answer, weakest answer, spread between answers, second half against first half, share of AI quotes that were real |
| Amount | Questions answered, "I don't know" answers, average, longest and shortest answer, total words, share of the talking |
| Speaking | Pace, average and longest pause before answering, filler words, unsure phrases, repeated words |
| Content | Words that explain why, signs of an example, numbers used, variety of words, "I" rather than "we" |

</details>

## How it is built

```mermaid
flowchart LR
    B["Browser: React<br/>speech to text, text to speech"] -->|"login token"| A["API: Node.js, Express"]
    A --> M[("MongoDB<br/>accounts, transcripts, reports")]
    A -->|"questions and grades"| G["Groq: GPT-OSS 120B"]
    A -.->|"if that fails"| H["Groq: GPT-OSS 20B"]
```

| Folder | What is in it |
| --- | --- |
| `backend/utils/llm.js` | Sends requests to Groq and switches to the backup model |
| `backend/utils/interviewer.js` | The instructions for asking questions |
| `backend/utils/scoring.js` | The grading rules, the quote check and the index |
| `backend/utils/metrics.js` | Everything counted without AI |
| `frontend/src/hooks/` | The microphone, the voice, the clock and the conversation |
| `frontend/src/pages/` | One file for each screen |

**When something goes wrong**

- The transcript is saved before grading starts. If the AI is down, the interview is kept and can be graded later.
- An incomplete reply from the model is rejected, and the backup model is asked instead.
- An interview survives a page refresh, and an answer you are still giving when time runs out is graded too.

## Run it on your computer

You need Node.js 22, a MongoDB database (local or a free Atlas one) and a free [Groq API key](https://console.groq.com/keys).

```bash
# 1. API
cd backend
npm install
cp .env.example .env     # then fill in the three values
npm run check-ai         # makes three requests to test your Groq key
npm run dev

# 2. Website, in a second terminal
cd frontend
npm install
npm run dev
```

Open http://localhost:5173.

### Tests

```bash
cd backend
npm test
```

The API tests need a database. Set `TEST_MONGODB_URI` to a database with "test" in its name, for example `mongodb://127.0.0.1:27017/sakshatkaar_test`. It is emptied on every run. GitHub runs all tests on every push.

### Put it online

- **Website (Netlify):** base directory `frontend`, build command `npm run build`, publish directory `frontend/dist`. If your API has a different address, set `VITE_API_URL`.
- **API (Render):** root directory `backend`, build command `npm install`, start command `npm start`, and the values from `.env.example`.

## Limits

- Groq's free plan allows 100 requests a day for each model (December 2026). A 10-question interview uses 11, so the main model covers about 9 a day across all users.
- The grades have not been compared with human interviewers yet. Use them for practice, not to judge a real candidate.
- Voice input uses the browser's own speech recognition, so it needs Chrome, Edge or Safari and can mishear technical words.
