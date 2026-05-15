import express from 'express';
import transcriptController from '../controllers/transcriptController.js';
import {uploadWord}  from '../middlewares/upload.js';

const router = express.Router();

// POST /transcripts/procesar-archivo ← archivo Word (nuevo)
router.post('/procesar-archivo', uploadWord, transcriptController.procesarArchivo);

// POST /transcripts/procesar
router.post('/procesar', transcriptController.procesar);

// GET  /transcripts/
router.get('/', transcriptController.obtenerTodos);

// GET  /transcripts/proyecto/:proyecto
router.get('/proyecto/:proyecto', transcriptController.obtenerPorProyecto);

// GET  /transcripts/:id
router.get('/:id', transcriptController.obtenerPorId);

// DELETE /transcripts/:id
router.delete('/:id', transcriptController.eliminar);

export default router;