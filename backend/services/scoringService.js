const DEFAULT_WEIGHTS = {
  resume: 20,
  aptitude: 20,
  coding: 25,
  interview: 25,
  communication: 10,
};

function computeWeightedReadiness(scores, customWeights) {
  const weights = {
    resume: customWeights?.resume ?? DEFAULT_WEIGHTS.resume,
    aptitude: customWeights?.aptitude ?? DEFAULT_WEIGHTS.aptitude,
    coding: customWeights?.coding ?? DEFAULT_WEIGHTS.coding,
    interview: customWeights?.interview ?? DEFAULT_WEIGHTS.interview,
    communication: customWeights?.communication ?? DEFAULT_WEIGHTS.communication,
  };

  const modules = ['resume', 'aptitude', 'coding', 'interview', 'communication'];
  const completedModules = [];
  const pendingModules = [];

  let weightedSum = 0;
  let activeWeight = 0;

  for (const mod of modules) {
    const val = scores[mod];
    if (typeof val === 'number' && Number.isFinite(val)) {
      const clamped = Math.max(0, Math.min(100, val));
      completedModules.push(mod);
      weightedSum += clamped * weights[mod];
      activeWeight += weights[mod];
    } else {
      pendingModules.push(mod);
    }
  }

  const isProvisional = pendingModules.length > 0;
  const overallReadinessScore =
    activeWeight > 0 ? Math.round(weightedSum / activeWeight) : null;

  let readinessLabel = 'Pending';
  if (overallReadinessScore !== null) {
    if (overallReadinessScore >= 80) readinessLabel = 'Strong';
    else if (overallReadinessScore >= 65) readinessLabel = 'Good';
    else if (overallReadinessScore >= 45) readinessLabel = 'Developing';
    else readinessLabel = 'Needs Work';
  }

  return {
    weightsUsed: weights,
    completedModules,
    pendingModules,
    isProvisional,
    overallReadinessScore,
    readinessLabel,
  };
}

module.exports = { DEFAULT_WEIGHTS, computeWeightedReadiness };
