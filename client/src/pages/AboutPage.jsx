import PageHeader from "../components/common/PageHeader.jsx";

function AboutPage() {
  return (
    <section className="page-section">
      <PageHeader
        title="About the Project"
        subtitle="A local educational prototype for demonstrating prompt injection protection in a small store assistant."
      />
      <div className="status-card">
        <h3>Project title</h3>
        <p>Secure Local LLM Assistant with Prompt Injection Protection</p>
        <h3>Purpose</h3>
        <p>
          This educational project demonstrates how a local language model can
          be protected from direct, indirect, obfuscated, multilingual, and
          multi-turn prompt injection attacks.
        </p>
        <h3>Technology</h3>
        <ul className="plain-list">
          <li>React</li>
          <li>Node.js</li>
          <li>Express</li>
          <li>Ollama</li>
          <li>SQLite</li>
          <li>Local language models</li>
        </ul>
      </div>
    </section>
  );
}

export default AboutPage;
