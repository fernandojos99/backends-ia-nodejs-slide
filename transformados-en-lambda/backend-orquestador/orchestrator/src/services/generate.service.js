import axios from 'axios';
import { config } from '../config/index.js';

const BASE_URL = config.backends.generator;

/**
 * Envía { data: <objeto> } al endpoint de generación.
 * El backend espera la key "data" envuelta en el body.
 */
export const generateContent = async (data) => {
  const { data: responseData } = await axios.post(
    `${BASE_URL}/api/generate`,
    { data }
  );

  return responseData;
};
