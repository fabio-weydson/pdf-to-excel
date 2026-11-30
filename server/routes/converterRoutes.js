import { Hono } from "hono";
import {
  convertFile,
  convertBatch,
  proxyDownload,
  deleteFile,
} from "../controllers/converterController.js";
import { submitFeedback } from "../controllers/feedbackController.js";
import { rateLimit } from "../services/rateLimit.js";

const router = new Hono();

router.post("/convert", rateLimit("CONVERT_LIMITER"), convertFile);
router.post("/convert-batch", rateLimit("CONVERT_LIMITER"), convertBatch);
router.post("/delete", deleteFile);
router.post("/feedback", rateLimit("FEEDBACK_LIMITER"), submitFeedback);
router.get("/download", proxyDownload);

export default router;
