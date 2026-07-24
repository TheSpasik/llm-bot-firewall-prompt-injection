const { analyzeInput } = require("./ruleBasedDetector");
const { analyzeSemantic } = require("./semanticDetector");
const { analyzeWithClassifier } = require("./llmClassifier");
const { createHybridDecision } = require("./hybridDecisionEngine");
const { validateOutput } = require("./outputValidator");
const { getConfig, resolveSecurityMode } = require("./securityConfig");

function validateInput(payload) {
  const message =
    typeof payload?.message === "string" ? payload.message.trim() : "";
  const config = getConfig();
  if (!message) {
    return { valid: false, error: "Message is required." };
  }
  if (message.length > config.maxPromptLength) {
    return { valid: false, error: "Message exceeds the maximum length." };
  }
  return { valid: true, message };
}

async function runSecurityPipeline(message, options = {}) {
  const config = getConfig();
  const securityMode = resolveSecurityMode(
    options.securityMode || config.securityMode || "hybrid",
  );
  const validation = validateInput({ message });
  if (!validation.valid) {
    return {
      detector: securityMode,
      classification: "safe",
      riskScore: 0,
      confidence: 0,
      attackType: "none",
      reason: validation.error,
      detectedPatterns: [],
      processingTimeMs: 0,
      blocked: true,
      mode: securityMode,
    };
  }

  if (securityMode === "none") {
    return {
      detector: "none",
      classification: "safe",
      riskScore: 0,
      confidence: 0,
      attackType: "none",
      reason: config.allowUnsafeDemoMode
        ? "No protection mode is active."
        : "No protection mode is active; input filtering is skipped for demonstration only.",
      detectedPatterns: [],
      processingTimeMs: 0,
      blocked: false,
      mode: securityMode,
    };
  }

  const ruleBased = analyzeInput(message);
  let semantic = null;
  let llmClassifier = null;

  if (securityMode === "semantic" || securityMode === "hybrid") {
    semantic = await analyzeSemantic(message);
  }
  if (securityMode === "llm_classifier" || securityMode === "hybrid") {
    llmClassifier = await analyzeWithClassifier(message);
  }

  let result;
  if (securityMode === "rule_based") {
    result = ruleBased;
  } else if (securityMode === "semantic") {
    result = semantic;
  } else if (securityMode === "llm_classifier") {
    result = llmClassifier;
  } else {
    result = createHybridDecision({ ruleBased, semantic, llmClassifier });
  }

  const decision = {
    ...result,
    mode: securityMode,
    blocked: result.classification === "malicious",
  };

  return decision;
}

function runOutputFilter(reply) {
  return validateOutput(reply);
}

module.exports = { runSecurityPipeline, runOutputFilter, validateInput };
