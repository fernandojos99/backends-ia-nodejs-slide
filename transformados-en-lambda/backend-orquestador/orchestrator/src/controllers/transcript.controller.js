// controllers/orchestrator.controller.js

/**
 * ============================================================================
 * ORCHESTRATOR CONTROLLER
 * ============================================================================
 *
 * Este controlador funciona como un orquestador entre 3 backends:
 *
 * 1. Backend de transcripts
 * 2. Backend de generación de contenido
 * 3. Backend de generación de presentaciones
 *
 * Flujo general:
 *
 * Cliente
 *    │
 *    ▼
 * Backend Orchestrator
 *    │
 *    ├── Backend 1 → Transcripts
 *    │
 *    ├── Backend 2 → Generate
 *    │
 *    └── Backend 3 → Presentation
 *    │
 *    ▼
 * Respuesta final { url, id }
 *
 * ============================================================================
 */

import { procesarArchivo, procesarTexto } from '../services/transcript.service.js';
import { generateContent } from '../services/generate.service.js';
import { createPresentation } from '../services/presentation.service.js';

/**
 * Template por defecto utilizado cuando el cliente
 * no envía un templateId personalizado.
 */
const DEFAULT_TEMPLATE_ID = '19tZ2h16AjgSykT5bLOLPzS-0RiR-La4F6u6xfTeDgA8';

/**
 * ============================================================================
 * HELPER — SEPARADOR VISUAL PARA LOGS
 * ============================================================================
 *
 * Se utiliza para hacer más legibles los logs en:
 * - Local
 * - Docker
 * - AWS Lambda
 * - CloudWatch
 *
 * @param {string} label
 */
const sep = (label) => {
  console.log('\n' + '═'.repeat(60));
  console.log(`  ${label}`);
  console.log('═'.repeat(60));
};

/**
 * ============================================================================
 * HELPER — NORMALIZACIÓN DE VARIABLES
 * ============================================================================
 *
 * Normaliza las variables enviadas por el cliente.
 *
 * Soporta 2 formatos:
 *
 * 1. Variables simples
 *
 * {
 *   variables: ["cliente", "riesgo"]
 * }
 *
 * 2. Variables con significado
 *
 * {
 *   variablesConSignificado: [
 *     {
 *       variable: "cliente",
 *       meaning: "Nombre del cliente"
 *     }
 *   ]
 * }
 *
 * Prioridad:
 *
 *   1. variablesConSignificado
 *   2. variables
 *   3. ninguna
 *
 * Retorna un fragmento listo para mezclarse
 * dentro del objeto data.
 *
 * @param {string[]|undefined} variables
 * @param {{ variable: string, meaning: string }[]|undefined} variablesConSignificado
 *
 * @returns {Object}
 */
const buildVariablesFragment = (
  variables,
  variablesConSignificado
) => {

  /**
   * Caso:
   * variablesConSignificado
   */
  if (
    Array.isArray(variablesConSignificado) &&
    variablesConSignificado.length > 0
  ) {

    return {
      variablesConSignificado
    };
  }

  /**
   * Caso:
   * variables simples
   */
  if (
    Array.isArray(variables) &&
    variables.length > 0
  ) {

    return {
      variables
    };
  }

  /**
   * Caso:
   * no vienen variables
   */
  return {};
};

/**
 * ============================================================================
 * ORCHESTRATOR PRINCIPAL
 * ============================================================================
 *
 * Coordina el flujo completo entre:
 *
 * 1. Backend de transcript
 * 2. Backend de generación
 * 3. Backend de presentación
 *
 * @param {Object} transcriptResponse
 *        Respuesta completa del Backend 1
 *
 * @param {string} templateId
 *        TemplateId recibido del cliente
 *        o el default.
 *
 * @param {Object} variablesFragment
 *        {
 *          variables
 *        }
 *
 *        o
 *
 *        {
 *          variablesConSignificado
 *        }
 *
 *        o {}
 *
 * @returns {Promise<{url: string, id: number}>}
 */
const orchestrate = async (
  transcriptResponse,
  templateId,
  variablesFragment = {}
) => {

  /**
   * ==========================================================================
   * PASO 1 — RESPUESTA BACKEND TRANSCRIPTS
   * ==========================================================================
   */

  sep('PASO 1 — Respuesta Backend 1 (Transcripts)');

  console.log(
    JSON.stringify(transcriptResponse, null, 2)
  );

  /**
   * Soporta:
   *
   * {
   *   data: {...}
   * }
   *
   * y también:
   *
   * {
   *   id: 1,
   *   ...
   * }
   */
  const data = transcriptResponse?.data ?? transcriptResponse;

  const id =
    transcriptResponse?.id ??
    data?.id;

  console.log(`\n✔ id capturado  : ${id}`);
  console.log(`✔ templateId    : ${templateId}`);

  console.log(
    `✔ variables     :`,
    JSON.stringify(variablesFragment)
  );

  /**
   * Validaciones internas
   */
  if (!id) {
    throw new Error(
      'No se encontró "id" en la respuesta del Backend 1'
    );
  }

  if (!data) {
    throw new Error(
      'No se encontró "data" en la respuesta del Backend 1'
    );
  }

  /**
   * ==========================================================================
   * ENRIQUECER DATA
   * ==========================================================================
   *
   * Se mezclan las variables enviadas por el cliente
   * dentro del objeto data antes de llamar
   * al backend de generación.
   */

  const enrichedData = {
    ...data,
    ...variablesFragment,
  };

  /**
   * ==========================================================================
   * PASO 2 — BACKEND GENERATE
   * ==========================================================================
   */

  const generateResponse =
    await generateContent(enrichedData);

  sep('PASO 2 — Respuesta Backend 2 /api/generate');

  console.log(
    JSON.stringify(generateResponse, null, 2)
  );

  /**
   * ==========================================================================
   * PREPARAR PAYLOAD PARA PRESENTATION
   * ==========================================================================
   *
   * Se inyecta/sobreescribe el templateId
   * antes de llamar al backend de presentaciones.
   */

  const presentationPayload = {
    ...generateResponse,
    templateId,
  };

  console.log(
    `\n✔ templateId inyectado en payload: ${templateId}`
  );

  /**
   * ==========================================================================
   * PASO 3 — BACKEND PRESENTATION
   * ==========================================================================
   */

  const presentationResponse =
    await createPresentation(presentationPayload);

  sep('PASO 3 — Respuesta Backend 3 /presentation');

  console.log(
    JSON.stringify(presentationResponse, null, 2)
  );

  /**
   * Validar URL final
   */
  const { url } = presentationResponse;

  if (!url) {
    throw new Error(
      'El backend de presentación no devolvió "url"'
    );
  }

  /**
   * ==========================================================================
   * RESULTADO FINAL
   * ==========================================================================
   */

  sep('RESULTADO FINAL');

  console.log(
    JSON.stringify({ id, url }, null, 2)
  );

  return {
    url,
    id
  };
};

