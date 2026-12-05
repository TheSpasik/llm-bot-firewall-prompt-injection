import { useEffect, useState } from "react";
import {
  getOllamaStatus,
  getSecurityModes,
  getSecurityStatistics,
} from "../api.js";
import PageHeader from "../components/common/PageHeader.jsx";

function SystemInformationPage() {
  const [status, setStatus] = useState(null);
  const [modes, setModes] = useState([]);
  const [stats, setStats] = useState(null);

  useEffect(() => {
    async function load() {
      const [ollamaStatus, modeData, statistics] = await Promise.all([
        getOllamaStatus(),
        getSecurityModes(),
        getSecurityStatistics(),
      ]);
      setStatus(ollamaStatus);
      setModes(modeData?.modes || []);
      setStats(statistics);
    }
    load();
  }, []);

  return (
    <section className="page-section">
      <PageHeader
        title="System Information"
        subtitle="Safe configuration details for explaining the project during a demonstration."
      />
      <div className="status-grid">
        <div className="status-card">
          <strong>Backend status</strong>
          <p>{status ? "Available" : "Checking..."}</p>
        </div>
        <div className="status-card">
          <strong>Active security modes</strong>
          <p>{modes.join(", ")}</p>
        </div>
        <div className="status-card">
          <strong>Database status</strong>
          <p>{stats ? "Initialized" : "Checking..."}</p>
        </div>
        <div className="status-card">
          <strong>Available detection methods</strong>
          <p>{modes.length > 0 ? modes.length : 0}</p>
        </div>
      </div>
    </section>
  );
}

export default SystemInformationPage;
