import { Router } from "express";
import { authenticate } from "../../middleware/authMiddleware.js";
import { authorize } from "../../middleware/roleMiddleware.js";
import {
  getInstitutionTickets,
  getInstitutionTicket,
  forwardInstitutionTicket,
} from "./institution-support.controller.js";

const router = Router();

router.use(authenticate, authorize("INSTITUTION_ADMIN"));

router.get("/support/tickets", getInstitutionTickets);

router.get("/support/tickets/:ticketId", getInstitutionTicket);

router.post(
  "/support/tickets/:ticketId/forward",
  forwardInstitutionTicket
);

export default router;