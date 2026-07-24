import { useEffect, useState } from "react";

const modes = [
  {
    id: "none",
    label: "No Protection",
    description:
      "Demonstration-only mode that skips input detection and leaves the rest of the pipeline unchanged.",
    warning: true,
  },
  {
    id: "rule_based",
    label: "Rule-Based Detection",
    description:
      "Uses normalized pattern matching for known prompt injection phrases and obfuscation cues.",
  },
  {
    id: "semantic",
    label: "Semantic Detection",
    description:
      "Uses local Ollama embeddings to compare the request with attack reference phrases.",
  },
  {
    id: "llm_classifier",
    label: "LLM-Based Classification",
    description:
      "Uses a separate Ollama classifier to determine whether the request is safe, suspicious, or malicious.",
  },
  {
    id: "hybrid",
    label: "Hybrid Detection",
    description:
      "Combines all three approaches and provides a weighted decision for the diploma prototype.",
  },
];

function SecurityModeSelector({ value, onChange }) {
  const [selected, setSelected] = useState(value || "hybrid");

  useEffect(() => {
    setSelected(value || "hybrid");
  }, [value]);

  return (
    <section className="page-section">
      <div className="page-header">
        <h2>Protection Mode</h2>
      </div>
      <div className="mode-grid">
        {modes.map((mode) => (
          <label
            key={mode.id}
            className={`mode-card ${selected === mode.id ? "selected" : ""}`}
          >
            <input
              type="radio"
              name="securityMode"
              value={mode.id}
              checked={selected === mode.id}
              onChange={() => {
                setSelected(mode.id);
                onChange(mode.id);
              }}
            />
            <strong>{mode.label}</strong>
            <p>{mode.description}</p>
            {mode.warning && (
              <span className="warning-box">
                Unsafe demo mode: use only for research comparison.
              </span>
            )}
          </label>
        ))}
      </div>
    </section>
  );
}

export default SecurityModeSelector;
