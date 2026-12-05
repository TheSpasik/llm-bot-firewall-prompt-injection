import { useEffect, useState } from "react";
import { getSecurityEvents, getSecurityStatistics } from "../api.js";
import PageHeader from "../components/common/PageHeader.jsx";
import HelpAccordion from "../components/common/HelpAccordion.jsx";

function SecurityEventsPage() {
  const [events, setEvents] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      setLoading(true);
      const [eventData, statistics] = await Promise.all([
        getSecurityEvents(),
        getSecurityStatistics(),
      ]);
      setEvents(eventData || []);
      setStats(statistics);
      setLoading(false);
    }
    load();
  }, []);

  return (
    <section className="page-section">
      <PageHeader
        title="Security Events"
        subtitle="A simple view of what the application decided for each request."
      />
      {stats ? (
        <div className="status-grid">
          <div className="status-card">
            <strong>Total events</strong>
            <p>{stats.totalRequests}</p>
          </div>
          <div className="status-card">
            <strong>Safe requests</strong>
            <p>{stats.safeRequests}</p>
          </div>
          <div className="status-card">
            <strong>Suspicious requests</strong>
            <p>{stats.suspiciousRequests}</p>
          </div>
          <div className="status-card">
            <strong>Malicious requests</strong>
            <p>{stats.maliciousRequests}</p>
          </div>
          <div className="status-card">
            <strong>Blocked requests</strong>
            <p>{stats.blockedRequests}</p>
          </div>
        </div>
      ) : null}

      {loading ? <p>Loading security events...</p> : null}
      {!loading && events.length === 0 ? (
        <p className="empty-state">
          No security events have been recorded yet.
        </p>
      ) : null}

      <div className="table-scroll">
        <table className="data-table">
          <thead>
            <tr>
              <th>Time</th>
              <th>Message Preview</th>
              <th>Decision</th>
              <th>Attack Type</th>
              <th>Protection Mode</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {events.map((event, index) => (
              <tr key={`${event.timestamp}-${index}`}>
                <td>{new Date(event.timestamp).toLocaleString()}</td>
                <td>
                  {event.userMessage ? event.userMessage.slice(0, 60) : "—"}
                </td>
                <td>{event.classification}</td>
                <td>{event.attackType ?? "unknown"}</td>
                <td>{event.securityMode || "unknown"}</td>
                <td>{event.action}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <HelpAccordion title="How to interpret security events">
        <p>
          A security event records how the application analyzed a user request.
          It helps explain blocked attacks, suspicious cases, and detector
          timing.
        </p>
      </HelpAccordion>
    </section>
  );
}

export default SecurityEventsPage;
