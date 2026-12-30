// Rules for the "Student Performance & At-Risk Alerts" module.
// This file has no database code so the rules can be tested on their own.

export const THRESHOLDS = {
  attendance: 75, // below this attendance % is a flag
  score: 40, // below this overall marks % is a flag
  missedAssignments: 2, // this many overdue, unsubmitted assignments is a flag
};

export const FLAG_TEXT = {
  LOW_ATTENDANCE: `attendance is below ${THRESHOLDS.attendance}%`,
  LOW_SCORES: `overall marks are below ${THRESHOLDS.score}%`,
  MISSED_ASSIGNMENTS: `${THRESHOLDS.missedAssignments} or more assignments are overdue`,
};

const round1 = (n) => Math.round(n * 10) / 10;
const pct = (got, max) => (max > 0 ? round1((got / max) * 100) : null);

export function riskLevel(flagCount) {
  if (flagCount >= 2) return "HIGH";
  if (flagCount === 1) return "MEDIUM";
  return "LOW";
}

// One student -> one row of performance data.
// Students with no data yet are never flagged for that area.
export function evaluateStudent(student, assignments, assessments, now = new Date()) {
  const total = student.attendance.length;
  const attended = student.attendance.filter((a) => a.present).length;
  const attendance = total ? Math.round((attended / total) * 100) : null;

  let got = 0;
  let max = 0;
  let missed = 0;

  for (const item of assignments) {
    const sub = item.submissions.find((x) => x.studentId === student.id);
    if (sub && sub.marksAwarded !== null) {
      got += sub.marksAwarded;
      max += item.maxMarks;
    }
    if (!sub && item.dueDate && new Date(item.dueDate) < now) missed += 1;
  }

  for (const item of assessments) {
    const attempt = item.attempts.find((x) => x.studentId === student.id);
    if (attempt) {
      got += attempt.marksAwarded;
      max += item.totalMarks;
    }
  }

  const score = pct(got, max);

  const flags = [];
  if (attendance !== null && attendance < THRESHOLDS.attendance) flags.push("LOW_ATTENDANCE");
  if (score !== null && score < THRESHOLDS.score) flags.push("LOW_SCORES");
  if (missed >= THRESHOLDS.missedAssignments) flags.push("MISSED_ASSIGNMENTS");

  return {
    studentId: student.id,
    userId: student.userId, // internal only, removed before sending to the browser
    rollNumber: student.rollNumber,
    name: `${student.user.firstName} ${student.user.lastName}`,
    attendance,
    score,
    missedAssignments: missed,
    flags,
    risk: riskLevel(flags.length),
  };
}

const ORDER = { HIGH: 0, MEDIUM: 1, LOW: 2 };

export function sortByRisk(rows) {
  return [...rows].sort(
    (a, b) =>
      ORDER[a.risk] - ORDER[b.risk] ||
      a.rollNumber.localeCompare(b.rollNumber, undefined, { numeric: true })
  );
}

export function summarize(rows) {
  const avg = (values) =>
    values.length ? round1(values.reduce((a, b) => a + b, 0) / values.length) : null;
  const count = (level) => rows.filter((r) => r.risk === level).length;

  return {
    totalStudents: rows.length,
    high: count("HIGH"),
    medium: count("MEDIUM"),
    low: count("LOW"),
    averageAttendance: avg(rows.map((r) => r.attendance).filter((v) => v !== null)),
    averageScore: avg(rows.map((r) => r.score).filter((v) => v !== null)),
  };
}

export function buildAlertMessage(subjectName, flags) {
  const reasons = flags.map((f) => FLAG_TEXT[f]).join("; ");
  return `Your progress in ${subjectName} needs attention: ${reasons}. Please speak to your teacher for support.`;
}
