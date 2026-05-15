import { generarContenido } from "../services/generate.service.js";
import { schema } from "../validators/generate.schema.js";

export const generarResumen = async (req, res) => {
  try {

    // Validación base
    const parsed = schema.parse(req.body);

    // desestructuramos el body  
    const {
      id,
      proyecto,
      resumen,
      resumen_estructurado,
      created_at,
      variables,
      variablesConSignificado
    } = parsed.data;

    // ─────────────────────────────────────────────
    // Normalización de variables
    // 
    // Objetivo que las variables tengan este formato :
    //  variablesFinales = {
    //     variable: <variable>,
    //     meaning: < variable >.meaning || null
    //  }
    // ─────────────────────────────────────────────

    

    let variablesFinales = [];

    // Caso:
    // variablesConSignificado: [{ variable, meaning }]
    if (
      Array.isArray(variablesConSignificado) &&
      variablesConSignificado.length > 0
    ) {

      variablesFinales = variablesConSignificado.map((v) => ({
        variable: v.variable,
        meaning: v.meaning || null
      }));
    }

    // Caso:
    // variables: ["nombre", "edad"]
    else if (
      Array.isArray(variables) &&
      variables.length > 0
    ) {

      variablesFinales = variables.map((v) => ({
        variable: v,
        meaning: null
      }));
    }

    // Caso:
    // no vienen variables
    else {
      variablesFinales = [];
    }

    console.log("ID:", id);
    console.log("Proyecto:", proyecto);
    console.log("Resumen:", resumen);
    console.log("Resumen estructurado:", resumen_estructurado);
    console.log("Created at:", created_at);
    console.log("Variables normalizadas:", variablesFinales);

    const resultado = await generarContenido({
      id,
      proyecto,
      resumen,
      resumen_estructurado,
      created_at,
      variables: variablesFinales  // Llamamos la funcion con las variables normalizadas
    });

    return res.json(resultado);

  } catch (error) {

    console.error(error);

    if (error.name === "ZodError") {
      return res.status(400).json({
        error: "Error de validación",
        detalles: error.errors
      });
    }

    return res.status(500).json({
      error: "Error generando contenido"
    });
  }
};