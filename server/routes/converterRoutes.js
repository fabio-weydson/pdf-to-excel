import { Hono } from "hono";
import {
  convertFile,
  proxyDownload,
  deleteFile,
} from "../controllers/converterController.js";

const router = new Hono();

router.post("/convert", convertFile);
router.post("/delete", deleteFile);
router.get("/download", proxyDownload);

export default router;
