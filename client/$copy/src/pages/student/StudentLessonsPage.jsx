import { useEffect, useState } from "react";
import api from "../../services/api";

function errMsg(err) {
  return err.response?.data?.message || "Something went wrong";
}

export default function StudentLessonsPage() {
  const [lessons, setLessons] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .get("/student/lessons")
      .then((res) => setLessons(res.data))
      .catch((err) => setError(errMsg(err)));
  }, []);

  if (error) return <p className="error">{error}</p>;
  if (!lessons) return <p>Loading...</p>;

  return (
    <div>
      <h1>Lessons</h1>
      {lessons.length === 0 ? (
        <p>No lessons have been published for your class yet.</p>
      ) : (
        <div className="list">
          {lessons.map((l) => (
            <div className="list-item block" key={l.id}>
              <strong>{l.title}</strong>
              <p className="muted">
                {l.subject} - {l.teacher} - {new Date(l.createdAt).toLocaleDateString()}
              </p>
              <p>{l.content}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}