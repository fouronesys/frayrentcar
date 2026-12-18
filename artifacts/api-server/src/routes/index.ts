import { Router, type IRouter } from "express";
import healthRouter from "./health";
import storageRouter from "./storage";
import vehiclesRouter from "./vehicles";
import bookingsRouter from "./bookings";
import pushRouter from "./push";
import settingsRouter from "./settings";
import adminRouter from "./admin";

const router: IRouter = Router();

router.use(healthRouter);
router.use(storageRouter);
router.use(vehiclesRouter);
router.use(bookingsRouter);
router.use(pushRouter);
router.use(settingsRouter);
router.use(adminRouter);

export default router;
