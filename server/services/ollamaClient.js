const { Ollama } = require("ollama");
const { getConfig } = require("../security/securityConfig");

const { ollamaHost, requestTimeoutMs } = getConfig();

const ollamaClient = new Ollama({
  host: ollamaHost,
  fetch: (url, options) =>
    fetch(url, { ...options, signal: AbortSignal.timeout(requestTimeoutMs) }),
});

module.exports = { ollamaClient };
