// importante porque el lambda no las estaba cargando 
import "dotenv/config";
import serverless from 'serverless-http';
import app from './index.js';

// ✅ Configuración para binarios (audio) — necesario para que API Gateway
// no corrompa el multipart/form-data
export const handler = serverless(app);