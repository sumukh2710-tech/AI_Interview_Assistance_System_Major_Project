const test = require('node:test');
const assert = require('node:assert/strict');
const { computeWeightedReadiness } = require('../services/scoringService');
const { normalizeOutput } = require('../services/codeExecutionService');

test('computeWeightedReadiness marks missing modules as pending and provisional', () => {
  const result = computeWeightedReadiness({
    resume: 80,
    aptitude: 90,
    coding: null,
    interview: null,
    communication: null,
  });

  assert.equal(result.isProvisional, true);
  assert.deepEqual(result.completedModules, ['resume', 'aptitude']);
  assert.deepEqual(result.pendingModules, ['coding', 'interview', 'communication']);
  // (80*20 + 90*20) / 40 = 85
  assert.equal(result.overallReadinessScore, 85);
  assert.equal(result.readinessLabel, 'Strong');
});

test('computeWeightedReadiness handles all completed modules', () => {
  const result = computeWeightedReadiness({
    resume: 73,
    aptitude: 85,
    coding: 92,
    interview: 80,
    communication: 80,
  });

  assert.equal(result.isProvisional, false);
  assert.equal(result.pendingModules.length, 0);
  // (73*20 + 85*20 + 92*25 + 80*25 + 80*10) / 100 = 82.6 -> 83
  assert.equal(result.overallReadinessScore, 83);
  assert.equal(result.readinessLabel, 'Strong');
});

test('computeWeightedReadiness returns Pending when no modules completed', () => {
  const result = computeWeightedReadiness({
    resume: null,
    aptitude: null,
    coding: null,
    interview: null,
    communication: null,
  });

  assert.equal(result.isProvisional, true);
  assert.equal(result.overallReadinessScore, null);
  assert.equal(result.readinessLabel, 'Pending');
});

test('normalizeOutput strips CRLF and trailing whitespace', () => {
  assert.equal(normalizeOutput('hello\r\nworld  \n'), 'hello\nworld');
});
