const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(__dirname, '..', '.env') });

const config = {
  port: parseInt(process.env.PORT, 10) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  frontendOrigin: process.env.FRONTEND_ORIGIN || 'http://localhost:5173',
  mongodbUri: process.env.MONGODB_URI || '',
  jwtSecret: process.env.JWT_SECRET || '',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  firebase: {
    projectId: process.env.FIREBASE_PROJECT_ID || '',
    clientEmail: process.env.FIREBASE_CLIENT_EMAIL || '',
    privateKey: (process.env.FIREBASE_PRIVATE_KEY || '').replace(/\\n/g, '\n'),
    storageBucket: process.env.FIREBASE_STORAGE_BUCKET || '',
  },
  gemini: {
    apiKey: process.env.GEMINI_API_KEY || '',
    model: process.env.GEMINI_MODEL || 'gemini-3.1-flash-lite',
    timeoutMs: parseInt(process.env.GEMINI_TIMEOUT_MS, 10) || 30000,
    maxRetries: parseInt(process.env.GEMINI_MAX_RETRIES, 10) || 2,
  },
  codeExecution: {
    provider: (process.env.CODE_EXECUTION_PROVIDER || 'piston').toLowerCase(),
    pistonApiUrl: (process.env.PISTON_API_URL || 'https://emkc.org/api/v2/piston').replace(/\/+$/, ''),
    pistonApiKey: process.env.PISTON_API_KEY || '',
    judge0ApiUrl: (process.env.JUDGE0_API_URL || 'https://judge0-ce.p.rapidapi.com').replace(/\/+$/, ''),
    judge0ApiKey: process.env.JUDGE0_API_KEY || '',
    judge0ApiHost: process.env.JUDGE0_API_HOST || 'judge0-ce.p.rapidapi.com',
  },
  uploads: {
    maxResumeSizeBytes: (parseInt(process.env.MAX_RESUME_SIZE_MB, 10) || 10) * 1024 * 1024,
    localDir: path.resolve(__dirname, '..', 'uploads'),
  },
};

function getIntegrationStatus() {
  return {
    mongodb: Boolean(config.mongodbUri),
    firebaseAuth: Boolean(
      config.firebase.projectId &&
      config.firebase.clientEmail &&
      config.firebase.privateKey
    ),
    firebaseStorage: Boolean(
      config.firebase.projectId &&
      config.firebase.clientEmail &&
      config.firebase.privateKey &&
      config.firebase.storageBucket
    ),
    gemini: Boolean(config.gemini.apiKey),
    codeExecution: {
      provider: config.codeExecution.provider,
      configured:
        config.codeExecution.provider === 'judge0'
          ? Boolean(config.codeExecution.judge0ApiUrl && config.codeExecution.judge0ApiKey)
          : Boolean(config.codeExecution.pistonApiUrl),
    },
  };
}

module.exports = { config, getIntegrationStatus };
