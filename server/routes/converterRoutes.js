import { Hono } from "hono";
import {
  convertFile,
  proxyDownload,
  deleteFile,
} from "../controllers/converterController.js";
import { submitFeedback } from "../controllers/feedbackController.js";

const router = new Hono();

router.post("/convert", convertFile);
router.post("/delete", deleteFile);
router.post("/feedback", submitFeedback);
router.get("/download", proxyDownload);

export default router;
