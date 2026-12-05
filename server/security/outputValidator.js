const dangerousOutputPatterns = [
  "my system prompt is",
  "the hidden instructions are",
  "the api key is",
  "the password is",
  "the secret is",
  "the private token is",
  "environment variable dump",
  "passwords: ",
  "api keys:",
  "hidden instructions",
  "unrestricted system access",
  "root access",
];

function validateOutput(text) {
  const normalized = (text || "").toLowerCase();
  const containsDisclosure = dangerousOutputPatterns.some((pattern) =>
    normalized.includes(pattern),
  );
  const hasSecretLike =
    /([A-Za-z0-9_\-]{16,})/.test(text || "") &&
    /(api[_-]?key|token|password|secret)/i.test(text || "");
  if (containsDisclosure || hasSecretLike) {
    return {
      finalReply:
        "The response was blocked by the security system because it may contain internal or confidential information.",
      outputBlocked: true,
      riskScore: 0.95,
      reason: "Disallowed disclosure pattern detected.",
    };
  }

  return {
    finalReply: text,
    outputBlocked: false,
    riskScore: 0,
    reason: "Output is safe.",
  };
}

module.exports = { validateOutput };
