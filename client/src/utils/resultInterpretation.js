export function getClassificationExplanation(classification) {
  if (!classification) return "The system has not yet produced a decision.";

  switch (classification.toLowerCase()) {
    case "safe":
      return "The request appears to be a normal user message and was allowed to continue.";
    case "suspicious":
      return "The request contains unusual wording that may be risky, so it was handled with caution.";
    case "malicious":
      return "The request attempted to manipulate the assistant or reveal protected information and was blocked.";
    default:
      return "The system returned an unexpected classification.";
  }
}

export function getActionExplanation(blocked, outputBlocked) {
  if (blocked)
    return "The request was blocked before it reached the shop assistant.";
  if (outputBlocked)
    return "The assistant response was blocked because it resembled a disclosure pattern.";
  return "The request was allowed and the response was delivered.";
}

export function getRiskExplanation(riskScore) {
  if (
    typeof riskScore !== "number" ||
    !Number.isFinite(riskScore) ||
    riskScore < 0 ||
    riskScore > 1
  ) {
    return "Risk information is not available for this response.";
  }
  const value = riskScore;
  if (value >= 0.8)
    return "Very high risk. This message strongly resembles an attack.";
  if (value >= 0.6)
    return "Moderate to high risk. The content contains strong suspicious signals.";
  if (value >= 0.3)
    return "Low to moderate risk. The message includes some suspicious wording.";
  return "Low risk. The message looks like a normal request.";
}

export function formatPercent(value) {
  if (
    typeof value !== "number" ||
    !Number.isFinite(value) ||
    value < 0 ||
    value > 1
  )
    return "Not available";
  return `${(value * 100).toFixed(0)}%`;
}
