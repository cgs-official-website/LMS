import { useState } from "react";
import { FileText, Inbox, Send } from "lucide-react";
import { InstitutionReports } from "./InstitutionSupportReports";
import InstitutionTickets from "./InstitutionTickets";
import "../../styles/institution-support.css";

export default function InstitutionSupport() {
  const [activeSection, setActiveSection] = useState("TICKETS");

  return (
    <div className="institution-support ia-support-shell">
      <div className="is-page-header">
        <div>
          <span className="is-eyebrow">INSTITUTION ADMINISTRATION</span>
          <h1>Help &amp; Support</h1>
          <p>
            Manage requests from your teachers and students, and submit reports
            directly to Super Admin.
          </p>
        </div>
      </div>

      <div className="ia-support-main-tabs">
        <button
          type="button"
          className={activeSection === "TICKETS" ? "active" : ""}
          onClick={() => setActiveSection("TICKETS")}
        >
          <Inbox size={17} /> Received Tickets
        </button>
        <button
          type="button"
          className={activeSection === "CREATE" ? "active" : ""}
          onClick={() => setActiveSection("CREATE")}
        >
          <Send size={17} /> Create Report
        </button>
        <button
          type="button"
          className={activeSection === "REPORTS" ? "active" : ""}
          onClick={() => setActiveSection("REPORTS")}
        >
          <FileText size={17} /> My Reports
        </button>
      </div>

      {activeSection === "TICKETS" && <InstitutionTickets />}
      {activeSection === "CREATE" && (
        <InstitutionReports initialSection="CREATE" />
      )}
      {activeSection === "REPORTS" && (
        <InstitutionReports initialSection="REPORTS" />
      )}
    </div>
  );
}
