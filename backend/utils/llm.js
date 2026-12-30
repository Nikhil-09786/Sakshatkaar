const Groq = require('groq-sdk');

// Tried in order. Groq lists its limits per model, so the backup keeps interviews
// going when the first model is rate-limited, down or retired.
const MODELS = [...new Set([
    process.env.GROQ_MODEL_NAME || 'openai/gpt-oss-120b',
    process.env.GROQ_BACKUP_MODEL_NAME || 'openai/gpt-oss-20b',
])];

let groq;
const getClient = () => {
    if (!process.env.GROQ_API_KEY) {
        throw new Error('GROQ_API_KEY is missing from environment variables.');
    }
    // No automatic retries: the library waits as long as Groq asks, which can be hours
    // once the daily limit is used up. Moving to the backup model is faster.
    if (!groq) groq = new Groq({ apiKey: process.env.GROQ_API_KEY, maxRetries: 0, timeout: 30000 });
    return groq;
};

// The first model must follow the schema exactly. The backup uses plain JSON mode, so a
// schema the API rejects cannot fail both attempts.
const responseFormat = (schema, isFirstAttempt) => {
    if (!schema) return {};
    if (!isFirstAttempt) return { response_format: { type: 'json_object' } };
    return { response_format: { type: 'json_schema', json_schema: { name: 'reply', strict: true, schema } } };
};

const sleep = (seconds) => new Promise((resolve) => { setTimeout(resolve, seconds * 1000); });

/**
 * Sends one request and returns { model, value }.
 * `parse` turns the reply text into a value. If it throws, the reply counts as a failure
 * and the backup model is tried.
 * `patience` is how many seconds to wait for a rate-limited model before giving up on it.
 */
const askModel = async ({ messages, temperature, seed, maxTokens, schema, parse = (text) => text, patience = 0 }) => {
    const client = getClient();
    const attempts = MODELS.map((model, i) => ({ model, isFirst: i === 0, wait: 0 }));
    let hasWaited = false;
    let lastError;

    while (attempts.length) {
        const { model, isFirst, wait } = attempts.shift();
        if (wait) await sleep(wait);
        try {
            const completion = await client.chat.completions.create({
                model,
                messages,
                temperature,
                seed,
                max_completion_tokens: maxTokens,
                ...(model.startsWith('openai/gpt-oss') && { reasoning_effort: 'low', include_reasoning: false }),
                ...responseFormat(schema, isFirst),
            });
            const text = completion.choices[0]?.message?.content?.trim();
            if (!text) throw new Error('The model sent an empty reply.');
            return { model, value: parse(text) };
        } catch (error) {
            lastError = error;
            console.warn(`${model} failed: ${error.message}`);
            if (error.status === 401) break; // A wrong API key fails on every model.

            // The limit per minute clears within seconds. The limit per day does not.
            const retryAfter = Number(error.headers?.get?.('retry-after'));
            if (error.status === 429 && !hasWaited && retryAfter > 0 && retryAfter <= patience) {
                hasWaited = true;
                attempts.unshift({ model, isFirst, wait: retryAfter });
            }
        }
    }
    throw lastError;
};

module.exports = { MODELS, askModel };
