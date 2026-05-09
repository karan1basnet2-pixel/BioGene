import { Router, type IRouter } from "express";
import healthRouter from "./health";
import plantAnalyzeRouter from "./plant/analyze";
import plantSimulateRouter from "./plant/simulate";
import ncbiRouter from "./ncbi/index";

const router: IRouter = Router();

router.use(healthRouter);
router.use(plantAnalyzeRouter);
router.use(plantSimulateRouter);
router.use(ncbiRouter);

export default router;
