import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { JitsiMeeting } from "@jitsi/react-sdk";
import {
  ArrowLeft,
  Video,
  Users,
  Clock,
  PhoneOff,
} from "lucide-react";

import { useAuth } from "../../context/AuthContext";
import { liveClassesApi } from "../../services/liveClassesApi";
import "../../styles/teacher/live-classes.css";

export default function LiveClassRoomPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const isTeacher = user?.role === "TEACHER";

  const [room, setRoom] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [ending, setEnding] = useState(false);

  const leaveHandled = useRef(false);

  useEffect(() => {
    async function initialize() {
      try {
        setLoading(true);

        if (isTeacher) {
          const data = await liveClassesApi.teacherRoom(id);
          setRoom(data);
        } else {
          await liveClassesApi.studentJoin(id);

          const data = await liveClassesApi.studentRoom(id);
          setRoom(data);
        }
      } catch (err) {
        setError(err.message);

        if (!isTeacher) {
          await liveClassesApi.studentLeave(id).catch(() => {});
        }
      } finally {
        setLoading(false);
      }
    }

    initialize();

    return () => {
      if (!isTeacher && !leaveHandled.current) {
        liveClassesApi.studentLeave(id).catch(() => {});
      }
    };
  }, [id, isTeacher]);

  async function leaveClass() {
    if (leaveHandled.current) return;

    leaveHandled.current = true;
    setEnding(true);

    try {
      if (isTeacher) {
        await liveClassesApi.teacherEnd(id);
      } else {
        await liveClassesApi.studentLeave(id);
      }

      navigate(
        isTeacher
          ? "/teacher/live-classes"
          : "/student/live-classes",
        { replace: true }
      );
    } catch (err) {
      setError(err.message);
      leaveHandled.current = false;
    } finally {
      setEnding(false);
    }
  }

  if (loading) {
    return (
      <div className="live-room-loading">
        Preparing your classroom...
      </div>
    );
  }

  if (error || !room) {
    return (
      <div className="live-room-error">
        <h2>Classroom unavailable</h2>
        <p>{error || "Unable to open this classroom."}</p>

        <button
          className="live-primary-button"
          onClick={() =>
            navigate(
              isTeacher
                ? "/teacher/live-classes"
                : "/student/live-classes"
            )
          }
        >
          <ArrowLeft size={17} />
          Back to Live Classes
        </button>
      </div>
    );
  }

  return (
    <div className="live-room-page">
      <header className="live-room-header">
        <div>
          <span className="live-eyebrow">
            <span className="live-indicator" />
            LIVE CLASSROOM
          </span>

          <h1>{room.title}</h1>
          <p>{room.subject}</p>
        </div>

        <button
          className="live-end-button"
          onClick={leaveClass}
          disabled={ending}
        >
          <PhoneOff size={18} />
          {ending
            ? "Leaving..."
            : isTeacher
            ? "End class"
            : "Leave class"}
        </button>
      </header>

      <div className="live-room-notice">
        <Video size={17} />
        <span>
          {isTeacher
            ? "You are hosting this live class."
            : "You have joined your teacher's live class."}
        </span>
      </div>

      <div className="live-jitsi-container">
        <JitsiMeeting
          domain={import.meta.env.VITE_JITSI_DOMAIN || "meet.jit.si"}
          roomName={room.roomName}
          userInfo={{
            displayName: room.displayName || user?.name || "Participant",
          }}
          configOverwrite={{
            prejoinPageEnabled: false,
            startWithAudioMuted: !isTeacher,
            startWithVideoMuted: false,
            disableDeepLinking: true,
            enableWelcomePage: false,
          }}
          interfaceConfigOverwrite={{
            TILE_VIEW_MAX_COLUMNS: 4,
            SHOW_JITSI_WATERMARK: false,
            SHOW_BRAND_WATERMARK: false,
          }}
          getIFrameRef={(iframe) => {
            iframe.style.width = "100%";
            iframe.style.height = "min(76vh, 760px)";
            iframe.style.border = "0";
            iframe.style.borderRadius = "14px";
          }}
        />
      </div>
    </div>
  );
}