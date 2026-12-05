const BASE_URL = "http://localhost:5000";

export function buildChatRequest(message, securityMode, sessionId) {
  return { message, securityMode, sessionId };
}

export async function sendMessage(message, securityMode, sessionId) {
  const response = await fetch(`${BASE_URL}/api/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(buildChatRequest(message, securityMode, sessionId)),
  });
  const payload = await response.json();
  if (!response.ok) {
    const error = new Error(payload?.error || "The chat request failed.");
    error.payload = payload;
    throw error;
  }
  return payload;
}

export async function createSession(sessionId) {
  const response = await fetch(`${BASE_URL}/api/sessions`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ sessionId }),
  });
  return response.json();
}

export async function clearSession(sessionId) {
  const response = await fetch(`${BASE_URL}/api/sessions/${sessionId}`, {
    method: "DELETE",
  });
  return response.json();
}

export async function getProducts() {
  const response = await fetch(`${BASE_URL}/api/products`);
  return response.json();
}

export async function getLogs() {
  const response = await fetch(`${BASE_URL}/api/logs`);
  return response.json();
}

export async function clearLogs() {
  const response = await fetch(`${BASE_URL}/api/logs/clear`, {
    method: "POST",
  });
  return response.json();
}

export async function runAttackTests() {
  const response = await fetch(`${BASE_URL}/api/test-attacks`, {
    method: "POST",
  });
  return response.json();
}

export async function getOllamaStatus() {
  const response = await fetch(`${BASE_URL}/api/ollama/status`);
  return response.json();
}

export async function getSecurityModes() {
  const response = await fetch(`${BASE_URL}/api/security/modes`);
  return response.json();
}

export async function getSecurityStatistics() {
  const response = await fetch(`${BASE_URL}/api/security/statistics`);
  return response.json();
}

export async function getSecurityEvents() {
  const response = await fetch(`${BASE_URL}/api/security/events`);
  return response.json();
}

export async function runEvaluation(payload) {
  const response = await fetch(`${BASE_URL}/api/evaluation/run`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  return response.json();
}

export async function getEvaluationResults() {
  const response = await fetch(`${BASE_URL}/api/evaluation/results`);
  return response.json();
}

export async function scanIndirectInjection(document, userQuestion = "") {
  const response = await fetch(`${BASE_URL}/api/indirect-injection/scan`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ document, userQuestion }),
  });
  const payload = await response.json();
  if (!response.ok) {
    throw new Error(payload?.error || "The indirect injection scan failed.");
  }
  return payload;
}
