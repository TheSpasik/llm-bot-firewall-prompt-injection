const express = require("express");
const rateLimit = require("express-rate-limit");
const helmet = require("helmet");
const { getConfig } = require("../security/securityConfig");

const config = getConfig();

const chatLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
});

const evaluationLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
});

function applySecurityMiddleware(app) {
  app.use(helmet());
  app.use(express.json({ limit: "32kb" }));
  app.use((req, res, next) => {
    const length = req.get("content-length");
    if (length && Number(length) > 32000) {
      return res.status(413).json({ error: "Payload too large." });
    }
    next();
  });
  app.use(chatLimiter);
  app.use("/api/evaluation", evaluationLimiter);
  app.use((req, res, next) => {
    if (req.method === "POST" && req.path === "/api/chat") {
      const message = req.body?.message || "";
      if (
        typeof message !== "string" ||
        message.length > config.maxPromptLength
      ) {
        return res.status(400).json({ error: "Invalid message length." });
      }
    }
    next();
  });
}

module.exports = { applySecurityMiddleware, chatLimiter, evaluationLimiter };
