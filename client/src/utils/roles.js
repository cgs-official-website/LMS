import { getRoleRoute } from "../routes/roleRoutes";

export const HOME_PATHS = {
  STUDENT: getRoleRoute("STUDENT"),
  TEACHER: getRoleRoute("TEACHER"),
  INSTITUTION_ADMIN: getRoleRoute("INSTITUTION_ADMIN"),
  SUPER_ADMIN: getRoleRoute("SUPER_ADMIN"),
  SUPPORT_ADMIN: getRoleRoute("SUPPORT_ADMIN"),
  INDIVIDUAL_LEARNER: getRoleRoute("INDIVIDUAL_LEARNER"),
  INSTRUCTOR: getRoleRoute("INSTRUCTOR"),
};