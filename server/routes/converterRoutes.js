import { Hono } from "hono";
import {
  convertFile,
  convertBatch,
  proxyDownload,
  deleteFile,
} from "../controllers/converterController.js";
import { submitFeedback } from "../controllers/feedbackController.js";
import { joinWaitlist } from "../controllers/waitlistController.js";
import { rateLimit } from "../services/rateLimit.js";

const router = new Hono();

router.post("/convert", rateLimit("convert", 10), convertFile);
router.post("/convert-batch", rateLimit("convert", 10), convertBatch);
router.post("/delete", deleteFile);
router.post("/feedback", rateLimit("feedback", 5), submitFeedback);
router.post("/waitlist", rateLimit("waitlist", 5), joinWaitlist);
router.get("/download", proxyDownload);

export default router;