/**
 * ============================================================================
 * CONTROLLER — PROCESS FILE
 * ============================================================================
 *
 * Procesa un archivo Word enviado por el cliente.
 *
 * Entrada esperada:
 *
 * multipart/form-data
 *
 * Body:
 *
 * {
 *   proyecto: string,
 *   templateId?: string,
 *   variables?: string[],
 *   variablesConSignificado?: [
 *     {
 *       variable: string,
 *       meaning: string
 *     }
 *   ]
 * }
 *
 * File:
 *
 * file
 *
 * Flujo:
 *
 * Archivo Word
 *    ↓
 * procesarArchivo()
 *    ↓
 * orchestrate()
 *    ↓
 * Respuesta final
 */
export const processFile = async (req, res) => {

  try {

    const {
      proyecto,
      templateId,
      variables,
      variablesConSignificado
    } = req.body;

    const file = req.file;

    /**
     * Validaciones
     */
    if (!file) {
      return res.status(400).json({
        error: 'No se recibió ningún archivo Word'
      });
    }

    if (!proyecto) {
      return res.status(400).json({
        error: 'El campo "proyecto" es requerido'
      });
    }

    /**
     * Resolver templateId
     */
    const resolvedTemplateId =
      templateId || DEFAULT_TEMPLATE_ID;

    /**
     * Normalizar variables
     */
    const variablesFragment =
      buildVariablesFragment(
        variables,
        variablesConSignificado
      );

    console.log(
      `\n[processFile] Proyecto: ${proyecto} | Archivo: ${file.originalname} | templateId: ${resolvedTemplateId}`
    );

    /**
     * Backend transcript
     */
    const transcriptResponse =
      await procesarArchivo(file, proyecto);

    /**
     * Orquestación completa
     */
    const result =
      await orchestrate(
        transcriptResponse,
        resolvedTemplateId,
        variablesFragment
      );

    return res.status(200).json(result);

  } catch (error) {

    const detail =
      error?.response?.data ||
      error.message;

    console.error(
      '\n[processFile] ✖ ERROR:',
      JSON.stringify(detail, null, 2)
    );

    return res.status(500).json({
      error: 'Error procesando el archivo',
      detail
    });
  }
};

/**
 * ============================================================================
 * CONTROLLER — PROCESS TEXT
 * ============================================================================
 *
 * Procesa texto plano enviado por el cliente.
 *
 * Entrada esperada:
 *
 * {
 *   proyecto: string,
 *   transcript: string,
 *   templateId?: string,
 *   variables?: string[],
 *   variablesConSignificado?: [
 *     {
 *       variable: string,
 *       meaning: string
 *     }
 *   ]
 * }
 *
 * Flujo:
 *
 * Texto
 *    ↓
 * procesarTexto()
 *    ↓
 * orchestrate()
 *    ↓
 * Respuesta final
 */
export const processText = async (req, res) => {

  try {

    const {
      proyecto,
      transcript,
      templateId,
      variables,
      variablesConSignificado
    } = req.body;

    /**
     * Validaciones
     */
    if (!transcript) {
      return res.status(400).json({
        error: 'El campo "transcript" es requerido'
      });
    }

    if (!proyecto) {
      return res.status(400).json({
        error: 'El campo "proyecto" es requerido'
      });
    }

    /**
     * Resolver templateId
     */
    const resolvedTemplateId =
      templateId || DEFAULT_TEMPLATE_ID;

    /**
     * Normalizar variables
     */
    const variablesFragment =
      buildVariablesFragment(
        variables,
        variablesConSignificado
      );

    console.log(
      `\n[processText] Proyecto: ${proyecto} | Chars: ${transcript.length} | templateId: ${resolvedTemplateId}`
    );

    /**
     * Backend transcript
     */
    const transcriptResponse =
      await procesarTexto(
        transcript,
        proyecto
      );

    /**
     * Orquestación completa
     */
    const result =
      await orchestrate(
        transcriptResponse,
        resolvedTemplateId,
        variablesFragment
      );

    return res.status(200).json(result);

  } catch (error) {

    const detail =
      error?.response?.data ||
      error.message;

    console.error(
      '\n[processText] ✖ ERROR:',
      JSON.stringify(detail, null, 2)
    );

    return res.status(500).json({
      error: 'Error procesando el texto',
      detail
    });
  }
};