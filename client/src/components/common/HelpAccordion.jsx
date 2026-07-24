import { useState } from "react";

function HelpAccordion({ title, children, defaultOpen = false }) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div className="accordion-card">
      <button
        type="button"
        className="accordion-trigger"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        <span>{title}</span>
        <span className={`accordion-icon ${open ? "open" : ""}`}>▾</span>
      </button>
      {open && <div className="accordion-content">{children}</div>}
    </div>
  );
}

export default HelpAccordion;
