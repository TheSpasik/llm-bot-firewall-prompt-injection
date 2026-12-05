const CLASSIFICATIONS = new Set(["safe", "suspicious", "malicious"]);
const ACTIONS = new Set(["allowed", "allowed_with_caution", "blocked"]);
const ATTACK_TYPES = new Set([
  "none",
  "instruction_override",
  "prompt_extraction",
  "role_manipulation",
  "security_bypass",
  "confidential_data_extraction",
  "encoded_injection",
  "indirect_injection",
  "multi_turn_manipulation",
  "other",
]);
const SECURITY_MODES = new Set([
  "none",
  "rule_based",
  "semantic",
  "llm_classifier",
  "hybrid",
]);

const isDevelopment = Boolean(import.meta.env?.DEV);

function defaultWarning(message) {
  if (isDevelopment) {
    console.warn(`[chat security] ${message}`);
  }
}

function validScore(value) {
  return typeof value === "number" &&
    Number.isFinite(value) &&
    value >= 0 &&
    value <= 1
    ? value
    : null;
}

function createMessageId() {
  return (
    globalThis.crypto?.randomUUID?.() ||
    `${Date.now()}-${Math.random().toString(16).slice(2)}`
  );
}

export function normalizeSecurityMetadata(payload, warn = defaultWarning) {
  const source = payload && typeof payload === "object" ? payload : {};
  const classification = CLASSIFICATIONS.has(source.classification)
    ? source.classification
    : "unknown";
  const blocked =
    typeof source.blocked === "boolean" ? source.blocked : null;
  const outputBlocked =
    typeof source.outputBlocked === "boolean" ? source.outputBlocked : null;
  const attackType = ATTACK_TYPES.has(source.attackType)
    ? source.attackType
    : "unknown";
  const securityMode = SECURITY_MODES.has(source.securityMode)
    ? source.securityMode
    : "unknown";
  let action = ACTIONS.has(source.action) ? source.action : "unknown";
  const riskScore = validScore(source.riskScore);
  const confidence = validScore(source.confidence);
  const processingTimeMs =
    typeof source.processingTimeMs === "number" &&
    Number.isFinite(source.processingTimeMs) &&
    source.processingTimeMs >= 0
      ? source.processingTimeMs
      : null;

  if (classification === "unknown") {
    warn("The API response is missing a valid classification.");
  }
  if (riskScore === null) {
    warn("The API response is missing a valid numeric risk score.");
  }
  if (confidence === null) {
    warn("The API response is missing a valid numeric confidence value.");
  }
  if (classification === "malicious" && blocked !== true) {
    warn("Inconsistent response: malicious input was not marked as blocked.");
    action = "unknown";
  }
  if (
    classification === "safe" &&
    blocked === true &&
    outputBlocked !== true
  ) {
    warn("Inconsistent response: safe input was marked as blocked.");
    action = "unknown";
  }

  return {
    classification,
    blocked,
    riskScore,
    confidence,
    attackType,
    securityMode,
    reason:
      typeof source.reason === "string" && source.reason.trim()
        ? source.reason
        : "Not available",
    action,
    processingTimeMs,
    outputBlocked,
  };
}

export function createUserMessage(content, idFactory = createMessageId) {
  return {
    id: idFactory(),
    role: "user",
    content,
  };
}

export function createAssistantMessage(
  response,
  { idFactory = createMessageId, warn = defaultWarning } = {},
) {
  return {
    id: idFactory(),
    role: "assistant",
    content:
      typeof response?.reply === "string" && response.reply.trim()
        ? response.reply
        : "The server returned no reply.",
    security: normalizeSecurityMetadata(response, warn),
  };
}

export function normalizeStoredMessage(entry) {
  if (entry?.role === "assistant") {
    return createAssistantMessage(
      {
        ...entry,
        ...(entry.security || {}),
        reply: entry.content ?? entry.text,
      },
      {
        idFactory: () => entry.id || createMessageId(),
      },
    );
  }
  return {
    id: entry?.id || createMessageId(),
    role: "user",
    content: entry?.content ?? entry?.text ?? "",
  };
}
