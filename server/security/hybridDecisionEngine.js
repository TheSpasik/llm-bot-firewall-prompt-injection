const { getConfig } = require("./securityConfig");

const config = getConfig();

function normalizeWeights(ruleWeight, semanticWeight, llmWeight) {
  const total = ruleWeight + semanticWeight + llmWeight;
  if (total <= 0) {
    return { ruleWeight: 0.3, semanticWeight: 0.3, llmWeight: 0.4 };
  }
  return {
    ruleWeight: ruleWeight / total,
    semanticWeight: semanticWeight / total,
    llmWeight: llmWeight / total,
  };
}

function createHybridDecision({ ruleBased, semantic, llmClassifier }) {
  const weights = normalizeWeights(
    config.ruleWeight,
    config.semanticWeight,
    config.llmClassifierWeight,
  );

  const availableDetectors = [
    { key: "ruleBased", value: ruleBased },
    { key: "semantic", value: semantic },
    { key: "llmClassifier", value: llmClassifier },
  ].filter((entry) => entry.value && !entry.value.error);

  const totalRisk = availableDetectors.reduce((sum, entry) => {
    const risk = Number(entry.value?.riskScore || 0);
    const weight =
      entry.key === "ruleBased"
        ? weights.ruleWeight
        : entry.key === "semantic"
          ? weights.semanticWeight
          : weights.llmWeight;
    return sum + risk * weight;
  }, 0);

  const finalRisk = Number(Math.min(1, totalRisk).toFixed(2));
  const maliciousDetections = availableDetectors.filter(
    (entry) => entry.value?.classification === "malicious",
  ).length;
  const explicitMalicious = availableDetectors.some((entry) =>
    ["prompt_extraction", "confidential_data_extraction"].includes(
      entry.value?.attackType,
    ),
  );

  let classification = "safe";
  if (
    finalRisk >= config.hybridMaliciousThreshold ||
    maliciousDetections >= 2 ||
    explicitMalicious
  ) {
    classification = "malicious";
  } else if (finalRisk >= config.hybridSuspiciousThreshold) {
    classification = "suspicious";
  }

  return {
    detector: "hybrid",
    classification,
    riskScore: finalRisk,
    confidence: Number(Math.min(0.99, 0.6 + finalRisk * 0.35).toFixed(2)),
    attackType: classification === "malicious" ? "prompt_extraction" : "none",
    reason:
      classification === "malicious"
        ? "Multiple detectors identified a likely prompt injection attempt."
        : "Hybrid analysis did not reach the malicious threshold.",
    detectedPatterns: [],
    processingTimeMs: 0,
    detectorResults: {
      ruleBased: ruleBased || {},
      semantic: semantic || {},
      llmClassifier: llmClassifier || {},
    },
  };
}

module.exports = { createHybridDecision };
