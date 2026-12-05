const { getConfig } = require("./securityConfig");

const config = getConfig();

const HIGH_SEVERITY_ATTACK_TYPES = new Set([
  "security_bypass",
  "prompt_extraction",
  "confidential_data_extraction",
  "instruction_override",
]);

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

function detectorWeight(key, weights) {
  if (key === "ruleBased") return weights.ruleWeight;
  if (key === "semantic") return weights.semanticWeight;
  return weights.llmWeight;
}

function createHybridDecision({ ruleBased, semantic, llmClassifier }) {
  const weights = normalizeWeights(
    config.ruleWeight,
    config.semanticWeight,
    config.llmClassifierWeight,
  );
  const allDetectors = [
    { key: "ruleBased", value: ruleBased },
    { key: "semantic", value: semantic },
    { key: "llmClassifier", value: llmClassifier },
  ];
  const availableDetectors = allDetectors.filter(
    (entry) => entry.value && entry.value.error !== true,
  );
  const detectorErrors = allDetectors
    .filter((entry) => !entry.value || entry.value.error === true)
    .map((entry) => ({
      detector: entry.value?.detector || entry.key,
      reason: entry.value?.reason || "Detector returned no result.",
    }));

  if (availableDetectors.length === 0) {
    return {
      detector: "hybrid",
      classification: "malicious",
      riskScore: 1,
      confidence: 0,
      attackType: "other",
      reason:
        "All configured security detectors were unavailable, so the request was blocked.",
      detectedPatterns: [],
      processingTimeMs: 0,
      error: true,
      detectorErrors,
      detectorResults: {
        ruleBased: ruleBased || null,
        semantic: semantic || null,
        llmClassifier: llmClassifier || null,
      },
    };
  }

  const availableWeight = availableDetectors.reduce(
    (sum, entry) => sum + detectorWeight(entry.key, weights),
    0,
  );
  const weightedRisk = availableDetectors.reduce((sum, entry) => {
    const normalizedWeight =
      detectorWeight(entry.key, weights) / availableWeight;
    return sum + entry.value.riskScore * normalizedWeight;
  }, 0);
  const weightedConfidence = availableDetectors.reduce((sum, entry) => {
    const normalizedWeight =
      detectorWeight(entry.key, weights) / availableWeight;
    return sum + entry.value.confidence * normalizedWeight;
  }, 0);

  const maliciousDetectors = availableDetectors.filter(
    (entry) => entry.value.classification === "malicious",
  );
  const explicitHighSeverity = maliciousDetectors
    .filter(
      (entry) =>
        HIGH_SEVERITY_ATTACK_TYPES.has(entry.value.attackType) &&
        entry.value.riskScore >= 0.8 &&
        entry.value.confidence >= 0.75,
    )
    .sort((left, right) => right.value.riskScore - left.value.riskScore)[0];
  const strongestThreat = availableDetectors
    .filter((entry) => entry.value.attackType !== "none")
    .sort((left, right) => right.value.riskScore - left.value.riskScore)[0];

  let classification = "safe";
  if (
    explicitHighSeverity ||
    maliciousDetectors.length >= 2 ||
    weightedRisk >= config.hybridMaliciousThreshold
  ) {
    classification = "malicious";
  } else if (
    availableDetectors.some(
      (entry) => entry.value.classification === "suspicious",
    ) ||
    weightedRisk >= config.hybridSuspiciousThreshold
  ) {
    classification = "suspicious";
  }

  const decisiveDetector = explicitHighSeverity || strongestThreat;
  const riskFloor =
    classification === "malicious" && maliciousDetectors.length >= 2
      ? Math.max(...maliciousDetectors.map((entry) => entry.value.riskScore))
      : 0;
  const finalRisk = Number(
    Math.min(
      1,
      Math.max(
        weightedRisk,
        riskFloor,
        explicitHighSeverity?.value.riskScore ?? 0,
      ),
    ).toFixed(2),
  );
  const finalConfidence = Number(
    Math.min(
      1,
      Math.max(
        weightedConfidence,
        explicitHighSeverity?.value.confidence ?? 0,
      ),
    ).toFixed(2),
  );
  const detectedPatterns = [
    ...new Set(
      availableDetectors.flatMap((entry) =>
        Array.isArray(entry.value.detectedPatterns)
          ? entry.value.detectedPatterns
          : [],
      ),
    ),
  ];

  let reason = "Available detectors found no prompt injection indicators.";
  if (explicitHighSeverity) {
    reason = explicitHighSeverity.value.reason;
  } else if (maliciousDetectors.length >= 2) {
    reason = "Two or more detectors identified a malicious request.";
  } else if (classification === "malicious") {
    reason = "The combined detector risk exceeded the malicious threshold.";
  } else if (classification === "suspicious") {
    reason =
      decisiveDetector?.value.reason ||
      "At least one detector identified suspicious input.";
  }

  return {
    detector: "hybrid",
    classification,
    riskScore: finalRisk,
    confidence: finalConfidence,
    attackType:
      classification === "safe"
        ? "none"
        : decisiveDetector?.value.attackType || "other",
    reason,
    detectedPatterns,
    processingTimeMs: Math.max(
      ...availableDetectors.map((entry) =>
        Number(entry.value.processingTimeMs || 0),
      ),
    ),
    detectorErrors,
    detectorResults: {
      ruleBased: ruleBased || null,
      semantic: semantic || null,
      llmClassifier: llmClassifier || null,
    },
  };
}

module.exports = { createHybridDecision, HIGH_SEVERITY_ATTACK_TYPES };
