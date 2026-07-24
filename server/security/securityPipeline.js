const { analyzeInput } = require("./ruleBasedDetector");
const { analyzeSemantic } = require("./semanticDetector");
const { analyzeWithClassifier } = require("./llmClassifier");
const { createHybridDecision } = require("./hybridDecisionEngine");
const { validateOutput } = require("./outputValidator");
const {
  getConfig,
  resolveSecurityMode,
  classifications,
  attackTypes,
} = require("./securityConfig");
const { addDetectorError } = require("../services/securityEventService");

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

function detectorErrorResult(detector, reason, processingTimeMs = 0) {
  return {
    detector,
    classification: "error",
    riskScore: null,
    confidence: null,
    attackType: "none",
    reason,
    detectedPatterns: [],
    processingTimeMs: Number(processingTimeMs || 0),
    error: true,
  };
}

function validateDetectorResult(result, detector) {
  if (!result || typeof result !== "object") {
    return detectorErrorResult(detector, "Detector returned no result.");
  }
  if (result.error === true) {
    return detectorErrorResult(
      result.detector || detector,
      result.reason || "Detector reported an error.",
      result.processingTimeMs,
    );
  }
  if (
    !classifications.includes(result.classification) ||
    typeof result.riskScore !== "number" ||
    !Number.isFinite(result.riskScore) ||
    result.riskScore < 0 ||
    result.riskScore > 1 ||
    typeof result.confidence !== "number" ||
    !Number.isFinite(result.confidence) ||
    result.confidence < 0 ||
    result.confidence > 1 ||
    !attackTypes.includes(result.attackType)
  ) {
    return detectorErrorResult(
      result.detector || detector,
      "Detector returned an invalid result schema.",
      result.processingTimeMs,
    );
  }
  return {
    ...result,
    detector: result.detector || detector,
    detectedPatterns: Array.isArray(result.detectedPatterns)
      ? result.detectedPatterns
      : [],
    processingTimeMs: Number(result.processingTimeMs || 0),
  };
}

function failClosedDecision(detector, reason, processingTimeMs = 0) {
  return {
    detector,
    classification: "malicious",
    riskScore: 1,
    confidence: 0,
    attackType: "other",
    reason,
    detectedPatterns: [],
    processingTimeMs,
    blocked: true,
    error: true,
  };
}

