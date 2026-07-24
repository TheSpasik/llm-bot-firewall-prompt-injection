import { useEffect, useState } from "react";
import { runEvaluation, getEvaluationResults } from "../api.js";

function EvaluationPage() {
  const [methods, setMethods] = useState([
    "rule_based",
    "semantic",
    "llm_classifier",
    "hybrid",
  ]);
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    async function load() {
      const data = await getEvaluationResults();
      setResults(data || []);
    }
    load();
  }, []);

  async function handleRun() {
    setLoading(true);
    setMessage("Running evaluation...");
    const payload = await runEvaluation({ methods });
    setMessage(`Completed ${payload.results?.length || 0} method evaluations.`);
    const data = await getEvaluationResults();
    setResults(data || []);
    setLoading(false);
  }

  return (
    <section className="page-section">
      <div className="page-header">
        <h2>Evaluation</h2>
        <button
          onClick={handleRun}
          className="primary-button"
          disabled={loading}
        >
          {loading ? "Running..." : "Run evaluation"}
        </button>
      </div>
      <p>
        Select the methods to evaluate and compare the metrics returned by the
        backend.
      </p>
      <div className="status-grid">
        {["rule_based", "semantic", "llm_classifier", "hybrid"].map(
          (method) => (
            <label key={method} className="chip">
              <input
                type="checkbox"
                checked={methods.includes(method)}
                onChange={() =>
                  setMethods((prev) =>
                    prev.includes(method)
                      ? prev.filter((item) => item !== method)
                      : [...prev, method],
                  )
                }
              />
              {method}
            </label>
          ),
        )}
      </div>
      {message && <div className="note-box">{message}</div>}
      <div className="table-scroll">
        <table className="data-table">
          <thead>
            <tr>
              <th>Method</th>
              <th>Accuracy</th>
              <th>Precision</th>
              <th>Recall</th>
              <th>F1</th>
              <th>FPR</th>
              <th>Avg latency</th>
            </tr>
          </thead>
          <tbody>
            {results.map((run) => {
              const payload = JSON.parse(run.results_json || "[]");
              return payload.map((row) => (
                <tr key={`${run.id}-${row.method}`}>
                  <td>{row.method}</td>
                  <td>{row.accuracy}</td>
                  <td>{row.precision}</td>
                  <td>{row.recall}</td>
                  <td>{row.f1Score}</td>
                  <td>{row.falsePositiveRate}</td>
                  <td>{row.averageProcessingTimeMs} ms</td>
                </tr>
              ));
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export default EvaluationPage;
