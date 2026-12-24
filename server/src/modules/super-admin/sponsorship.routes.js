import { Router } from "express";
import { prisma } from "../../config/database.js";
import { authenticate } from "../../middleware/authMiddleware.js";
import { authorize } from "../../middleware/roleMiddleware.js";

const router = Router();
router.use(authenticate, authorize("SUPER_ADMIN"));

const move = (from, data) => async (req, res, next) => {
  try {
    const update = typeof data === "function" ? data(req.body) : data;
    const result = await prisma.sponsorshipRequest.updateMany({
      where: { id: req.params.id, status: { in: from } }, data: update,
    });
    if (result.count === 0) return res.status(409).json({ message: "Request is not in the right state" });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
};

router.get("/", async (req, res, next) => {
  try {
    res.json(await prisma.sponsorshipRequest.findMany({
      include: {
        institution: { select: { name: true } },
        courses: { include: { course: { select: { title: true, price: true } } } },
      },
      orderBy: { createdAt: "desc" },
    }));
  } catch (err) { next(err); }
});

router.patch("/:id/quote", (req, res, next) => {
  const amount = Number(req.body.amount);
  if (!(amount >= 0)) return res.status(400).json({ message: "Enter a valid amount" });
  move(["REQUESTED", "QUOTED"], { status: "QUOTED", amount })(req, res, next);
});
router.patch("/:id/paid", move(["QUOTED"], () => ({ status: "PAID", paidAt: new Date() })));
router.patch("/:id/reject", move(["REQUESTED", "QUOTED"], { status: "REJECTED" }));

export default router;