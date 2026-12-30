
export const roleRoutes = {
  SUPER_ADMIN: "/superadmin/dashboard",
  SUPPORT_ADMIN: "/support-admin/dashboard",
  INSTITUTION_ADMIN: "/institution",
  TEACHER: "/teacher",
  STUDENT: "/student",
  INDIVIDUAL_LEARNER: "/learner/dashboard",
  INSTRUCTOR: "/instructor/dashboard",
};

export function getRoleRoute(role) {
  const normalized = String(role || "").trim().toUpperCase();
  return roleRoutes[normalized] || "/";
}
