import { useEffect, useState } from "react";
import {
  Award,
  BookOpen,
  CalendarDays,
  Download,
  RefreshCw,
  Search,
  ShieldCheck,
  UserRound,
  GraduationCap,
} from "lucide-react";

import api from "../../services/api";

import "../../styles/teacher/teacher-certificates.css";

export default function TeacherCertificatesPage({
  basePath = "/teacher/courses",
}) {
  const [certificates, setCertificates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [selectedCertificate, setSelectedCertificate] = useState(null);

  const loadCertificates = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get(
        "/public-learning/certificates"
      );

      setCertificates(response.data.certificates || []);
    } catch (err) {
      console.error("Certificate loading error:", err);

      setError(
        err.response?.data?.message ||
          "Unable to load certificates. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCertificates();
  }, []);

  const filteredCertificates = certificates.filter((certificate) => {
    const title = certificate.course?.title || "";

    const number = certificate.certificateNumber || "";

    return (
      title.toLowerCase().includes(search.toLowerCase()) ||
      number.toLowerCase().includes(search.toLowerCase())
    );
  });

  const formatDate = (date) => {
    if (!date) return "Not available";

    return new Date(date).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    });
  };

  const handleDownload = (certificate) => {
    setSelectedCertificate(certificate);

    setTimeout(() => {
      window.print();
    }, 300);
  };

  return (
    <div className="teacher-certificates-page">

      {/* HEADER */}

      <div className="certificates-header">
        <div>
          <div className="certificates-title-row">
            <div className="certificates-title-icon">
              <Award size={25} />
            </div>

            <div>
              <h1>My Certificates</h1>

              <p>
                View and celebrate your learning achievements.
              </p>
            </div>
          </div>
        </div>

        <button
          className="certificates-refresh-btn"
          onClick={loadCertificates}
          disabled={loading}
        >
          <RefreshCw size={17} />
          Refresh
        </button>
      </div>

      {/* SUMMARY */}

      <div className="certificates-summary">
        <div className="certificate-summary-card">
          <div className="certificate-summary-icon">
            <Award size={23} />
          </div>

          <div>
            <span>Total Certificates</span>
            <h2>{certificates.length}</h2>
          </div>
        </div>

        <div className="certificate-summary-card">
          <div className="certificate-summary-icon">
            <BookOpen size={23} />
          </div>

          <div>
            <span>Courses Completed</span>
            <h2>{certificates.length}</h2>
          </div>
        </div>

        <div className="certificate-summary-card">
          <div className="certificate-summary-icon">
            <ShieldCheck size={23} />
          </div>

          <div>
            <span>Verified Records</span>
            <h2>{certificates.length}</h2>
          </div>
        </div>
      </div>

      {/* SEARCH */}

      <div className="certificates-toolbar">
        <div className="certificates-search">
          <Search size={18} />

          <input
            type="text"
            placeholder="Search certificates or course name..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {/* ERROR */}

      {error && (
        <div className="certificates-error">
          {error}
          <button onClick={loadCertificates}>
            Try again
          </button>
        </div>
      )}

      {/* LOADING */}

      {loading ? (
        <div className="certificates-loading">
          <RefreshCw className="certificate-spinner" size={28} />
          <p>Loading your certificates...</p>
        </div>
      ) : (
        <>
          {filteredCertificates.length === 0 ? (
            <div className="certificates-empty">
              <div className="certificates-empty-icon">
                <GraduationCap size={42} />
              </div>

              <h2>
                {search
                  ? "No matching certificates"
                  : "No certificates yet"}
              </h2>

              <p>
                {search
                  ? "Try searching with another course name or certificate number."
                  : "Complete an enrolled public course to earn your first certificate."}
              </p>

              {!search && (
                <a
                  href={basePath}
                  className="certificates-explore-btn"
                >
                  Explore My Courses
                </a>
              )}
            </div>
          ) : (
            <div className="certificates-grid">
              {filteredCertificates.map((certificate) => (
                <div
                  className="certificate-card"
                  key={certificate.id}
                >
                  <div className="certificate-card-top">
                    <div className="certificate-card-award">
                      <Award size={30} />
                    </div>

                    <span className="certificate-earned-badge">
                      <ShieldCheck size={14} />
                      Earned
                    </span>
                  </div>

                  <div className="certificate-course-image">
                    {certificate.course?.thumbnail ? (
                      <img
                        src={certificate.course.thumbnail}
                        alt={certificate.course.title}
                      />
                    ) : (
                      <BookOpen size={34} />
                    )}
                  </div>

                  <div className="certificate-card-content">
                    <h3>{certificate.course?.title}</h3>

                    <p className="certificate-number">
                      Certificate ID:{" "}
                      {certificate.certificateNumber}
                    </p>

                    <div className="certificate-date">
                      <CalendarDays size={16} />

                      <span>
                        Issued on {formatDate(certificate.issuedAt)}
                      </span>
                    </div>

                    <button
                      className="certificate-download-btn"
                      onClick={() => handleDownload(certificate)}
                    >
                      <Download size={17} />
                      Download Certificate
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {/* PRINTABLE CERTIFICATE */}

      {selectedCertificate && (
        <div className="certificate-print-wrapper">
          <div className="certificate-print-content">

            <div className="print-certificate-border">

              <div className="print-certificate-logo">
                <Award size={45} />
              </div>

              <p className="print-certificate-platform">
                UNIFIED LMS
              </p>

              <h1>Certificate of Completion</h1>

              <p className="print-certificate-subtitle">
                This certificate is proudly presented to
              </p>

              <h2 className="print-certificate-name">
                {localStorage.getItem("userName") || "Learner"}
              </h2>

              <p className="print-certificate-description">
                For successfully completing the course
              </p>

              <h2 className="print-certificate-course">
                {selectedCertificate.course?.title}
              </h2>

              <div className="print-certificate-details">
                <div>
                  <CalendarDays size={17} />
                  <span>
                    {formatDate(selectedCertificate.issuedAt)}
                  </span>
                </div>

                <div>
                  <UserRound size={17} />
                  <span>
                    {selectedCertificate.instructorName ||
                      "Course Instructor"}
                  </span>
                </div>
              </div>

              <div className="print-certificate-footer">
                <div>
                  <strong>Certificate ID</strong>
                  <span>
                    {selectedCertificate.certificateNumber}
                  </span>
                </div>

                <div className="print-certificate-seal">
                  <ShieldCheck size={35} />
                  <span>COMPLETION</span>
                </div>
              </div>

            </div>
          </div>

          <div className="certificate-print-actions">
            <button
              onClick={() => setSelectedCertificate(null)}
              className="certificate-close-btn"
            >
              Close
            </button>

            <button
              onClick={() => window.print()}
              className="certificate-print-btn"
            >
              <Download size={17} />
              Print / Save PDF
            </button>
          </div>
        </div>
      )}

    </div>
  );
}