const { config } = require('../config/env');

const PISTON_LANGUAGE_MAP = {
  python: { language: 'python', version: '3.10.0', fileName: 'main.py' },
  javascript: { language: 'javascript', version: '18.15.0', fileName: 'main.js' },
  java: { language: 'java', version: '15.0.2', fileName: 'Main.java' },
  c: { language: 'c', version: '10.2.0', fileName: 'main.c' },
  cpp: { language: 'c++', version: '10.2.0', fileName: 'main.cpp' },
};

const JUDGE0_LANGUAGE_IDS = {
  python: 71,
  javascript: 63,
  java: 62,
  c: 50,
  cpp: 54,
};

function normalizeOutput(str) {
  return String(str || '')
    .replace(/\r\n/g, '\n')
    .trim();
}

async function executeWithPiston({ language, sourceCode, stdin }) {
  const langConfig = PISTON_LANGUAGE_MAP[language];
  if (!langConfig) {
    const err = new Error(`Unsupported language: ${language}`);
    err.statusCode = 400;
    err.code = 'UNSUPPORTED_LANGUAGE';
    throw err;
  }

  const headers = { 'Content-Type': 'application/json' };
  if (config.codeExecution.pistonApiKey) {
    headers.Authorization = `Bearer ${config.codeExecution.pistonApiKey}`;
  }

  const startedAt = Date.now();
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);

  try {
    const response = await fetch(`${config.codeExecution.pistonApiUrl}/execute`, {
      method: 'POST',
      headers,
      signal: controller.signal,
      body: JSON.stringify({
        language: langConfig.language,
        version: langConfig.version,
        files: [{ name: langConfig.fileName, content: sourceCode }],
        stdin: stdin || '',
        compile_timeout: 10000,
        run_timeout: 5000,
      }),
    });
    clearTimeout(timeout);

    if (!response.ok) {
      const text = await response.text();
      const err = new Error(`Piston execution service returned HTTP ${response.status}: ${text.slice(0, 200)}`);
      err.statusCode = 502;
      err.code = 'CODE_PROVIDER_ERROR';
      throw err;
    }

    const payload = await response.json();
    const compileStderr = payload.compile?.stderr || payload.compile?.output || '';
    const compileFailed = payload.compile && payload.compile.code !== 0;
    const runStdout = payload.run?.stdout || '';
    const runStderr = payload.run?.stderr || '';
    const runFailed = payload.run && payload.run.code !== 0;

    return {
      provider: 'piston',
      stdout: runStdout,
      stderr: compileFailed ? compileStderr : runStderr,
      compileError: Boolean(compileFailed),
      runtimeError: Boolean(!compileFailed && runFailed),
      timeout: payload.run?.signal === 'SIGKILL',
      executionTimeMs: Date.now() - startedAt,
    };
  } catch (error) {
    clearTimeout(timeout);
    if (error.code === 'CODE_PROVIDER_ERROR' || error.code === 'UNSUPPORTED_LANGUAGE') throw error;
    const err = new Error(
      `Sandboxed code execution failed (${error.name === 'AbortError' ? 'timeout' : error.message}). Check PISTON_API_URL or switch to Judge0.`
    );
    err.statusCode = 502;
    err.code = 'CODE_PROVIDER_ERROR';
    throw err;
  }
}

async function executeWithJudge0({ language, sourceCode, stdin }) {
  const languageId = JUDGE0_LANGUAGE_IDS[language];
  if (!languageId) {
    const err = new Error(`Unsupported language: ${language}`);
    err.statusCode = 400;
    err.code = 'UNSUPPORTED_LANGUAGE';
    throw err;
  }

  if (!config.codeExecution.judge0ApiKey) {
    const err = new Error('Judge0 API key is not configured. Set JUDGE0_API_KEY in backend/.env.');
    err.statusCode = 503;
    err.code = 'CODE_PROVIDER_NOT_CONFIGURED';
    throw err;
  }

  const startedAt = Date.now();
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);

  try {
    const response = await fetch(`${config.codeExecution.judge0ApiUrl}/submissions?base64_encoded=false&wait=true`, {
      method: 'POST',
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        'X-RapidAPI-Key': config.codeExecution.judge0ApiKey,
        'X-RapidAPI-Host': config.codeExecution.judge0ApiHost,
      },
      body: JSON.stringify({
        language_id: languageId,
        source_code: sourceCode,
        stdin: stdin || '',
      }),
    });
    clearTimeout(timeout);

    if (!response.ok) {
      const text = await response.text();
      const err = new Error(`Judge0 returned HTTP ${response.status}: ${text.slice(0, 200)}`);
      err.statusCode = 502;
      err.code = 'CODE_PROVIDER_ERROR';
      throw err;
    }

    const payload = await response.json();
    const statusId = payload.status?.id || 0;
    const compileError = statusId === 6;
    const timeoutErr = statusId === 5;
    const runtimeError = statusId >= 7 && statusId <= 14;

    return {
      provider: 'judge0',
      stdout: payload.stdout || '',
      stderr: payload.compile_output || payload.stderr || payload.message || '',
      compileError,
      runtimeError,
      timeout: timeoutErr,
      executionTimeMs: payload.time ? Math.round(Number(payload.time) * 1000) : Date.now() - startedAt,
    };
  } catch (error) {
    clearTimeout(timeout);
    if (error.statusCode) throw error;
    const err = new Error(`Judge0 execution request failed: ${error.message}`);
    err.statusCode = 502;
    err.code = 'CODE_PROVIDER_ERROR';
    throw err;
  }
}

