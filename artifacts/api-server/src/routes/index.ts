import { Router, type IRouter } from "express";
import healthRouter from "./health";
import flashcardsRouter from "./flashcards";
import casesRouter from "./cases";
import aiRouter from "./ai";

const router: IRouter = Router();

router.use(healthRouter);
router.use("/flashcards", flashcardsRouter);
router.use("/cases", casesRouter);
router.use("/ai", aiRouter);

export default router;
