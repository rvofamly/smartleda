import { Router, type IRouter } from "express";
import healthRouter from "./health";
import agentsRouter from "./agents";
import processingsRouter from "./processings";
import authRouter from "./auth";
import settingsRouter from "./settings";
import medicationsRouter from "./medications";

const router: IRouter = Router();

router.use(authRouter);
router.use(healthRouter);
router.use(agentsRouter);
router.use(processingsRouter);
router.use(settingsRouter);
router.use(medicationsRouter);

export default router;
