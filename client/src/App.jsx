import { useMemo, useState } from "react";
import HomePage from "./pages/HomePage.jsx";
import QuickStartPage from "./pages/QuickStartPage.jsx";
import ProjectGuidePage from "./pages/ProjectGuidePage.jsx";
import ChatPage from "./pages/ChatPage.jsx";
import Products from "./components/Products.jsx";
import SecurityModesPage from "./pages/SecurityModesPage.jsx";
import AttackExamplesPage from "./pages/AttackExamplesPage.jsx";
import IndirectInjectionPage from "./pages/IndirectInjectionPage.jsx";
import SecurityEventsPage from "./pages/SecurityEventsPage.jsx";
import SecurityDashboard from "./components/SecurityDashboard.jsx";
import EvaluationPage from "./pages/EvaluationPage.jsx";
import ModelStatusPage from "./pages/ModelStatusPage.jsx";
import SystemInformationPage from "./pages/SystemInformationPage.jsx";
import AboutPage from "./pages/AboutPage.jsx";

const pages = [
  {
    id: "home",
    label: "Home",
    group: "Start",
    description: "Welcome and readiness",
  },
  {
    id: "quickstart",
    label: "Quick Start",
    group: "Start",
    description: "First steps",
  },
  {
    id: "guide",
    label: "Project Guide",
    group: "Start",
    description: "How the system works",
  },
  {
    id: "chat",
    label: "Secure Chat",
    group: "Chatbot",
    description: "Test safe and malicious prompts",
  },
  {
    id: "products",
    label: "Product Catalog",
    group: "Chatbot",
    description: "Browse store items",
  },
  {
    id: "modes",
    label: "Security Modes",
    group: "Chatbot",
    description: "Compare protection modes",
  },
  {
    id: "attacks",
    label: "Attack Examples",
    group: "Security Testing",
    description: "Study common attacks",
  },
  {
    id: "indirect",
    label: "Indirect Injection",
    group: "Security Testing",
    description: "Inspect hidden instructions",
  },
  {
    id: "events",
    label: "Security Events",
    group: "Security Testing",
    description: "Review decisions",
  },
  {
    id: "dashboard",
    label: "Security Dashboard",
    group: "Research",
    description: "View summaries",
  },
  {
    id: "evaluation",
    label: "Evaluation",
    group: "Research",
    description: "Compare detector quality",
  },
  {
    id: "status",
    label: "Model Status",
    group: "System",
    description: "Check Ollama availability",
  },
  {
    id: "system",
    label: "System Information",
    group: "System",
    description: "Safe configuration overview",
  },
  {
    id: "about",
    label: "About the Project",
    group: "System",
    description: "Project overview",
  },
];

function App() {
  const [activePage, setActivePage] = useState("home");
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const groupedPages = useMemo(() => {
    return pages.reduce((acc, page) => {
      if (!acc[page.group]) acc[page.group] = [];
      acc[page.group].push(page);
      return acc;
    }, {});
  }, []);

  function renderContent() {
    switch (activePage) {
      case "quickstart":
        return (
          <QuickStartPage
            onNavigate={setActivePage}
            onCopyExample={() => setActivePage("chat")}
          />
        );
      case "guide":
        return <ProjectGuidePage />;
      case "chat":
        return <ChatPage />;
      case "products":
        return <Products />;
      case "modes":
        return <SecurityModesPage />;
      case "attacks":
        return <AttackExamplesPage onNavigate={setActivePage} />;
      case "indirect":
        return <IndirectInjectionPage />;
      case "events":
        return <SecurityEventsPage />;
      case "dashboard":
        return <SecurityDashboard />;
      case "evaluation":
        return <EvaluationPage />;
      case "status":
        return <ModelStatusPage />;
      case "system":
        return <SystemInformationPage />;
      case "about":
        return <AboutPage />;
      default:
        return <HomePage onNavigate={setActivePage} />;
    }
  }

  return (
    <div className="app-shell">
      <header className="app-header">
        <div>
          <h1>Secure Local LLM Assistant</h1>
          <p>
            An educational platform for demonstrating how prompt injection
            attacks can be detected and blocked before they reach a local
            language model.
          </p>
        </div>
        <button
          className="mobile-toggle"
          onClick={() => setMobileNavOpen((value) => !value)}
        >
          {mobileNavOpen ? "Hide Menu" : "Show Menu"}
        </button>
      </header>

      <div className="layout-grid">
        <aside className={`sidebar ${mobileNavOpen ? "open" : ""}`}>
          {Object.entries(groupedPages).map(([group, items]) => (
            <div key={group} className="nav-group">
              <h3>{group}</h3>
              {items.map((page) => (
                <button
                  key={page.id}
                  className={
                    activePage === page.id ? "nav-button active" : "nav-button"
                  }
                  onClick={() => {
                    setActivePage(page.id);
                    setMobileNavOpen(false);
                  }}
                >
                  <span>{page.label}</span>
                  <small>{page.description}</small>
                </button>
              ))}
            </div>
          ))}
        </aside>

        <main className="app-content">
          <div className="breadcrumbs">
            <button
              type="button"
              className="breadcrumb-link"
              onClick={() => setActivePage("home")}
            >
              Home
            </button>
            <span>›</span>
            <span>
              {pages.find((page) => page.id === activePage)?.label || "Home"}
            </span>
          </div>
          {renderContent()}
        </main>
      </div>

    </div>
  );
}

export default App;
