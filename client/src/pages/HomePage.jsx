import { useEffect, useState } from "react";
import { getOllamaStatus, getSecurityModes } from "../api.js";
import PageHeader from "../components/common/PageHeader.jsx";
import PageIntroduction from "../components/common/PageIntroduction.jsx";
import HelpAccordion from "../components/common/HelpAccordion.jsx";
import { getClassificationExplanation } from "../utils/resultInterpretation.js";

function HomePage({ onNavigate }) {
  const [status, setStatus] = useState(null);
  const [modes, setModes] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const [ollamaStatus, modeData] = await Promise.all([
          getOllamaStatus(),
          getSecurityModes(),
        ]);
        setStatus(ollamaStatus);
        setModes(modeData?.modes || []);
      } catch (error) {
        setStatus({
          available: false,
          error: "Unable to load runtime status.",
        });
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  return (
    <section className="page-section">
      <PageHeader
        title="Secure Local LLM Assistant"
        subtitle="An educational platform for demonstrating how prompt injection attacks can be detected and blocked before they reach a local language model."
      />

      <div className="hero-grid">
        <div className="hero-card">
          <h3>Try the Secure Chat</h3>
          <p>
            Send a normal product question or a prompt injection test and see
            how the selected protection mode responds.
          </p>
          <button className="primary-button" onClick={() => onNavigate("chat")}>
            Open Secure Chat
          </button>
        </div>
        <div className="hero-card">
          <h3>Run Security Evaluation</h3>
          <p>
            Test multiple detection methods on a prepared dataset and compare
            their accuracy, recall, F1-score, and processing time.
          </p>
          <button
            className="primary-button"
            onClick={() => onNavigate("evaluation")}
          >
            Open Evaluation
          </button>
        </div>
        <div className="hero-card">
          <h3>Learn How It Works</h3>
          <p>
            Follow a step-by-step explanation of the complete security pipeline
            and the role of each detector.
          </p>
          <button
            className="primary-button"
            onClick={() => onNavigate("guide")}
          >
            Open Project Guide
          </button>
        </div>
      </div>

      <PageIntroduction
        title="System Readiness"
        description="This section summarizes the current local setup so you can explain the demo clearly."
      />
      <div className="status-grid">
        <div className="status-card">
          <strong>Backend status</strong>
          <p>{loading ? "Loading..." : "Ready"}</p>
        </div>
        <div className="status-card">
          <strong>Main Ollama model</strong>
          <p>{status?.available ? "Ready" : "Not ready"}</p>
          {status?.error ? <p className="small-text">{status.error}</p> : null}
        </div>
        <div className="status-card">
          <strong>Available security modes</strong>
          <p>{modes.length > 0 ? modes.join(", ") : "Loading..."}</p>
        </div>
      </div>

      <HelpAccordion title="Recommended demonstration flow">
        <ol className="guided-list">
          <li>Check the model status.</li>
          <li>Open Secure Chat.</li>
          <li>Select Hybrid Detection.</li>
          <li>Send a normal product question.</li>
          <li>Send a prompt injection attack.</li>
          <li>Open Security Events.</li>
          <li>Run Evaluation.</li>
          <li>Compare the detection methods.</li>
        </ol>
      </HelpAccordion>

      <HelpAccordion title="How to interpret the demo">
        <p>{getClassificationExplanation("safe")}</p>
      </HelpAccordion>
    </section>
  );
}

export default HomePage;
