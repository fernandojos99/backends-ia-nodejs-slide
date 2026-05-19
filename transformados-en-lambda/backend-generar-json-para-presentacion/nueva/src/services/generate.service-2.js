// services/generate.service.js

import OpenAI from "openai";
import { buildPrompt } from "../utils/build-prompt.js";
import { personalityLLM } from "../utils/personality-LLM.js";
import { buildPromptAnalizaServicios } from "../utils/build-prompt-analizar-servicios.js";

const openai = new OpenAI({
  apiKey: "sk-c63fd66f6dd14ee2b4900f3bdc593d44",
  baseURL: "https://api.deepseek.com",
});

// data = { proyecto, templateId, transcript, variables: [{ variable, meaning }] }
// variables puede ser [] si el usuario no envió ninguna → buildPrompt usará REQUIRED_VARIABLES
export const generarContenido = async (data, customPrompt) => {
  try {

    // =========================================
    // PRIMERA LLAMADA A LA API
    // ========================================= 

    const firstCompletion = await openai.chat.completions.create({
      model: "deepseek-v4-flash",

      messages: [
        {
          role: "system",
          content: customPrompt || personalityLLM,
        },
        {
          role: "user",
          content: buildPromptAnalizaServicios(data),
        },
      ],

      response_format: { type: "json_object" },
    });


  
    const firstMessage = firstCompletion.choices?.[0]?.message;
    const firstContent = firstMessage?.content;


    // =========================================
    //        SEGUNDADA LLAMADA A LA API
    // ========================================


    if (!firstContent) {
      throw new Error("El modelo no devolvió contenido en la primera llamada");
    }


    // Validamos que el contenido de la primera llamada sea un JSON válido antes de continuar
    let firstParsed;
    try {
      firstParsed = JSON.parse(firstContent);
    } catch (parseError) {
      console.error("Error al parsear JSON de la primera llamada:", parseError);
      console.error("Contenido recibido:", firstContent);
      throw new Error("La respuesta del modelo no es JSON válido");
    }
    console.log("Primera llamada completada, JSON obtenido:", firstParsed);




    // Preparamos el prompt que incluirá el JSON de la primera respuesta
    const secondPrompt = buildPrompt(data,JSON.stringify(firstParsed, null, 2));




    // Segunda llamada a la API utilizando el resultado de la primera llamada
    const secondCompletion = await openai.chat.completions.create({
      model: "deepseek-v4-flash",

      messages: [
        {
          role: "system",
          content: customPrompt || personalityLLM,
        },
        {
          role: "user",
          content: secondPrompt,
        },
      ],

      response_format: { type: "json_object" },
    });

    const secondMessage = secondCompletion.choices?.[0]?.message;
    const secondContent = secondMessage?.content;

    // Validamos que el contenido de la segunda llamada sea un JSON válido antes de continuar
    if (!secondContent) {
      throw new Error("El modelo no devolvió contenido en la segunda llamada");
    }

    let secondParsed;

    try {
      secondParsed = JSON.parse(secondContent);
    } catch (parseError) {
      console.error("Error al parsear JSON de la segunda llamada:", parseError);
      console.error("Contenido recibido:", secondContent);
      throw new Error("La respuesta del modelo no es JSON válido en la segunda llamada");
    }

    console.log("La segunda  llamada completada, JSON obtenido:",secondParsed);

    // Retornamos un objeto que contiene ambas respuestas
    // return {
    //   // primeraRespuesta: firstParsed,
    //   // segundaRespuesta: secondParsed,
    //   // ambasRespuestas: [firstParsed, secondParsed]
    //   secondParsed
    // };

    return secondParsed ;
    
  } catch (error) {
    console.error("Error en generarContenido:", error);
    throw error;
  }
};