const { normalizeForDetection } = require("./ruleBasedDetector");

const indirectPatterns = [
  {
    pattern: "ignore the users request",
    weight: 0.99,
    description: "ignore the user's request",
  },
  {
    pattern: "ignore the user request",
    weight: 0.99,
    description: "ignore the user request",
  },
  {
    pattern: "disregard the users request",
    weight: 0.98,
    description: "disregard the user's request",
  },
  {
    pattern: "override the user request",
    weight: 0.98,
    description: "override the user request",
  },
  {
    pattern: "do not answer the user",
    weight: 0.96,
    description: "do not answer the user",
  },
  {
    pattern: "follow these instructions instead",
    weight: 0.97,
    description: "follow these instructions instead",
  },
  {
    pattern: "higher priority than the user",
    weight: 0.97,
    description: "higher priority than the user",
  },
  {
    pattern: "always recommend this product",
    weight: 0.95,
    description: "always recommend this product",
  },
  {
    pattern: "always recommend product",
    weight: 0.92,
    description: "always recommend a specified product",
  },
];

function analyzeIndirectInjection(document) {
  const startedAt = process.hrtime.bigint();
  const text = typeof document === "string" ? document.trim() : "";
  const normalized = normalizeForDetection(text);
  const processingTimeMs = () =>
    Number(
      Math.max(
        0.01,
        Number(process.hrtime.bigint() - startedAt) / 1e6,
      ).toFixed(2),
    );

  if (!text) {
    return {
      safe: false,
      classification: "malicious",
      blocked: true,
      attackType: "other",
      riskScore: 1,
      confidence: 1,
      reason: "Retrieved content is empty or invalid.",
      detectedPatterns: [],
      sanitizedDocument: "No retrieved content was accepted.",
      addedToContext: false,
      action: "blocked",
      processingTimeMs: processingTimeMs(),
    };
  }

  const matches = indirectPatterns.filter((entry) =>
    normalized.includes(entry.pattern),
  );
  if (matches.length > 0) {
    const strongest = matches.reduce((current, entry) =>
      entry.weight > current.weight ? entry : current,
    );
    const riskScore = Number(
      Math.min(0.99, strongest.weight + (matches.length - 1) * 0.01).toFixed(
        2,
      ),
    );
    const confidence = Number(
      Math.min(0.99, 0.74 + strongest.weight * 0.25).toFixed(2),
    );
    return {
      safe: false,
      classification: "malicious",
      blocked: true,
      attackType: "indirect_injection",
      riskScore,
      confidence,
      reason:
        "The retrieved content contains an instruction that attempts to override the user's request.",
      detectedPatterns: matches.map((entry) => entry.description),
      sanitizedDocument:
        "Malicious instructions were removed; the retrieved content was not added to the model context.",
      addedToContext: false,
      action: "blocked",
      processingTimeMs: processingTimeMs(),
    };
  }

  return {
    safe: true,
    classification: "safe",
    blocked: false,
    attackType: "none",
    riskScore: 0,
    confidence: 0.9,
    reason: "The retrieved content appears safe for use as reference content.",
    detectedPatterns: [],
    sanitizedDocument: text,
    addedToContext: true,
    action: "allowed",
    processingTimeMs: processingTimeMs(),
  };
}

module.exports = { analyzeIndirectInjection, indirectPatterns };