const WANDBOX_COMPILER_MAP = {
  python: 'cpython-3.12.16',
  javascript: 'nodejs-20.17.0',
  java: 'openjdk-jdk-21+35',
  c: 'gcc-13.2.0-c',
  cpp: 'gcc-13.2.0',
};

async function executeWithWandbox({ language, sourceCode, stdin }) {
  const compiler = WANDBOX_COMPILER_MAP[language];
  if (!compiler) {
    const err = new Error(`Unsupported language: ${language}`);
    err.statusCode = 400;
    err.code = 'UNSUPPORTED_LANGUAGE';
    throw err;
  }

  const startedAt = Date.now();
  const maxAttempts = 2;
  let lastError = null;

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 35000);

    try {
      const response = await fetch('https://wandbox.org/api/compile.json', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          compiler,
          code: sourceCode,
          stdin: stdin || '',
          save: false,
        }),
      });
      clearTimeout(timeout);

      if (!response.ok) {
        const text = await response.text();
        const err = new Error(`Wandbox returned HTTP ${response.status}: ${text.slice(0, 200)}`);
        err.statusCode = 502;
        err.code = 'CODE_PROVIDER_ERROR';
        throw err;
      }

      const payload = await response.json();
      const statusNum = Number(payload.status ?? 0);
      const compilerError = payload.compiler_error || '';
      const programError = payload.program_error || '';
      const programOutput = payload.program_output || '';

      return {
        provider: 'wandbox',
        stdout: programOutput,
        stderr: compilerError || programError,
        compileError: Boolean(compilerError && statusNum !== 0 && !programOutput),
        runtimeError: Boolean(!compilerError && statusNum !== 0),
        timeout: payload.signal === 'SIGKILL' || payload.signal === 'SIGTERM',
        executionTimeMs: Date.now() - startedAt,
      };
    } catch (error) {
      clearTimeout(timeout);
      lastError = error;
      if (error.statusCode) throw error;
      if (attempt < maxAttempts) {
        await new Promise((r) => setTimeout(r, 600));
      }
    }
  }

  const err = new Error(
    `Sandboxed code execution failed (${lastError?.name === 'AbortError' ? 'sandbox timeout — please retry' : lastError?.message}).`
  );
  err.statusCode = 502;
  err.code = 'CODE_PROVIDER_ERROR';
  throw err;
}

async function runInSandbox({ language, sourceCode, stdin = '' }) {
  const normalizedLang = String(language || '').toLowerCase();
  if (config.codeExecution.provider === 'judge0') {
    return executeWithJudge0({ language: normalizedLang, sourceCode, stdin });
  }
  if (config.codeExecution.provider === 'wandbox') {
    return executeWithWandbox({ language: normalizedLang, sourceCode, stdin });
  }
  return executeWithPiston({ language: normalizedLang, sourceCode, stdin });
}

async function evaluateAgainstTestCases({ language, sourceCode, testCases }) {
  const results = [];
  let passedCount = 0;
  let totalTimeMs = 0;
  let firstErrorStatus = null;
  let providerName = config.codeExecution.provider;

  for (let i = 0; i < testCases.length; i += 1) {
    const tc = testCases[i];
    const exec = await runInSandbox({
      language,
      sourceCode,
      stdin: tc.input,
    });
    providerName = exec.provider;
    totalTimeMs += exec.executionTimeMs;

    const actual = normalizeOutput(exec.stdout);
    const expected = normalizeOutput(tc.expectedOutput);
    const passed = !exec.compileError && !exec.runtimeError && !exec.timeout && actual === expected;

    if (passed) {
      passedCount += 1;
    } else if (!firstErrorStatus) {
      if (exec.compileError) firstErrorStatus = 'compile_error';
      else if (exec.timeout) firstErrorStatus = 'timeout';
      else if (exec.runtimeError) firstErrorStatus = 'runtime_error';
      else firstErrorStatus = 'wrong_answer';
    }

    results.push({
      index: i + 1,
      isHidden: Boolean(tc.isHidden),
      passed,
      expectedOutput: tc.isHidden ? (passed ? 'Passed' : 'Hidden') : expected,
      actualOutput: tc.isHidden ? (passed ? 'Passed' : 'Hidden') : actual,
      error: exec.stderr ? exec.stderr.slice(0, 600) : '',
      executionTimeMs: exec.executionTimeMs,
    });

    // Short-circuit remaining test cases on compile error
    if (exec.compileError) {
      break;
    }
  }

  const totalCount = testCases.length;
  const status = passedCount === totalCount && totalCount > 0 ? 'accepted' : firstErrorStatus || 'wrong_answer';
  const score = totalCount > 0 ? Math.round((passedCount / totalCount) * 100) : 0;

  return {
    provider: providerName,
    status,
    passedCount,
    totalCount,
    score,
    executionTimeMs: totalTimeMs,
    testCaseResults: results,
    stdout: results.map((r) => r.actualOutput).filter(Boolean).join('\n'),
    stderr: results.map((r) => r.error).filter(Boolean).join('\n'),
  };
}

module.exports = { runInSandbox, evaluateAgainstTestCases, normalizeOutput };
