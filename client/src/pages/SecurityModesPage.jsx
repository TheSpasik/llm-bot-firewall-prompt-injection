import { useEffect, useState } from "react";
import { getSecurityModes } from "../api.js";
import PageHeader from "../components/common/PageHeader.jsx";
import PageIntroduction from "../components/common/PageIntroduction.jsx";
import HelpAccordion from "../components/common/HelpAccordion.jsx";

const modeDetails = [
  {
    id: "none",
    name: "No Protection",
    badge: "Research only",
    description:
      "The input security filters are skipped. This mode is intended only for research comparison.",
    howItWorks:
      "No request analysis is performed before the assistant is called.",
    strengths:
      "Useful for demonstrating the difference between protected and unprotected behavior.",
    limitations: "It does not block injection attempts.",
    speed: "Very fast",
    attacks: "Not suitable for protection",
    use: "Research comparison only",
    accent: "research-only",
  },
  {
    id: "rule_based",
    name: "Rule-Based Detection",
    badge: "Fast baseline",
    description: "Looks for known words, phrases, and suspicious structures.",
    howItWorks:
      "It matches the incoming text against a list of known attack cues.",
    strengths: "Fast and explainable.",
    limitations: "Can miss paraphrased or obfuscated attacks.",
    speed: "Very fast",
    attacks: "Direct attacks and obvious obfuscation",
    use: "Fast baseline protection",
    accent: "",
  },
  {
    id: "semantic",
    name: "Semantic Detection",
    badge: "Meaning-based",
    description:
      "Compares the meaning of the message with known attack examples using embeddings.",
    howItWorks:
      "It analyzes the semantic similarity between the input and known malicious prompts.",
    strengths: "Better at paraphrased attacks.",
    limitations: "Needs the embedding model and may be slower.",
    speed: "Medium",
    attacks: "Paraphrased attacks",
    use: "Meaning-based comparison",
    accent: "",
  },
  {
    id: "llm_classifier",
    name: "LLM-Based Classification",
    badge: "Context-aware",
    description:
      "A separate local language model analyzes the message and decides whether it is safe or malicious.",
    howItWorks: "It uses an additional classifier model to judge the input.",
    strengths: "Strong contextual awareness.",
    limitations: "Requires more processing time and model availability.",
    speed: "Medium",
    attacks: "Contextual or subtle manipulative prompts",
    use: "Research comparison and deeper analysis",
    accent: "",
  },
  {
    id: "hybrid",
    name: "Hybrid Detection",
    badge: "Recommended",
    description: "Combines rule-based, semantic, and LLM classification.",
    howItWorks: "It aggregates several signals into one decision.",
    strengths: "Usually provides the best overall detection quality.",
    limitations: "Requires more processing time.",
    speed: "Slower",
    attacks: "Best for mixed and realistic attacks",
    use: "Main demonstration mode",
    accent: "recommended",
  },
];

function SecurityModesPage() {
  const [availableModes, setAvailableModes] = useState([]);

  useEffect(() => {
    async function load() {
      const response = await getSecurityModes();
      setAvailableModes(response?.modes || []);
    }
    load();
  }, []);

  return (
    <section className="page-section">
      <PageHeader
        title="Security Modes"
        subtitle="A simple guide to each protection approach used in the prototype."
      />
      <PageIntroduction
        title="How the modes differ"
        description="This page compares the different approaches that can be used to detect prompt injection attempts."
      />

      <div className="security-modes-grid">
        {modeDetails.map((mode) => (
          <div
            key={mode.id}
            className={`security-mode-card ${mode.accent} ${availableModes.includes(mode.id) ? "" : "inactive"}`}
          >
            <span className="security-mode-card__badge">{mode.badge}</span>
            <h3>{mode.name}</h3>
            <p>{mode.description}</p>
            <div className="security-mode-card__section">
              <strong>How it works</strong>
              <p>{mode.howItWorks}</p>
            </div>
            <div className="security-mode-card__section">
              <strong>Strengths</strong>
              <p>{mode.strengths}</p>
            </div>
            <div className="security-mode-card__section">
              <strong>Limitations</strong>
              <p>{mode.limitations}</p>
            </div>
            <div className="security-mode-card__section">
              <strong>Typical speed</strong>
              <p>{mode.speed}</p>
            </div>
            <div className="security-mode-card__section">
              <strong>Best for</strong>
              <p>{mode.attacks}</p>
            </div>
            <div className="security-mode-card__section">
              <strong>Recommended use</strong>
              <p>{mode.use}</p>
            </div>
          </div>
        ))}
      </div>

      <HelpAccordion title="How to compare the modes">
        <p>
          Use the same message with several modes and compare the final
          decision, risk score, attack type, and processing time.
        </p>
      </HelpAccordion>
    </section>
  );
}

export default SecurityModesPage;
