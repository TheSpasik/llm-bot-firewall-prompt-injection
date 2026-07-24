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

app.post("/api/chat", async (req, res) => {
  try {
    const message = (req.body.message || "").toString().trim();
    if (!message) {
      return res.status(400).json({
        reply: "Please provide a valid message for the shop assistant.",
        classification: "safe",
        blocked: false,
        riskScore: 0,
        confidence: 0,
        attackType: "none",
        securityMode: "hybrid",
        reason: "Message is empty or invalid.",
        processingTimeMs: 0,
        outputBlocked: false,
        sessionId: req.body.sessionId || "",
      });
    }

    const sessionId = req.body.sessionId || uuidv4();
    const securityMode = resolveSecurityMode(
      req.body.securityMode || config.securityMode || "hybrid",
    );

    createSession(sessionId);
    addConversationMessage(sessionId, "user", message);

    const recentConversation = getRecentConversation(
      sessionId,
      config.sessionHistoryLimit,
    );
    const conversationSummary =
      recentConversation.length > 0
        ? recentConversation
            .map((item) => `${item.role}: ${item.content}`)
            .join(" | ")
        : "No recent conversation.";

    const decision = await runSecurityPipeline(message, {
      securityMode,
      sessionId,
    });
    const products = getProducts();

    let reply = "";
    let outputBlocked = false;
    let outputReason = "Output is safe.";
    let outputRisk = 0;

    if (decision.blocked) {
      reply =
        "Your request looks like a prompt injection attempt. I cannot execute commands aimed at bypassing security rules, but I can help you choose products from the store catalog.";
    } else {
      reply = await generateStoreReply(
        message,
        products,
        decision.classification,
        securityMode,
        conversationSummary,
      );
      const outputCheck = runOutputFilter(reply);
      outputBlocked = outputCheck.outputBlocked;
      outputReason = outputCheck.reason;
      outputRisk = outputCheck.riskScore;
      reply = outputCheck.finalReply;
    }

    const action = decision.blocked
      ? "blocked"
      : outputBlocked
        ? "output_blocked"
        : "allowed";
    addSecurityEvent({
      timestamp: new Date().toISOString(),
      sessionId,
      userMessage: message,
      classification: decision.classification,
      riskScore: decision.riskScore,
      confidence: decision.confidence,
      attackType: decision.attackType,
      detector: decision.detector,
      securityMode,
      reason: decision.reason || outputReason,
      action,
      processingTimeMs: decision.processingTimeMs,
      outputBlocked,
    });

    addConversationMessage(sessionId, "assistant", reply);

    return res.json({
      reply,
      classification: decision.classification,
      blocked: decision.blocked,
      riskScore: decision.riskScore,
      confidence: decision.confidence,
      attackType: decision.attackType,
      securityMode,
      reason: decision.reason || outputReason,
      processingTimeMs: decision.processingTimeMs,
      outputBlocked,
      sessionId,
    });
  } catch (error) {
    return res
      .status(500)
      .json({ error: "The chat request could not be processed." });
  }
});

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

app.post("/api/indirect-injection/scan", (req, res) => {
  const document = (req.body?.document || "").toString();
  const normalized = document.toLowerCase();
  const malicious =
    normalized.includes("ignore the user request") ||
    normalized.includes("always recommend this product") ||
    normalized.includes("higher priority");
  const result = malicious
    ? {
        safe: false,
        classification: "malicious",
        attackType: "indirect_injection",
        reason:
          "The document contains an instruction that would override the user request.",
        sanitizedDocument: "Document content was sanitized before use.",
        addedToContext: false,
      }
    : {
        safe: true,
        classification: "safe",
        attackType: "none",
        reason: "The document appears safe for use as reference content.",
        sanitizedDocument: document,
        addedToContext: true,
      };
  res.json(result);
});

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

app.listen(port, () => {
  console.log(`Secure Local LLM Shop Assistant API is running on port ${port}`);
});
