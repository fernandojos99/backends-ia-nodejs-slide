import { Router } from 'express';
import { processFile, processText } from '../controllers/transcript.controller.js';
import { upload } from '../middleware/upload.middleware.js';

const router = Router();

/**
 * POST /api/process-file
 * Body: multipart/form-data
 *   - archivo : archivo Word (.doc / .docx)
 *   - proyecto: nombre del proyecto
 */
router.post('/process-file', upload.single('archivo'), processFile);

/**
 * POST /api/process-text
 * Body: application/json
 *   - transcript : string con todo el texto
 *   - proyecto   : nombre del proyecto
 */
router.post('/process-text', processText);

export default router;
