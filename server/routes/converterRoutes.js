import { Hono } from "hono";
import {
  convertFile,
  convertBatch,
  proxyDownload,
  deleteFile,
} from "../controllers/converterController.js";
import { submitFeedback } from "../controllers/feedbackController.js";

const router = new Hono();

router.post("/convert", convertFile);
router.post("/convert-batch", convertBatch);
router.post("/delete", deleteFile);
router.post("/feedback", submitFeedback);
router.get("/download", proxyDownload);

export default router;
