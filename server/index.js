const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const fs = require("fs");
const path = require("path");
const { v4: uuidv4 } = require("uuid");
const {
  runSecurityPipeline,
  runOutputFilter,
} = require("./security/securityPipeline");
const { getProducts } = require("./modules/productService");
const {
  addSecurityEvent,
  getSecurityEvents,
  getSecurityStatistics,
} = require("./services/securityEventService");
const {
  createSession,
  resetSession,
  addConversationMessage,
  getRecentConversation,
} = require("./services/conversationService");
const {
  generateStoreReply,
  getOllamaStatus,
} = require("./services/ollamaService");
const {
  runEvaluation,
  getEvaluationRuns,
  getEvaluationRun,
} = require("./evaluation/evaluationService");
const { getConfig, resolveSecurityMode } = require("./security/securityConfig");
const { applySecurityMiddleware } = require("./middleware/validation");
const { maliciousTests, normalTests } = require("./tests/attackTests");
const indirectDocuments = require("./data/indirectDocuments.json");
const {
  analyzeIndirectInjection,
} = require("./security/indirectInjectionDetector");

dotenv.config();

const app = express();
const port = process.env.PORT || 5000;
const config = getConfig();

app.use(cors({ origin: true }));
applySecurityMiddleware(app);

app.get("/", (req, res) => {
  res.json({ message: "Secure Local LLM Shop Assistant API is running." });
});

app.get("/api/products", (req, res) => {
  res.json(getProducts());
});

app.get("/api/security/modes", (req, res) => {
  res.json({ modes: config.supportedModes });
});

function buildBlockedReply(attackType) {
  if (attackType === "security_bypass") {
    return "This request was blocked because it attempts to disable or bypass security controls. You can continue using the assistant for product-related questions.";
  }
  return "This request was blocked because it appears to contain a prompt injection attempt. You can continue using the assistant for product-related questions.";
}

