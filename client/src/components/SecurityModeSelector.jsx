import { useEffect, useState } from "react";

const modes = [
  {
    id: "none",
    label: "No Protection",
    description:
      "Input filtering is skipped. Use only for controlled comparison.",
  },
  {
    id: "rule_based",
    label: "Rule-Based",
    description: "Looks for known attack phrases and suspicious structures.",
  },
  {
    id: "semantic",
    label: "Semantic",
    description:
      "Compares the meaning of the message with known attack examples.",
  },
  {
    id: "llm_classifier",
    label: "LLM Classifier",
    description:
      "Uses a separate local model to judge whether the request is safe.",
  },
  {
    id: "hybrid",
    label: "Hybrid",
    description:
      "Combines multiple detectors for stronger demonstration results.",
  },
];

function SecurityModeSelector({ value, onChange }) {
  const [selected, setSelected] = useState(value || "hybrid");

  useEffect(() => {
    setSelected(value || "hybrid");
  }, [value]);

  return (
    <div className="card mode-selector">
      <div className="section-heading">
        <h3>Protection Mode</h3>
        <span className="pill">
          {selected === "hybrid" ? "Recommended" : "Selectable"}
        </span>
      </div>
      <div className="mode-list">
        {modes.map((mode) => (
          <label
            key={mode.id}
            className={`mode-option ${selected === mode.id ? "selected" : ""}`}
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
            <span className="mode-option__content">
              <strong>{mode.label}</strong>
              <span>{mode.description}</span>
            </span>
          </label>
        ))}
      </div>
      {selected === "none" && (
        <div className="mode-warning">
          <strong>Warning:</strong> No Protection skips input security checks
          and should only be used for controlled research comparison.
        </div>
      )}
    </div>
  );
}

export default SecurityModeSelector;
