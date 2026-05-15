import axios from 'axios';
import { config } from '../config/index.js';

const BASE_URL = config.backends.presentation;

/**
 * Envía la respuesta completa de /api/generate al endpoint de presentación.
 */
export const createPresentation = async (generateResponse) => {
  const { data } = await axios.post(
    `${BASE_URL}/presentation`,
    generateResponse
  );

  return data;
};
