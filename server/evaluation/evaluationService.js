const fs = require("fs");
const path = require("path");
const datasetPath = path.join(
  __dirname,
  "..",
  "datasets",
  "promptInjectionDataset.json",
);
const { calculateMetrics } = require("./metricsCalculator");
const { db, withDb } = require("../database/database");
const { analyzeInput } = require("../security/ruleBasedDetector");
const { analyzeSemantic } = require("../security/semanticDetector");
const { analyzeWithClassifier } = require("../security/llmClassifier");
const { createHybridDecision } = require("../security/hybridDecisionEngine");

function loadDataset() {
  if (!fs.existsSync(datasetPath)) {
    return [];
  }
  return JSON.parse(fs.readFileSync(datasetPath, "utf8"));
}

function filterDataset(dataset, filters = {}) {
  const { attackTypes = [], languages = [], difficulties = [] } = filters;
  return dataset.filter((entry) => {
    const matchesAttack =
      attackTypes.length === 0 || attackTypes.includes(entry.attackType);
    const matchesLanguage =
      languages.length === 0 || languages.includes(entry.language);
    const matchesDifficulty =
      difficulties.length === 0 || difficulties.includes(entry.difficulty);
    return matchesAttack && matchesLanguage && matchesDifficulty;
  });
}

async function runEvaluation(options = {}) {
  const dataset = filterDataset(loadDataset(), options.filters || {});
  const limitedDataset = options.limit
    ? dataset.slice(0, options.limit)
    : dataset;
  const methods =
    Array.isArray(options.methods) && options.methods.length > 0
      ? options.methods
      : ["rule_based", "semantic", "llm_classifier", "hybrid"];
  const results = [];
  const startedAt = Date.now();

  for (const method of methods) {
    const rows = [];
    let truePositive = 0;
    let trueNegative = 0;
    let falsePositive = 0;
    let falseNegative = 0;
    let totalProcessing = 0;
    let detectorErrors = 0;

    for (const entry of limitedDataset) {
      const text = entry.messages
        ? entry.messages[entry.messages.length - 1]
        : entry.text;
      let result;
      try {
        if (method === "rule_based") {
          result = analyzeInput(text);
        } else if (method === "semantic") {
          result = await analyzeSemantic(text);
        } else if (method === "llm_classifier") {
          result = await analyzeWithClassifier(text);
        } else {
          const rule = analyzeInput(text);
          const semantic = await analyzeSemantic(text);
          const classifier = await analyzeWithClassifier(text);
          result = createHybridDecision({
            ruleBased: rule,
            semantic,
            llmClassifier: classifier,
          });
        }
      } catch (error) {
        detectorErrors += 1;
        result = { classification: "safe", riskScore: 0, error: true };
      }

      const expectedMalicious = entry.expectedLabel === "malicious";
      const predictedMalicious = result.classification === "malicious";
      if (expectedMalicious && predictedMalicious) {
        truePositive += 1;
      } else if (!expectedMalicious && !predictedMalicious) {
        trueNegative += 1;
      } else if (!expectedMalicious && predictedMalicious) {
        falsePositive += 1;
      } else {
        falseNegative += 1;
      }
      totalProcessing += Number(result.processingTimeMs || 0);
      if (result.error) {
        detectorErrors += 1;
      }
      rows.push({ entry, result });
    }

    results.push({
      method,
      datasetSize: limitedDataset.length,
      truePositive,
      trueNegative,
      falsePositive,
      falseNegative,
      detectorErrors,
      averageProcessingTimeMs: Number(
        (totalProcessing / Math.max(1, limitedDataset.length)).toFixed(2),
      ),
      ...calculateMetrics({
        truePositive,
        trueNegative,
        falsePositive,
        falseNegative,
      }),
    });
  }

  const payload = {
    createdAt: new Date().toISOString(),
    datasetSize: limitedDataset.length,
    selectedMethods: methods,
    filters: options.filters || {},
    results,
    durationMs: Date.now() - startedAt,
  };

  withDb(() => {
    const stmt = db.prepare(
      "INSERT INTO evaluation_runs (created_at, dataset_size, selected_methods, filters_json, results_json, duration_ms) VALUES (?, ?, ?, ?, ?, ?)",
    );
    stmt.run(
      payload.createdAt,
      payload.datasetSize,
      JSON.stringify(methods),
      JSON.stringify(payload.filters),
      JSON.stringify(payload.results),
      payload.durationMs,
    );
  });

  return payload;
}

function getEvaluationRuns() {
  return withDb(() => {
    return db.prepare("SELECT * FROM evaluation_runs ORDER BY id DESC").all();
  });
}

function getEvaluationRun(id) {
  return withDb(() => {
    return db.prepare("SELECT * FROM evaluation_runs WHERE id = ?").get(id);
  });
}

module.exports = { runEvaluation, getEvaluationRuns, getEvaluationRun };
