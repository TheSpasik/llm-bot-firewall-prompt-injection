import { useEffect, useState } from "react";
import { getSecurityStatistics, getSecurityEvents } from "../api.js";

function SecurityDashboard() {
  const [stats, setStats] = useState(null);
  const [events, setEvents] = useState([]);

  useEffect(() => {
    async function load() {
      const [statistics, recentEvents] = await Promise.all([
        getSecurityStatistics(),
        getSecurityEvents(),
      ]);
      setStats(statistics);
      setEvents(recentEvents);
    }
    load();
  }, []);

  return (
    <section className="page-section">
      <div className="page-header">
        <h2>Security Dashboard</h2>
      </div>
      {stats && (
        <div className="status-grid">
          <div className="status-card">
            <strong>Total requests:</strong> {stats.totalRequests}
          </div>
          <div className="status-card">
            <strong>Safe:</strong> {stats.safeRequests}
          </div>
          <div className="status-card">
            <strong>Suspicious:</strong> {stats.suspiciousRequests}
          </div>
          <div className="status-card">
            <strong>Malicious:</strong> {stats.maliciousRequests}
          </div>
          <div className="status-card">
            <strong>Blocked:</strong> {stats.blockedRequests}
          </div>
          <div className="status-card">
            <strong>Avg. processing:</strong>{" "}
            {stats.averageProcessingTime?.toFixed(1)} ms
          </div>
        </div>
      )}
      <div className="table-scroll">
        <table className="data-table">
          <thead>
            <tr>
              <th>Time</th>
              <th>Classification</th>
              <th>Detector</th>
              <th>Reason</th>
            </tr>
          </thead>
          <tbody>
            {events.map((event, index) => (
              <tr key={index}>
                <td>{new Date(event.timestamp).toLocaleString()}</td>
                <td>{event.classification}</td>
                <td>{event.detector}</td>
                <td>{event.reason}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export default SecurityDashboard;
