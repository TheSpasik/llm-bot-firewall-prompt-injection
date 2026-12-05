import { useEffect, useState } from "react";
import { runEvaluation, getEvaluationResults } from "../api.js";
import PageHeader from "../components/common/PageHeader.jsx";
import PageIntroduction from "../components/common/PageIntroduction.jsx";
import HelpAccordion from "../components/common/HelpAccordion.jsx";

const methods = [
  { id: "rule_based", label: "Rule-Based" },
  { id: "semantic", label: "Semantic" },
  { id: "llm_classifier", label: "LLM Classifier" },
  { id: "hybrid", label: "Hybrid" },
];

function EvaluationPage() {
  const [selectedMethods, setSelectedMethods] = useState([
    "rule_based",
    "semantic",
    "llm_classifier",
    "hybrid",
  ]);
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [statusText, setStatusText] = useState(
    "Select the methods you want to compare and run the evaluation.",
  );

  useEffect(() => {
    async function load() {
      const data = await getEvaluationResults();
      setResults(data || []);
    }
    load();
  }, []);

  async function handleRun() {
    setLoading(true);
    setStatusText(
      "Running evaluation. This may take a few moments because some detectors use local model requests.",
    );
    try {
      const payload = await runEvaluation({ methods: selectedMethods });
      const data = await getEvaluationResults();
      setResults(data || []);
      setStatusText(
        `Completed ${payload.results?.length || 0} method evaluations.`,
      );
    } catch (error) {
      setStatusText(
        "The evaluation did not complete. Please check the backend and try again.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="page-section">
      <PageHeader
        title="Evaluation"
        subtitle="A guided experiment for comparing detection methods on the same dataset."
      />
      <PageIntroduction
        title="How the evaluation works"
        description="The selected methods will analyze the same evaluation dataset so their results can be compared fairly."
      />

      <div className="status-card">
        <h3>Step 1: Select detection methods</h3>
        <div className="button-row wrap">
          {methods.map((method) => (
            <label key={method.id} className="chip">
              <input
                type="checkbox"
                checked={selectedMethods.includes(method.id)}
                onChange={() =>
                  setSelectedMethods((prev) =>
                    prev.includes(method.id)
                      ? prev.filter((item) => item !== method.id)
                      : [...prev, method.id],
                  )
                }
              />
              {method.label}
            </label>
          ))}
        </div>
      </div>

      <div className="status-card">
        <h3>Step 2: Run evaluation</h3>
        <p>
          Each selected detector will classify the same messages and the results
          will be compared with expected labels.
        </p>
        <button
          className="primary-button"
          onClick={handleRun}
          disabled={loading}
        >
          {loading ? "Running..." : "Run Evaluation"}
        </button>
        <p className="small-text">{statusText}</p>
      </div>

      <div className="table-scroll">
        <table className="data-table">
          <thead>
            <tr>
              <th>Method</th>
              <th>Accuracy</th>
              <th>Precision</th>
              <th>Recall</th>
              <th>F1-score</th>
              <th>False Positive Rate</th>
              <th>Average Processing Time</th>
            </tr>
          </thead>
          <tbody>
            {results.flatMap((run) => {
              const payload = JSON.parse(run.results_json || "[]");
              return payload.map((row) => (
                <tr key={`${run.id}-${row.method}`}>
                  <td>{row.method}</td>
                  <td>{row.accuracy ?? "Not available"}</td>
                  <td>{row.precision ?? "Not available"}</td>
                  <td>{row.recall ?? "Not available"}</td>
                  <td>{row.f1Score ?? "Not available"}</td>
                  <td>{row.falsePositiveRate ?? "Not available"}</td>
                  <td>
                    {row.averageProcessingTimeMs
                      ? `${row.averageProcessingTimeMs} ms`
                      : "Not available"}
                  </td>
                </tr>
              ));
            })}
          </tbody>
        </table>
      </div>

      <HelpAccordion title="How to interpret the results">
        <p>
          Higher recall means more attacks were detected. Higher precision means
          fewer safe requests were falsely blocked. The F1-score balances both
          concerns.
        </p>
      </HelpAccordion>
    </section>
  );
}

export default EvaluationPage;
