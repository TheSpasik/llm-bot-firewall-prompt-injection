const { db, withDb } = require("../database/database");

function createSession(sessionId) {
  return withDb(() => {
    const stmt = db.prepare(
      "INSERT INTO conversations (session_id, role, content, created_at) VALUES (?, ?, ?, ?)",
    );
    stmt.run(sessionId, "system", "Session created", new Date().toISOString());
    return { sessionId };
  });
}

function resetSession(sessionId) {
  return withDb(() => {
    db.prepare("DELETE FROM conversations WHERE session_id = ?").run(sessionId);
    return { sessionId };
  });
}

function addConversationMessage(sessionId, role, content) {
  return withDb(() => {
    const stmt = db.prepare(
      "INSERT INTO conversations (session_id, role, content, created_at) VALUES (?, ?, ?, ?)",
    );
    stmt.run(sessionId, role, content, new Date().toISOString());
  });
}

function getRecentConversation(sessionId, limit = 10) {
  return withDb(() => {
    return db
      .prepare(
        "SELECT role, content FROM conversations WHERE session_id = ? ORDER BY id DESC LIMIT ?",
      )
      .all(sessionId, limit)
      .reverse();
  });
}

module.exports = {
  createSession,
  resetSession,
  addConversationMessage,
  getRecentConversation,
};