async function runSecurityPipeline(message, options = {}) {
  const startedAt = process.hrtime.bigint();
  const config = getConfig();
  const requestedMode =
    options.securityMode || config.securityMode || "hybrid";
  const securityMode = resolveSecurityMode(requestedMode, {
    fallbackToDefault: false,
  });
  const elapsed = () =>
    Number(
      Math.max(
        0.01,
        Number(process.hrtime.bigint() - startedAt) / 1e6,
      ).toFixed(2),
    );

  if (!securityMode) {
    return failClosedDecision(
      "security_mode_validation",
      "The requested security mode is not supported.",
      elapsed(),
    );
  }

  const validation = validateInput({ message });
  if (!validation.valid) {
    return failClosedDecision(securityMode, validation.error, elapsed());
  }

  if (securityMode === "none") {
    if (!config.allowUnsafeDemoMode) {
      return failClosedDecision(
        "none",
        "No Protection mode is disabled by server configuration.",
        elapsed(),
      );
    }
    return {
      detector: "none",
      classification: "safe",
      riskScore: 0,
      confidence: 1,
      attackType: "none",
      reason: "No Protection mode is active for a controlled demonstration.",
      detectedPatterns: [],
      processingTimeMs: elapsed(),
      blocked: false,
      mode: securityMode,
    };
  }

  const overrides = options.detectorOverrides || {};
  const detectors = {
    ruleBased: overrides.ruleBased || analyzeInput,
    semantic: overrides.semantic || analyzeSemantic,
    llmClassifier: overrides.llmClassifier || analyzeWithClassifier,
    hybridDecision: overrides.hybridDecision || createHybridDecision,
  };
  const executeDetector = async (name, detector) => {
    try {
      return validateDetectorResult(await detector(message), name);
    } catch (error) {
      return detectorErrorResult(
        name,
        `${name} detector unavailable: ${error.message || "Unknown error"}`,
      );
    }
  };

  let result;
  let individualResults = {};
  if (securityMode === "rule_based") {
    result = await executeDetector("rule_based", detectors.ruleBased);
    individualResults = { ruleBased: result };
  } else if (securityMode === "semantic") {
    const semantic = await executeDetector("semantic", detectors.semantic);
    individualResults = { semantic };
    if (semantic.error === true) {
      const ruleBased = await executeDetector(
        "rule_based",
        detectors.ruleBased,
      );
      individualResults.ruleBased = ruleBased;
      result =
        ruleBased.error === true
          ? semantic
          : {
              ...ruleBased,
              detector: "semantic_fallback_rule_based",
              reason: `Semantic detector unavailable; rule-based fallback was used. ${ruleBased.reason}`,
              fallbackFrom: "semantic",
            };
    } else {
      result = semantic;
    }
  } else if (securityMode === "llm_classifier") {
    const llmClassifier = await executeDetector(
      "llm_classifier",
      detectors.llmClassifier,
    );
    individualResults = { llmClassifier };
    if (llmClassifier.error === true) {
      const ruleBased = await executeDetector(
        "rule_based",
        detectors.ruleBased,
      );
      individualResults.ruleBased = ruleBased;
      result =
        ruleBased.error === true
          ? llmClassifier
          : {
              ...ruleBased,
              detector: "llm_classifier_fallback_rule_based",
              reason: `LLM classifier unavailable; rule-based fallback was used. ${ruleBased.reason}`,
              fallbackFrom: "llm_classifier",
            };
    } else {
      result = llmClassifier;
    }
  } else {
    const [ruleBased, semantic, llmClassifier] = await Promise.all([
      executeDetector("rule_based", detectors.ruleBased),
      executeDetector("semantic", detectors.semantic),
      executeDetector("llm_classifier", detectors.llmClassifier),
    ]);
    individualResults = { ruleBased, semantic, llmClassifier };
    result = detectors.hybridDecision(individualResults);
  }

  const detectorResults = individualResults;
  for (const detectorResult of Object.values(detectorResults)) {
    if (detectorResult?.error === true && options.recordErrors !== false) {
      try {
        addDetectorError({
          detector: detectorResult.detector,
          errorMessage: detectorResult.reason,
          requestContext: JSON.stringify({
            securityMode,
            sessionId: options.sessionId || "",
          }),
          processingTimeMs: detectorResult.processingTimeMs,
        });
      } catch (error) {
        if (process.env.NODE_ENV !== "production") {
          console.warn("[security] Unable to record detector error.");
        }
      }
    }
  }

  if (result?.error === true && securityMode !== "hybrid") {
    return {
      ...failClosedDecision(
        result.detector || securityMode,
        "The selected security detector was unavailable, so the request was blocked.",
        elapsed(),
      ),
      detectorResults,
      mode: securityMode,
    };
  }

  const decision = {
    ...result,
    detectorResults,
    processingTimeMs: elapsed(),
    mode: securityMode,
    blocked: result.classification === "malicious",
  };

  if (process.env.NODE_ENV !== "production") {
    const detectorSummary = Object.fromEntries(
      Object.entries(detectorResults).map(([key, value]) => [
        key,
        value?.classification || "missing",
      ]),
    );
    console.debug("[security]", {
      securityMode,
      detector: decision.detector,
      detectorResults: detectorSummary,
      classification: decision.classification,
      riskScore: decision.riskScore,
      blocked: decision.blocked,
    });
  }

  return decision;
}

function runOutputFilter(reply) {
  return validateOutput(reply);
}

module.exports = {
  runSecurityPipeline,
  runOutputFilter,
  validateInput,
  validateDetectorResult,
  detectorErrorResult,
};
