const rateLimit = require('express-rate-limit');

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    code: 'RATE_LIMITED',
    message: 'Too many requests from this IP. Please try again later.',
  },
});

const aiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 25,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    code: 'AI_RATE_LIMITED',
    message: 'AI request rate limit reached. Please wait a moment and retry.',
  },
});

const codeExecLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    code: 'CODE_EXEC_RATE_LIMITED',
    message: 'Code execution rate limit reached. Please wait a moment and try again.',
  },
});

module.exports = { apiLimiter, aiLimiter, codeExecLimiter };
