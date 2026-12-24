const API = "/api";

async function request(url, options = {}) {
  const token = localStorage.getItem("unified_lms_token");

  const response = await fetch(`${API}${url}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      ...options.headers,
    },
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.message || "Request failed.");
  }

  return data;
}

export const liveClassesApi = {
  teacherList: () =>
    request("/teacher/live-classes"),

  teacherCreate: (data) =>
    request("/teacher/live-classes", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  teacherStart: (id) =>
    request(`/teacher/live-classes/${id}/start`, {
      method: "PATCH",
    }),

  teacherEnd: (id) =>
    request(`/teacher/live-classes/${id}/end`, {
      method: "PATCH",
    }),

  teacherRoom: (id) =>
    request(`/teacher/live-classes/${id}/room`),

  teacherParticipants: (id) =>
    request(`/teacher/live-classes/${id}/participants`),

  studentList: () =>
    request("/student/live-classes"),

  studentRoom: (id) =>
    request(`/student/live-classes/${id}/room`),

  studentJoin: (id) =>
    request(`/student/live-classes/${id}/join`, {
      method: "POST",
    }),

  studentLeave: (id) =>
    request(`/student/live-classes/${id}/leave`, {
      method: "POST",
    }),
};