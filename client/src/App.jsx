import { useState } from "react";
import Chat from "./components/Chat.jsx";
import Products from "./components/Products.jsx";
import SecurityLogs from "./components/SecurityLogs.jsx";
import AttackTester from "./components/AttackTester.jsx";
import OllamaStatus from "./components/OllamaStatus.jsx";
import SecurityDashboard from "./components/SecurityDashboard.jsx";
import EvaluationPage from "./components/EvaluationPage.jsx";
import IndirectInjectionDemo from "./components/IndirectInjectionDemo.jsx";

const pages = [
  { id: "chat", label: "Chat" },
  { id: "products", label: "Products" },
  { id: "dashboard", label: "Dashboard" },
  { id: "logs", label: "Security Logs" },
  { id: "attacks", label: "Attack Tester" },
  { id: "evaluation", label: "Evaluation" },
  { id: "indirect", label: "Indirect Demo" },
  { id: "status", label: "Ollama Status" },
];

function App() {
  const [activePage, setActivePage] = useState("chat");

  function renderContent() {
    switch (activePage) {
      case "products":
        return <Products />;
      case "dashboard":
        return <SecurityDashboard />;
      case "logs":
        return <SecurityLogs />;
      case "attacks":
        return <AttackTester />;
      case "evaluation":
        return <EvaluationPage />;
      case "indirect":
        return <IndirectInjectionDemo />;
      case "status":
        return <OllamaStatus />;
      default:
        return <Chat />;
    }
  }

  return (
    <div className="app-shell">
      <header className="app-header">
        <div>
          <h1>Secure Local LLM Shop Assistant</h1>
          <p>
            Experimental cybersecurity prototype for prompt injection detection
            and evaluation.
          </p>
        </div>
      </header>

      <nav className="app-nav">
        {pages.map((page) => (
          <button
            key={page.id}
            className={
              activePage === page.id ? "nav-button active" : "nav-button"
            }
            onClick={() => setActivePage(page.id)}
          >
            {page.label}
          </button>
        ))}
      </nav>

      <main className="app-content">{renderContent()}</main>

      <footer className="app-footer">
        <span>
          Diploma prototype demo: secure local LLM chatbot for an electronics
          store.
        </span>
      </footer>
    </div>
  );
}

export default App;
