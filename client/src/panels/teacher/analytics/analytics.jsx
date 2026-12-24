import { useEffect, useState } from "react";

import {
  Users,
  BookOpen,
  ClipboardList,
  GraduationCap,
  TrendingUp,
  CalendarCheck,
  FileCheck,
  Clock,
  LoaderCircle,
  BarChart3,
} from "lucide-react";

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";

import api from "../../../services/api";
import "../../../styles/teacher-analytics.css";

export default function Analytics() {
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadAnalytics() {
      try {
        const response = await api.get("/teacher/analytics");
        setAnalytics(response.data);
      } catch (err) {
        setError(
          err.response?.data?.message ||
            "Unable to load analytics."
        );
      } finally {
        setLoading(false);
      }
    }

    loadAnalytics();
  }, []);

  if (loading) {
    return (
      <div className="analytics-loading">
        <LoaderCircle size={30} className="analytics-spinner" />
        <p>Loading your analytics...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="analytics-error">
        <BarChart3 size={35} />
        <h3>Unable to load analytics</h3>
        <p>{error}</p>
      </div>
    );
  }

  const {
    overview,
    performance,
    attendance,
    lessons,
    subjectPerformance,
  } = analytics;

  const cards = [
    {
      title: "Total Students",
      value: overview.totalStudents,
      icon: Users,
      color: "purple",
    },
    {
      title: "Subjects",
      value: overview.totalSubjects,
      icon: BookOpen,
      color: "blue",
    },
    {
      title: "Assignments",
      value: overview.totalAssignments,
      icon: ClipboardList,
      color: "pink",
    },
    {
      title: "Assessments",
      value: overview.totalAssessments,
      icon: GraduationCap,
      color: "orange",
    },
    {
      title: "Average Performance",
      value: `${performance.overallPerformance}%`,
      icon: TrendingUp,
      color: "green",
    },
    {
      title: "Attendance",
      value: `${attendance.percentage}%`,
      icon: CalendarCheck,
      color: "blue",
    },
    {
      title: "Submissions",
      value: overview.totalSubmissions,
      icon: FileCheck,
      color: "pink",
    },
    {
      title: "Lessons",
      value: lessons.totalLessons,
      icon: Clock,
      color: "orange",
    },
  ];

  return (
    <div className="teacher-analytics">
      <div className="analytics-heading">
        <div>
          <span className="analytics-eyebrow">
            TEACHER WORKSPACE
          </span>

          <h1>Analytics</h1>

          <p>
            Understand student performance and track your
            teaching progress.
          </p>
        </div>
      </div>

      {/* Overview cards */}
      <div className="analytics-card-grid">
        {cards.map((card) => {
          const Icon = card.icon;

          return (
            <div className="analytics-card" key={card.title}>
              <div className={`analytics-icon ${card.color}`}>
                <Icon size={22} />
              </div>

              <div>
                <p>{card.title}</p>
                <h2>{card.value}</h2>
              </div>
            </div>
          );
        })}
      </div>

      {/* Performance summary */}
      <div className="analytics-section">
        <div className="analytics-section-heading">
          <div>
            <h2>Performance Overview</h2>
            <p>Average scores across your teaching activities.</p>
          </div>
        </div>

        <div className="analytics-performance-grid">
          <div className="performance-box">
            <span>Assignment Average</span>
            <h2>{performance.assignmentAverage}%</h2>
            <div className="performance-track">
              <div
                style={{
                  width: `${Math.min(
                    performance.assignmentAverage,
                    100
                  )}%`,
                }}
              />
            </div>
          </div>

          <div className="performance-box">
            <span>Assessment Average</span>
            <h2>{performance.assessmentAverage}%</h2>
            <div className="performance-track assessment-track">
              <div
                style={{
                  width: `${Math.min(
                    performance.assessmentAverage,
                    100
                  )}%`,
                }}
              />
            </div>
          </div>

          <div className="performance-box">
            <span>Overall Performance</span>
            <h2>{performance.overallPerformance}%</h2>
            <div className="performance-track overall-track">
              <div
                style={{
                  width: `${Math.min(
                    performance.overallPerformance,
                    100
                  )}%`,
                }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Attendance */}
      <div className="analytics-section attendance-section">
        <div>
          <h2>Attendance Summary</h2>
          <p>Attendance records across your assigned subjects.</p>
        </div>

        <div className="attendance-summary">
          <div className="attendance-percentage">
            {attendance.percentage}%
          </div>

          <div className="attendance-details">
            <div>
              <span className="present-dot" />
              Present: <strong>{attendance.presentCount}</strong>
            </div>

            <div>
              <span className="absent-dot" />
              Absent: <strong>{attendance.absentCount}</strong>
            </div>

            <div>
              Total records: <strong>{attendance.totalRecords}</strong>
            </div>
          </div>
        </div>
      </div>

      {/* Subject-wise performance */}
      <div className="analytics-section">
        <div className="analytics-section-heading">
          <div>
            <h2>Subject-wise Performance</h2>
            <p>
              Compare average student performance across subjects.
            </p>
          </div>
        </div>

        {subjectPerformance.length === 0 ? (
          <div className="analytics-no-data">
            No subject data available yet.
          </div>
        ) : (
          <>
            <div className="analytics-chart">
              <ResponsiveContainer width="100%" height={300}>
                <BarChart
                  data={subjectPerformance}
                  margin={{
                    top: 15,
                    right: 20,
                    left: 0,
                    bottom: 10,
                  }}
                >
                  <CartesianGrid strokeDasharray="3 3" />

                  <XAxis
                    dataKey="subjectCode"
                    tick={{ fontSize: 12 }}
                  />

                  <YAxis
                    domain={[0, 100]}
                    tick={{ fontSize: 12 }}
                  />

                  <Tooltip />

                  <Bar
                    dataKey="averagePerformance"
                    name="Average Performance"
                    fill="#52366F"
                    radius={[6, 6, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="subject-performance-table">
              <table>
                <thead>
                  <tr>
                    <th>Subject</th>
                    <th>Students</th>
                    <th>Assignments</th>
                    <th>Assessments</th>
                    <th>Performance</th>
                    <th>Attendance</th>
                  </tr>
                </thead>

                <tbody>
                  {subjectPerformance.map((subject) => (
                    <tr key={subject.subjectId}>
                      <td>
                        <strong>{subject.subjectName}</strong>
                        <small>{subject.subjectCode}</small>
                      </td>

                      <td>{subject.totalStudents}</td>
                      <td>{subject.totalAssignments}</td>
                      <td>{subject.totalAssessments}</td>

                      <td>
                        <span className="subject-score">
                          {subject.averagePerformance}%
                        </span>
                      </td>

                      <td>{subject.attendancePercentage}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
}