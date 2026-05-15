/**
 * debug-flow.js
 * Prueba cada API del flujo por separado y muestra su respuesta completa.
 *
 * Uso:
 *   node debug-flow.js text    → prueba el flujo con texto
 *   node debug-flow.js file    → prueba el flujo con archivo Word (pon la ruta abajo)
 */

import axios from 'axios';
import FormData from 'form-data';
import fs from 'fs';
import path from 'path';

// ── Configuración ────────────────────────────────────────────────────────────
const BACKEND_1 = 'https://4qfkozr56fmq4mnlpx67u2eucu0badws.lambda-url.us-east-1.on.aws';
const BACKEND_2 = 'https://bquzawlfqmmvnem52qjstchjte0yhpak.lambda-url.us-east-1.on.aws';

const PROYECTO   = 'DebugPrueba';
const TRANSCRIPT = 'Texto de prueba para depurar el flujo completo de APIs.';
const WORD_PATH  = './archivo.docx'; // <-- cambia esto si pruebas con file

// ── Helpers ──────────────────────────────────────────────────────────────────
const log = (step, label, data) => {
  console.log('\n' + '═'.repeat(60));
  console.log(`  PASO ${step} — ${label}`);
  console.log('═'.repeat(60));
  console.log(JSON.stringify(data, null, 2));
};

const logError = (step, label, error) => {
  console.error('\n' + '✖'.repeat(60));
  console.error(`  ERROR EN PASO ${step} — ${label}`);
  console.error('✖'.repeat(60));
  console.error('Status :', error?.response?.status);
  console.error('Headers:', JSON.stringify(error?.response?.headers, null, 2));
  console.error('Body   :', JSON.stringify(error?.response?.data, null, 2));
  console.error('Message:', error.message);
};

// ── Paso 1A: Backend 1 con TEXTO ─────────────────────────────────────────────
const paso1Texto = async () => {
  console.log(`\n→ POST ${BACKEND_1}/transcripts/procesar`);
  console.log('  Body:', JSON.stringify({ proyecto: PROYECTO, transcript: TRANSCRIPT }));

  const { data } = await axios.post(`${BACKEND_1}/transcripts/procesar`, {
    proyecto: PROYECTO,
    transcript: TRANSCRIPT,
  });

  log(1, 'Backend 1 /transcripts/procesar → respuesta completa', data);
  return data;
};

// ── Paso 1B: Backend 1 con ARCHIVO ───────────────────────────────────────────
const paso1Archivo = async () => {
  console.log(`\n→ POST ${BACKEND_1}/transcripts/procesar-archivo`);
  console.log('  archivo:', WORD_PATH, '| proyecto:', PROYECTO);

  const buffer = fs.readFileSync(WORD_PATH);
  const formData = new FormData();
  formData.append('archivo', buffer, {
    filename: path.basename(WORD_PATH),
    contentType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  });
  formData.append('proyecto', PROYECTO);

  const { data } = await axios.post(
    `${BACKEND_1}/transcripts/procesar-archivo`,
    formData,
    { headers: formData.getHeaders(), maxBodyLength: Infinity }
  );

  log(1, 'Backend 1 /transcripts/procesar-archivo → respuesta completa', data);
  return data;
};

// ── Paso 2: Backend 2 /api/generate ──────────────────────────────────────────
const paso2Generate = async (dataPayload) => {
  console.log(`\n→ POST ${BACKEND_2}/api/generate`);
  console.log('  Payload (data del paso 1):', JSON.stringify(dataPayload, null, 2));

  const { data } = await axios.post(`${BACKEND_2}/api/generate`, dataPayload);

  log(2, 'Backend 2 /api/generate → respuesta completa', data);
  return data;
};

// ── Paso 3: Backend 2 /presentation ──────────────────────────────────────────
const paso3Presentation = async (generatePayload) => {
  console.log(`\n→ POST ${BACKEND_2}/presentation`);
  console.log('  Payload (respuesta del paso 2):', JSON.stringify(generatePayload, null, 2));

  const { data } = await axios.post(`${BACKEND_2}/presentation`, generatePayload);

  log(3, 'Backend 2 /presentation → respuesta completa', data);
  return data;
};

// ── Runner principal ──────────────────────────────────────────────────────────
const run = async () => {
  const modo = process.argv[2] || 'text';
  console.log(`\n🔍 Modo: ${modo === 'file' ? 'ARCHIVO WORD' : 'TEXTO'}`);
  console.log('─'.repeat(60));

  try {
    // ── Paso 1 ───────────────────────────────────────────────
    let resp1;
    if (modo === 'file') {
      resp1 = await paso1Archivo();
    } else {
      resp1 = await paso1Texto();
    }

    // Extraer id y data de la respuesta del Backend 1
    const dataFromBackend1 = resp1?.data ?? resp1;
    const id = resp1?.id ?? dataFromBackend1?.id;
    console.log(`\n✔ id capturado: ${id}`);

    // ── Paso 2 ───────────────────────────────────────────────
    let resp2;
    try {
      resp2 = await paso2Generate(dataFromBackend1);
    } catch (e) {
      logError(2, '/api/generate', e);
      process.exit(1);
    }

    // ── Paso 3 ───────────────────────────────────────────────
    let resp3;
    try {
      resp3 = await paso3Presentation(resp2);
    } catch (e) {
      logError(3, '/presentation', e);
      process.exit(1);
    }

    // ── Resultado final ──────────────────────────────────────
    const url = resp3?.url;
    console.log('\n' + '★'.repeat(60));
    console.log('  RESULTADO FINAL');
    console.log('★'.repeat(60));
    console.log(JSON.stringify({ id, url }, null, 2));

  } catch (e) {
    logError(1, 'Backend 1', e);
    process.exit(1);
  }
};

run();
