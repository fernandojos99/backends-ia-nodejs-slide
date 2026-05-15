// import serverless from 'serverless-http';
// import app from './src/app.js';

// export const handler = serverless(app);


import serverless from 'serverless-http';
import app from './app.js';

// ✅ Configuración para binarios (audio) — necesario para que API Gateway
// no corrompa el multipart/form-data
export const handler = serverless(app, {
  binary: ['multipart/form-data', 'audio/*', 'application/octet-stream']
});