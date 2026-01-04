import { Hono } from 'hono';
import { convertFile, proxyDownload } from '../controllers/converterController.js';

const router = new Hono();

router.post('/convert', convertFile);
router.get('/download', proxyDownload);

export default router;


