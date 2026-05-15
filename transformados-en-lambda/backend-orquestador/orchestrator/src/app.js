import express from 'express';
import transcriptRoutes from './routes/transcript.routes.js';

const app = express();
import cors from 'cors';

// ── CORS ─────────────────────────────────────────────────────────────────────
// app.use(cors({
//   origin: '*', // En producción mejor especificar dominios
// }));


// ── Parsers ──────────────────────────────────────────────────────────────────
// app.use(express.json({ limit: '50mb' }));          // Para textos muy largos
app.use(express.json());          // Para textos muy largos

app.use(express.urlencoded({ extended: true }));

// ── Rutas ────────────────────────────────────────────────────────────────────
app.use('/api', transcriptRoutes);

// ── Health check ─────────────────────────────────────────────────────────────
app.get('/health', (_, res) => res.json({ status: 'ok' }));

// ── Manejo global de errores ─────────────────────────────────────────────────
app.use((err, req, res, _next) => {
  // Errores de Multer (ej: tipo de archivo no permitido)
  if (err.code === 'LIMIT_FILE_SIZE') {
    return res.status(413).json({ error: 'El archivo excede el límite de 20 MB' });
  }

  console.error('[GlobalError]', err.message);
  return res.status(500).json({ error: err.message || 'Error interno del servidor' });
});

export default app;
