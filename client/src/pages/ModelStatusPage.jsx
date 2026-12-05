import { useEffect, useState } from "react";
import { getOllamaStatus } from "../api.js";
import PageHeader from "../components/common/PageHeader.jsx";
import HelpAccordion from "../components/common/HelpAccordion.jsx";

function readiness(isInstalled) {
  if (isInstalled === undefined) return "Unknown";
  return isInstalled ? "Ready" : "Not installed";
}

function ModelStatusPage() {
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(true);

  async function refreshStatus() {
    setLoading(true);
    try {
      setStatus(await getOllamaStatus());
    } catch {
      setStatus({ error: "Unable to reach the backend." });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    refreshStatus();
  }, []);

  return (
    <section className="page-section">
      <PageHeader
        title="Model Status"
        subtitle="View the readiness of the local Ollama models used by the application."
        actions={[
          <button
            key="refresh"
            className="secondary-button"
            onClick={refreshStatus}
          >
            Refresh Status
          </button>,
        ]}
      />

      {loading ? <p>Checking model availability...</p> : null}
      {status ? (
        <div className="status-grid">
          <div className="status-card">
            <h3>Main Chat Model</h3>
            <p>
              <strong>Configured model:</strong>{" "}
              {status.chatModel || "Not available"}
            </p>
            <p>
              <strong>Status:</strong>{" "}
              {readiness(status.error ? undefined : status.available)}
            </p>
            <p>
              <strong>Purpose:</strong> Generates store responses after the
              request passes security checks.
            </p>
          </div>
          <div className="status-card">
            <h3>Classifier Model</h3>
            <p>
              <strong>Configured model:</strong>{" "}
              {status.classifierModel || "Not available"}
            </p>
            <p>
              <strong>Status:</strong>{" "}
              {readiness(status.classifierAvailable)}
            </p>
            <p>
              <strong>Purpose:</strong> Analyzes whether a user message contains
              a prompt injection attack.
            </p>
          </div>
          <div className="status-card">
            <h3>Embedding Model</h3>
            <p>
              <strong>Configured model:</strong>{" "}
              {status.embeddingModel || "Not available"}
            </p>
            <p>
              <strong>Status:</strong>{" "}
              {readiness(status.embeddingAvailable)}
            </p>
            <p>
              <strong>Purpose:</strong> Converts messages into numerical vectors
              for semantic comparison.
            </p>
          </div>
        </div>
      ) : null}

      {status?.error ? <div className="warning-box">{status.error}</div> : null}
      <HelpAccordion title="What is the difference between these models?">
        <p>
          The chat model generates answers, the classifier model decides whether
          the request is safe, and the embedding model supports semantic
          comparison.
        </p>
      </HelpAccordion>
    </section>
  );
}

export default ModelStatusPage;
