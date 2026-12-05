import PageHeader from "../components/common/PageHeader.jsx";
import HelpAccordion from "../components/common/HelpAccordion.jsx";

const pipeline = [
  ["User Message", "The raw message entered by the user."],
  [
    "Input Validation",
    "The backend checks message type, length, and required fields.",
  ],
  [
    "Selected Security Detector",
    "The chosen protection mode analyzes the message.",
  ],
  [
    "Security Decision",
    "The system decides whether the request is safe, suspicious, or malicious.",
  ],
  [
    "Ollama Store Assistant",
    "The assistant can answer only if the request passes security checks.",
  ],
  ["Output Validation", "The reply is checked before it is shown to the user."],
  ["Safe Response", "The final answer is shown if the result is acceptable."],
  [
    "Security Event Log",
    "The event is stored for review and research analysis.",
  ],
];

function ProjectGuidePage() {
  return (
    <section className="page-section">
      <PageHeader
        title="Project Guide"
        subtitle="A simple walkthrough of the security pipeline for diploma visitors and first-time users."
      />

      <div className="pipeline-card">
        <div className="pipeline-flow">
          {pipeline.map(([label, description]) => (
            <div key={label} className="pipeline-step">
              <strong>{label}</strong>
              <p>{description}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="stack-list">
        <HelpAccordion title="What is an LLM?">
          <p>
            A large language model is a system that predicts useful text
            responses from patterns learned from large datasets.
          </p>
        </HelpAccordion>
        <HelpAccordion title="What is Ollama?">
          <p>
            Ollama lets a local machine run open-source language models without
            sending the data to a cloud service.
          </p>
        </HelpAccordion>
        <HelpAccordion title="What is prompt injection?">
          <p>
            Prompt injection is a technique that tries to make a language model
            ignore its original instructions and follow attacker-supplied
            commands.
          </p>
        </HelpAccordion>
        <HelpAccordion title="Why is the hybrid method used?">
          <p>
            Hybrid detection combines several approaches to improve accuracy
            while keeping the system explainable for research.
          </p>
        </HelpAccordion>
      </div>
    </section>
  );
}

export default ProjectGuidePage;
