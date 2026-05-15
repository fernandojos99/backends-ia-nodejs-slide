import express from 'express';
import usersRouter from './routes/users.js';
import OpenAI from "openai";
import fs from "fs";
import multer from "multer";
import path from "path";
import { makePresentation } from './presentation-controller.js';

const app = express();

// Middleware
app.use(express.json());

// Rutas
app.use('/api/users', usersRouter);

// Ruta base
app.get('/', (req, res) => {
  res.json({ message: 'Servidor funcionando 🚀' });
});

// Endpoint de presentación
app.post('/presentation', makePresentation);

// ✅ Cliente OpenAI lazy — se instancia una sola vez y se reutiliza en warm starts
let openaiInstance;
const getOpenAI = () => {
  if (!openaiInstance) {
    if (!process.env.OPENAI_API_KEY) {
      throw new Error("La variable de entorno OPENAI_API_KEY no está definida");
    }
    // openaiInstance = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
    openaiInstance = new OpenAI({ apiKey: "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" });
  }
  return openaiInstance;
};

// ✅ En Lambda solo /tmp es escribible
const uploadDir = '/tmp/uploads';
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
  console.log("✅ Carpeta '/tmp/uploads' creada exitosamente");
}

// Configuración de Multer apuntando a /tmp
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    const ext = path.extname(file.originalname) || '.ogg';
    cb(null, `${file.fieldname}-${uniqueSuffix}${ext}`);
  }
});

// ✅ Límite de 5MB — API Gateway acepta máx 6MB en base64 (~4.5MB real)
const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }
});

app.post("/transcribe", upload.single("audio"), async (req, res) => {
  try {
    if (!req.file) {
      console.error("No se recibió archivo en el body");
      return res.status(400).json({ error: "No se recibió ningún archivo de audio" });
    }

    const filePath = req.file.path;
    console.log(`Procesando archivo: ${filePath}`);

    const openai = getOpenAI();

    const transcription = await openai.audio.transcriptions.create({
      file: fs.createReadStream(filePath),
      model: "whisper-1",
      language: "es",
    });

    // Limpieza del archivo temporal
    fs.unlink(filePath, (err) => {
      if (err) console.error("Error al borrar archivo temporal:", err);
    });

    res.json({ texto: transcription.text });

  } catch (error) {
    if (error.response) {
      console.error("Error de OpenAI API:", error.response.status, error.response.data);
    } else {
      console.error("Error del servidor:", error.message);
    }

    res.status(500).json({ error: "Error al transcribir el audio", details: error.message });
  }
});

export default app;