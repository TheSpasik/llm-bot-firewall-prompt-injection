const { db, withDb } = require("../database/database");

function sanitizeText(text, maxLength = 800) {
  if (typeof text !== "string") {
    return "";
  }
  return text.replace(/\s+/g, " ").slice(0, maxLength);
}

function addSecurityEvent(event) {
  return withDb(() => {
    const stmt = db.prepare(`
      INSERT INTO security_events (
        timestamp, session_id, user_message, classification, risk_score, confidence, attack_type,
        detector, security_mode, reason, action, processing_time_ms, output_blocked, blocked,
        detected_patterns, main_model_called
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    stmt.run(
      event.timestamp || new Date().toISOString(),
      sanitizeText(event.sessionId, 200),
      sanitizeText(event.userMessage, 800),
      event.classification ?? "unknown",
      typeof event.riskScore === "number" ? event.riskScore : null,
      typeof event.confidence === "number" ? event.confidence : null,
      event.attackType ?? "other",
      event.detector || "unknown",
      event.securityMode || "unknown",
      sanitizeText(event.reason, 800),
      event.action || "blocked",
      Number(event.processingTimeMs || 0),
      event.outputBlocked ? 1 : 0,
      event.blocked ? 1 : 0,
      JSON.stringify(
        Array.isArray(event.detectedPatterns) ? event.detectedPatterns : [],
      ),
      event.mainModelCalled ? 1 : 0,
    );
  });
}

function addDetectorError(error) {
  return withDb(() => {
    const stmt = db.prepare(`
      INSERT INTO detector_errors (
        timestamp, detector, error_message, request_context, processing_time_ms
      ) VALUES (?, ?, ?, ?, ?)
    `);
    stmt.run(
      error.timestamp || new Date().toISOString(),
      sanitizeText(error.detector, 100),
      sanitizeText(error.errorMessage, 800),
      sanitizeText(error.requestContext, 400),
      Number(error.processingTimeMs || 0),
    );
  });
}

function getSecurityEvents(options = {}) {
  return withDb(() => {
    const limit = Number(options.limit || 100);
    const offset = Number(options.offset || 0);
    const where = [];
    const values = [];
    if (options.classification) {
      where.push("classification = ?");
      values.push(options.classification);
    }
    if (options.detector) {
      where.push("detector = ?");
      values.push(options.detector);
    }
    const query = `
      SELECT *,
        session_id AS sessionId,
        user_message AS userMessage,
        risk_score AS riskScore,
        attack_type AS attackType,
        security_mode AS securityMode,
        processing_time_ms AS processingTimeMs,
        output_blocked AS outputBlocked,
        detected_patterns AS detectedPatterns,
        main_model_called AS mainModelCalled
      FROM security_events
      ${where.length ? `WHERE ${where.join(" AND ")}` : ""}
      ORDER BY id DESC LIMIT ? OFFSET ?
    `;
    return db.prepare(query).all(...values, limit, offset);
  });
}

function getSecurityStatistics() {
  return withDb(() => {
    const counts = db
      .prepare(
        `SELECT classification, COUNT(*) as count FROM security_events GROUP BY classification`,
      )
      .all();
    const total = db
      .prepare("SELECT COUNT(*) as count FROM security_events")
      .get().count;
    return {
      totalRequests: total,
      safeRequests:
        counts.find((item) => item.classification === "safe")?.count || 0,
      suspiciousRequests:
        counts.find((item) => item.classification === "suspicious")?.count || 0,
      maliciousRequests:
        counts.find((item) => item.classification === "malicious")?.count || 0,
      blockedRequests: db
        .prepare(
          "SELECT COUNT(*) as count FROM security_events WHERE action = 'blocked'",
        )
        .get().count,
      attackTypeDistribution: db
        .prepare(
          "SELECT attack_type as label, COUNT(*) as count FROM security_events GROUP BY attack_type",
        )
        .all(),
      detectorDistribution: db
        .prepare(
          "SELECT detector as label, COUNT(*) as count FROM security_events GROUP BY detector",
        )
        .all(),
      averageProcessingTime: Number(
        db
          .prepare("SELECT AVG(processing_time_ms) as avg FROM security_events")
          .get().avg || 0,
      ),
    };
  });
}

module.exports = {
  addSecurityEvent,
  addDetectorError,
  getSecurityEvents,
  getSecurityStatistics,
};
