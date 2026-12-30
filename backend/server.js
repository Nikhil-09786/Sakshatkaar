require('dotenv').config({ quiet: true });

const mongoose = require('mongoose');
const app = require('./app');
const { MODELS } = require('./utils/llm');

const PORT = process.env.PORT || 8000;

const missing = ['MONGODB_URI', 'ACCESS_TOKEN_SECRET', 'GROQ_API_KEY'].filter((name) => !process.env[name]);
if (missing.length) {
    console.error(`Missing environment variables: ${missing.join(', ')}. Copy .env.example to .env and fill them in.`);
    process.exit(1);
}

mongoose.connect(process.env.MONGODB_URI)
    .then(() => console.log('MongoDB connected.'))
    .catch((error) => console.error('MongoDB connection failed:', error.message));

app.listen(PORT, () => console.log(`Server running on port ${PORT}. AI models: ${MODELS.join(', then ')}.`));
