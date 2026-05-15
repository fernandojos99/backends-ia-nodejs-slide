// services/generate.service.js

import OpenAI from "openai";
import { buildPrompt } from "../utils/build-prompt.js";
import { personalityLLM } from "../utils/personality-LLM.js";

const openai = new OpenAI({
  apiKey: "sk-c63fd66f6dd14ee2b4900f3bdc593d44",
  baseURL: "https://api.deepseek.com",
});

// data = { id, proyecto, resumen,resumen_estructurado, variables: [{ variable, meaning || null  }] }
// si el usuario no envió ninguna → buildPrompt usará REQUIRED_VARIABLES
// El customPrompt nisiquiera se envia desde el controller. (checar en un futuro)
export const generarContenido = async (data, customPrompt) => {
  try {
    const completion = await openai.chat.completions.create({
      model: "deepseek-v4-flash",

      messages: [
        {
          role: "system",
          content: customPrompt || personalityLLM,
        },
        {
          role: "user",
          content: buildPrompt(data),
        },
      ],

      response_format: { type: "json_object" },
    });

    const message = completion.choices?.[0]?.message;
    const content = message?.content;

    console.log("\nRespuesta cruda del modelo:", completion);
    console.log("Mensaje del modelo:", JSON.stringify(message, null, 2));

    if (!content) {
      throw new Error("El modelo no devolvió contenido en message.content");
    }

    let parsed;

    try {
      parsed = JSON.parse(content);
    } catch (parseError) {
      console.error("Error al parsear JSON del modelo:", parseError);
      console.error("Contenido recibido:", content);

      throw new Error("La respuesta del modelo no es JSON válido");
    }

    return parsed;
  } catch (error) {
    console.error("Error en generarContenido:", error);
    throw error;
  }
};