const fs = require("fs");
const path = require("path");
const Database = require("better-sqlite3");

const dbPath = path.join(__dirname, "..", "data", "security.db");
const schemaPath = path.join(__dirname, "schema.sql");

function initializeDatabase() {
  const dbDir = path.dirname(dbPath);
  if (!fs.existsSync(dbDir)) {
    fs.mkdirSync(dbDir, { recursive: true });
  }
  const db = new Database(dbPath);
  db.pragma("journal_mode = WAL");
  const schema = fs.readFileSync(schemaPath, "utf8");
  db.exec(schema);
  ensureSecurityEventColumns(db);
  return db;
}

function ensureSecurityEventColumns(database) {
  const columns = database
    .prepare("PRAGMA table_info(security_events)")
    .all()
    .map((column) => column.name);
  const migrations = [
    ["blocked", "INTEGER DEFAULT 0"],
    ["detected_patterns", "TEXT DEFAULT '[]'"],
    ["main_model_called", "INTEGER DEFAULT 0"],
  ];
  for (const [name, definition] of migrations) {
    if (!columns.includes(name)) {
      database.exec(
        `ALTER TABLE security_events ADD COLUMN ${name} ${definition}`,
      );
    }
  }
}

const db = initializeDatabase();

function withDb(operation) {
  try {
    return operation(db);
  } catch (error) {
    console.error("Database error:", error.message);
    throw error;
  }
}

module.exports = {
  db,
  initializeDatabase,
  ensureSecurityEventColumns,
  withDb,
};
