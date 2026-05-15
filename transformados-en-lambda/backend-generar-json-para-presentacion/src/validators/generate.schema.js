import { z } from "zod";

export const schema = z.object({

  data: z.object({

    id: z.number(),

    proyecto: z.string(),

    resumen: z.string(),

    resumen_estructurado: z.any().optional(),

    created_at: z.string(),

    // Variables opcionales simples
    variables: z.array(
      z.string()
    ).optional(),

    // Variables opcionales con significado
    variablesConSignificado: z.array(
      z.object({
        variable: z.string(),
        meaning: z.string()
      })
    ).optional()

  })

});