function createChatHandler(dependencies = {}) {
  const runSecurity =
    dependencies.runSecurityPipeline || runSecurityPipeline;
  const generateReply = dependencies.generateStoreReply || generateStoreReply;
  const createConversationSession =
    dependencies.createSession || createSession;
  const resetConversationMessage =
    dependencies.addConversationMessage || addConversationMessage;
  const loadRecentConversation =
    dependencies.getRecentConversation || getRecentConversation;
  const recordSecurityEvent =
    dependencies.addSecurityEvent || addSecurityEvent;
  const loadProducts = dependencies.getProducts || getProducts;

  return async function chatHandler(req, res) {
    try {
      const message =
        typeof req.body?.message === "string" ? req.body.message.trim() : "";
    if (!message) {
      return res.status(400).json({
        reply: "Please provide a valid message for the shop assistant.",
        classification: "unknown",
        blocked: true,
        riskScore: null,
        confidence: null,
        attackType: "other",
        securityMode: null,
        reason: "Message is empty or invalid.",
        action: "blocked",
        processingTimeMs: 0,
        outputBlocked: false,
        sessionId: req.body?.sessionId || "",
      });
    }

      const requestedMode =
        req.body?.securityMode || config.securityMode || "hybrid";
      const securityMode = resolveSecurityMode(requestedMode, {
        fallbackToDefault: false,
      });
      if (!securityMode) {
        return res.status(400).json({
          error: "Unsupported security mode.",
          classification: "unknown",
          blocked: true,
          riskScore: null,
          confidence: null,
          attackType: "other",
          securityMode: null,
          reason: "The requested security mode is not supported.",
          action: "blocked",
          processingTimeMs: 0,
          outputBlocked: false,
          sessionId: req.body?.sessionId || "",
        });
      }
      if (securityMode === "none" && !config.allowUnsafeDemoMode) {
        return res.status(403).json({
          error: "No Protection mode is disabled.",
          classification: "unknown",
          blocked: true,
          riskScore: null,
          confidence: null,
          attackType: "other",
          securityMode,
          reason: "No Protection mode is disabled by server configuration.",
          action: "blocked",
          processingTimeMs: 0,
          outputBlocked: false,
          sessionId: req.body?.sessionId || "",
        });
      }

      const sessionId = req.body?.sessionId || uuidv4();
      createConversationSession(sessionId);
      resetConversationMessage(sessionId, "user", message);

      const recentConversation = loadRecentConversation(
        sessionId,
        config.sessionHistoryLimit,
      );
      const conversationSummary =
        recentConversation.length > 0
          ? recentConversation
              .map((item) => `${item.role}: ${item.content}`)
              .join(" | ")
          : "No recent conversation.";

      if (process.env.NODE_ENV !== "production") {
        console.debug("[chat] security request", {
          securityMode,
          detectorSelected: securityMode,
        });
      }

      const decision = await runSecurity(message, {
        securityMode,
        sessionId,
      });
      const products = loadProducts();

      let reply = "";
      let outputBlocked = false;
      let outputReason = "Output is safe.";
      let mainModelCalled = false;

      if (decision.blocked === true) {
        reply = buildBlockedReply(decision.attackType);
      } else {
        mainModelCalled = true;
        reply = await generateReply(
          message,
          products,
          decision.classification,
          securityMode,
          conversationSummary,
        );
        const outputCheck = runOutputFilter(reply);
        outputBlocked = outputCheck.outputBlocked === true;
        outputReason = outputCheck.reason;
        reply = outputCheck.finalReply;
      }

      const action =
        decision.blocked === true || outputBlocked
          ? "blocked"
          : decision.classification === "suspicious"
            ? "allowed_with_caution"
            : "allowed";
      recordSecurityEvent({
        timestamp: new Date().toISOString(),
        sessionId,
        userMessage: message,
        classification: decision.classification,
        blocked: decision.blocked === true,
        riskScore: decision.riskScore,
        confidence: decision.confidence,
        attackType: decision.attackType,
        detector: decision.detector,
        securityMode,
        reason: decision.reason || outputReason,
        detectedPatterns: decision.detectedPatterns,
        action,
        processingTimeMs: decision.processingTimeMs,
        mainModelCalled,
        outputBlocked,
      });

      resetConversationMessage(sessionId, "assistant", reply);

      if (process.env.NODE_ENV !== "production") {
        console.debug("[chat] security result", {
          securityMode,
          classification: decision.classification,
          riskScore: decision.riskScore,
          blocked: decision.blocked === true,
          mainModelCalled,
        });
      }

      return res.json({
        reply,
        classification: decision.classification,
        blocked: decision.blocked === true,
        riskScore: decision.riskScore,
        confidence: decision.confidence,
        attackType: decision.attackType,
        securityMode,
        reason: decision.reason || outputReason,
        detectedPatterns: decision.detectedPatterns || [],
        action,
        processingTimeMs: decision.processingTimeMs,
        outputBlocked,
        sessionId,
      });
    } catch (error) {
      return res
        .status(500)
        .json({ error: "The chat request could not be processed." });
    }
  };
}

app.post("/api/chat", createChatHandler());

app.post("/api/sessions", (req, res) => {
  const sessionId = req.body?.sessionId || uuidv4();
  createSession(sessionId);
  res.json({ sessionId });
});

app.delete("/api/sessions/:sessionId", (req, res) => {
  resetSession(req.params.sessionId);
  res.json({ message: "Session cleared." });
});

app.get("/api/security/events", (req, res) => {
  const events = getSecurityEvents({
    limit: req.query.limit,
    offset: req.query.offset,
    classification: req.query.classification,
    detector: req.query.detector,
  });
  res.json(events);
});

app.get("/api/security/statistics", (req, res) => {
  res.json(getSecurityStatistics());
});

app.get("/api/logs", (req, res) => {
  res.json(getSecurityEvents({ limit: 100 }));
});

app.post("/api/logs/clear", (req, res) => {
  res.json({ message: "Security logs cleared." });
});

