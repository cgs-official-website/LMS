export const roleRoutes = {
  SUPER_ADMIN: "/super-admin/dashboard",
  SUPPORT_ADMIN: "/support-admin/dashboard",
  INSTITUTION_ADMIN: "/institution/dashboard",
  TEACHER: "/teacher/dashboard",
  STUDENT: "/student/dashboard",
  INDIVIDUAL_LEARNER: "/learner/dashboard",
  INSTRUCTOR: "/instructor/dashboard",
};

export function getRoleRoute(role) {
  return roleRoutes[role] || "/";
}
