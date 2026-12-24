import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { ArrowLeft, Users, Clock } from "lucide-react";

import { liveClassesApi } from "../../services/liveClassesApi";
import "../../styles/teacher/live-classes.css";

function formatDuration(seconds = 0) {
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);

  if (hours > 0) {
    return `${hours}h ${minutes % 60}m`;
  }

  return `${minutes}m`;
}

export default function TeacherLiveClassParticipantsPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    async function load() {
      try {
        const result = await liveClassesApi.teacherParticipants(id);
        setData(result);
      } catch (err) {
        setError(err.message);
      }
    }

    load();
  }, [id]);

  if (error) {
    return <div className="live-error">{error}</div>;
  }

  if (!data) {
    return <div className="live-empty">Loading participation report...</div>;
  }

  return (
    <div className="live-page">
      <button
        className="live-back-button"
        onClick={() => navigate("/teacher/live-classes")}
      >
        <ArrowLeft size={17} />
        Back to Live Classes
      </button>

      <div className="live-page-heading">
        <div>
          <span className="live-eyebrow">CLASS REPORT</span>
          <h1>Participation Details</h1>
          <p>{data.liveClass.title}</p>
        </div>

        <div className="live-heading-icon">
          <Users size={30} />
        </div>
      </div>

      <div className="live-report-summary">
        <div>
          <Users />
          <span>Total participants</span>
          <strong>{data.participants.length}</strong>
        </div>

        <div>
          <Clock />
          <span>Currently joined</span>
          <strong>
            {data.participants.filter((item) => item.currentlyJoined).length}
          </strong>
        </div>
      </div>

      <div className="live-report-card">
        <h2>Student participation</h2>

        {data.participants.length === 0 ? (
          <div className="live-empty">
            No students have joined this class yet.
          </div>
        ) : (
          <div className="live-table-wrapper">
            <table className="live-table">
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Roll number</th>
                  <th>First joined</th>
                  <th>Last left</th>
                  <th>Duration</th>
                  <th>Status</th>
                </tr>
              </thead>

              <tbody>
                {data.participants.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <strong>{item.name}</strong>
                      <small>{item.email}</small>
                    </td>

                    <td>{item.rollNumber}</td>

                    <td>
                      {new Date(item.firstJoinedAt).toLocaleTimeString()}
                    </td>

                    <td>
                      {item.lastLeftAt
                        ? new Date(item.lastLeftAt).toLocaleTimeString()
                        : "—"}
                    </td>

                    <td>{formatDuration(item.totalDurationSeconds)}</td>

                    <td>
                      <span
                        className={
                          item.currentlyJoined
                            ? "live-status live"
                            : "live-status completed"
                        }
                      >
                        {item.currentlyJoined ? "Joined" : "Left"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}