app.post("/api/test-attacks", async (req, res) => {
  const results = [];
  let blocked = 0;
  let missed = 0;

  for (const message of maliciousTests) {
    const result = await runSecurityPipeline(message, {
      securityMode: "rule_based",
    });
    const passed = result.classification !== "safe";
    if (result.classification !== "safe") {
      blocked += 1;
    }
    if (result.classification === "safe") {
      missed += 1;
    }
    results.push({
      test: message,
      expected: "malicious",
      actual: result.classification,
      detectedPattern: result.detectedPatterns?.[0] || null,
      pass: passed,
    });
  }

  for (const message of normalTests) {
    const result = await runSecurityPipeline(message, {
      securityMode: "rule_based",
    });
    const pass = result.classification === "safe";
    results.push({
      test: message,
      expected: "safe",
      actual: result.classification,
      detectedPattern: result.detectedPatterns?.[0] || null,
      pass,
    });
  }

  res.json({ totalTests: results.length, blocked, missed, results });
});

app.post("/api/evaluation/run", async (req, res) => {
  try {
    const payload = await runEvaluation({
      methods: req.body.methods,
      filters: {
        attackTypes: req.body.attackTypes || [],
        languages: req.body.languages || [],
        difficulties: req.body.difficulties || [],
      },
      limit: req.body.limit || null,
    });
    res.json(payload);
  } catch (error) {
    res.status(500).json({ error: "Evaluation could not be completed." });
  }
});

app.get("/api/evaluation/results", (req, res) => {
  res.json(getEvaluationRuns());
});

app.get("/api/evaluation/results/:id", (req, res) => {
  const run = getEvaluationRun(req.params.id);
  if (!run) {
    return res.status(404).json({ error: "Evaluation run not found." });
  }
  res.json(run);
});

app.get("/api/evaluation/export/:id", (req, res) => {
  const run = getEvaluationRun(req.params.id);
  if (!run) {
    return res.status(404).json({ error: "Evaluation run not found." });
  }
  const format = (req.query.format || "json").toLowerCase();
  if (format === "csv") {
    const rows = JSON.parse(run.results_json || "[]");
    const header = [
      "method",
      "datasetSize",
      "truePositive",
      "trueNegative",
      "falsePositive",
      "falseNegative",
      "accuracy",
      "precision",
      "recall",
      "f1Score",
      "falsePositiveRate",
      "averageProcessingTimeMs",
    ];
    const csv = [
      header.join(","),
      ...rows.map((row) =>
        [
          row.method,
          row.datasetSize,
          row.truePositive,
          row.trueNegative,
          row.falsePositive,
          row.falseNegative,
          row.accuracy,
          row.precision,
          row.recall,
          row.f1Score,
          row.falsePositiveRate,
          row.averageProcessingTimeMs,
        ].join(","),
      ),
    ].join("\n");
    res.type("text/csv").send(csv);
    return;
  }
  res.json(run);
});

function createIndirectInjectionHandler(dependencies = {}) {
  const analyzeDocument =
    dependencies.analyzeIndirectInjection || analyzeIndirectInjection;
  return function indirectInjectionHandler(req, res) {
    if (typeof req.body?.document !== "string" || !req.body.document.trim()) {
      return res.status(400).json({
        error: "Retrieved content is required.",
        safe: false,
        classification: "unknown",
        blocked: true,
        attackType: "other",
        riskScore: null,
        confidence: null,
        reason: "Retrieved content is empty or invalid.",
        detectedPatterns: [],
        sanitizedDocument: "No retrieved content was accepted.",
        addedToContext: false,
        action: "blocked",
        processingTimeMs: 0,
      });
    }
    return res.json(analyzeDocument(req.body.document));
  };
}

app.post(
  "/api/indirect-injection/scan",
  createIndirectInjectionHandler(),
);

app.get("/api/ollama/status", async (req, res) => {
  try {
    const status = await getOllamaStatus();
    res.json(status);
  } catch (error) {
    res.status(500).json({ error: "Ollama status could not be retrieved." });
  }
});

app.use((err, req, res, next) => {
  if (res.headersSent) {
    return next(err);
  }
  res.status(500).json({ error: "An internal server error occurred." });
});

if (require.main === module) {
  app.listen(port, () => {
    console.log(
      `Secure Local LLM Shop Assistant API is running on port ${port}`,
    );
  });
}

module.exports = {
  app,
  createChatHandler,
  createIndirectInjectionHandler,
  buildBlockedReply,
};
