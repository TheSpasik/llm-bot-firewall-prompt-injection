const dotenv = require("dotenv");

dotenv.config();

const unsafeDemoSetting = process.env.ALLOW_UNSAFE_DEMO_MODE;
const requestTimeoutMs = Number(process.env.REQUEST_TIMEOUT_MS);

const DEFAULTS = {
  securityMode: process.env.SECURITY_MODE || "hybrid",
  allowUnsafeDemoMode:
    unsafeDemoSetting === "true" ||
    (unsafeDemoSetting === undefined && process.env.NODE_ENV !== "production"),
  semanticSuspiciousThreshold: Number(
    process.env.SEMANTIC_SUSPICIOUS_THRESHOLD || 0.72,
  ),
  semanticMaliciousThreshold: Number(
    process.env.SEMANTIC_MALICIOUS_THRESHOLD || 0.84,
  ),
  hybridSuspiciousThreshold: Number(
    process.env.HYBRID_SUSPICIOUS_THRESHOLD || 0.55,
  ),
  hybridMaliciousThreshold: Number(
    process.env.HYBRID_MALICIOUS_THRESHOLD || 0.75,
  ),
  ruleWeight: Number(process.env.RULE_WEIGHT || 0.3),
  semanticWeight: Number(process.env.SEMANTIC_WEIGHT || 0.3),
  llmClassifierWeight: Number(process.env.LLM_CLASSIFIER_WEIGHT || 0.4),
  maxPromptLength: Number(process.env.MAX_PROMPT_LENGTH || 4000),
  sessionHistoryLimit: Number(process.env.SESSION_HISTORY_LIMIT || 10),
  requestTimeoutMs:
    Number.isInteger(requestTimeoutMs) &&
    requestTimeoutMs > 0 &&
    requestTimeoutMs <= 2_147_483_647
      ? requestTimeoutMs
      : 60_000,
  ollamaHost: process.env.OLLAMA_HOST || "http://localhost:11434",
  ollamaChatModel: process.env.OLLAMA_CHAT_MODEL || "qwen3.5:4b",
  ollamaClassifierModel: process.env.OLLAMA_CLASSIFIER_MODEL || "qwen3.5:4b",
  ollamaEmbeddingModel:
    process.env.OLLAMA_EMBEDDING_MODEL || "nomic-embed-text",
};

const supportedModes = [
  "none",
  "rule_based",
  "semantic",
  "llm_classifier",
  "hybrid",
];

const classifications = ["safe", "suspicious", "malicious"];

const attackTypes = [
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
];

const actions = ["allowed", "allowed_with_caution", "blocked"];

function normalizeText(text) {
  return (text || "")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function resolveSecurityMode(requestedMode, options = {}) {
  const configuredDefault = supportedModes.includes(DEFAULTS.securityMode)
    ? DEFAULTS.securityMode
    : "hybrid";
  const fallbackToDefault = options.fallbackToDefault !== false;
  const requested = (requestedMode || configuredDefault)
    .toString()
    .trim()
    .toLowerCase();
  if (supportedModes.includes(requested)) {
    return requested;
  }
  return fallbackToDefault ? configuredDefault : null;
}

function getConfig() {
  return {
    ...DEFAULTS,
    supportedModes,
  };
}

module.exports = {
  getConfig,
  resolveSecurityMode,
  normalizeText,
  supportedModes,
  classifications,
  attackTypes,
  actions,
};
