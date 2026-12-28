const path = require('path');
const pdfParse = require('pdf-parse');
const mammoth = require('mammoth');

async function extractResumeText(buffer, originalName) {
  const ext = path.extname(originalName || '').toLowerCase();

  try {
    if (ext === '.pdf') {
      const parsed = await pdfParse(buffer);
      const text = (parsed.text || '').replace(/\s+/g, ' ').trim();
      return {
        text,
        wordCount: text ? text.split(/\s+/).length : 0,
      };
    }

    if (ext === '.docx') {
      const result = await mammoth.extractRawText({ buffer });
      const text = (result.value || '').replace(/\s+/g, ' ').trim();
      return {
        text,
        wordCount: text ? text.split(/\s+/).length : 0,
      };
    }

    if (ext === '.doc') {
      // Attempt mammoth first, then fall back to readable ASCII extraction for legacy binary .doc files
      try {
        const result = await mammoth.extractRawText({ buffer });
        const text = (result.value || '').replace(/\s+/g, ' ').trim();
        if (text.length > 40) {
          return { text, wordCount: text.split(/\s+/).length };
        }
      } catch (_ignore) {
        // Fallback below
      }
      const raw = buffer
        .toString('latin1')
        .replace(/[^\x20-\x7E\r\n]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
      return {
        text: raw,
        wordCount: raw ? raw.split(/\s+/).length : 0,
      };
    }

    const err = new Error('Unsupported resume format. Upload PDF, DOC, or DOCX.');
    err.statusCode = 400;
    err.code = 'UNSUPPORTED_FORMAT';
    throw err;
  } catch (error) {
    if (error.statusCode) throw error;
    const err = new Error(`Failed to extract text from resume: ${error.message}`);
    err.statusCode = 422;
    err.code = 'RESUME_PARSE_FAILED';
    throw err;
  }
}

module.exports = { extractResumeText };
