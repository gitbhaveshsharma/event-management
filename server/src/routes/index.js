import { Router } from "express";
import authRoutes from "./authRoutes.js";
import dashboardRoutes from "./dashboardRoutes.js";
import eventRoutes from "./eventRoutes.js";
import pageRoutes from "./pageRoutes.js";
import ticketRoutes from "./ticketRoutes.js";
import publicRoutes from "./publicRoutes.js";
import participantRoutes from "./participantRoutes.js";
import adminRoutes from "./adminRoutes.js";

const router = Router();
router.use("/auth", authRoutes);
router.use("/dashboard", dashboardRoutes);
router.use(eventRoutes);
router.use(pageRoutes);
router.use(ticketRoutes);
router.use(publicRoutes);
router.use(participantRoutes);
router.use(adminRoutes);

export default router;
