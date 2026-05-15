import axios from 'axios';
import FormData from 'form-data';
import { config } from '../config/index.js';

const BASE_URL = config.backends.transcripts;

/**
 * Envía un archivo Word al backend de transcripts.
 * Usa form-data igual que lo haría un cliente con multipart.
 * @param {Express.Multer.File} file - Archivo recibido por multer (buffer en memoria)
 * @param {string} proyecto - Nombre/key del proyecto
 * @returns {Promise<Object>} Respuesta completa del backend
 */
export const procesarArchivo = async (file, proyecto) => {
  const formData = new FormData();

  formData.append('archivo', file.buffer, {
    filename: file.originalname,
    contentType: file.mimetype,
  });
  formData.append('proyecto', proyecto);

  const { data } = await axios.post(
    `${BASE_URL}/transcripts/procesar-archivo`,
    formData,
    {
      headers: {
        ...formData.getHeaders(),
      },
      maxBodyLength: Infinity, // Permite archivos grandes
      maxContentLength: Infinity,
    }
  );

  return data;
};

/**
 * Envía texto plano al backend de transcripts.
 * @param {string} transcript - Texto completo a procesar
 * @param {string} proyecto - Nombre/key del proyecto
 * @returns {Promise<Object>} Respuesta completa del backend
 */
export const procesarTexto = async (transcript, proyecto) => {
  const { data } = await axios.post(
    `${BASE_URL}/transcripts/procesar`,
    {
      proyecto,
      transcript,
    }
  );

  return data;
};
