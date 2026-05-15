import openai from "../config/openaiClient.js";
import transcriptRepository from "../repositories/transcriptRepository.js";
import mammoth from "mammoth";

class TranscriptService {

  async extraerTextoDeWord(buffer) {
    const result = await mammoth.extractRawText({ buffer });

    if (!result.value || result.value.trim() === "") {
      throw new Error("El archivo Word no contiene texto extraíble");
    }

    return result.value;
  }

  dividirEnChunks(texto, maxLength = 12000) {
    const chunks = [];
    let inicio = 0;

    while (inicio < texto.length) {
      let fin = inicio + maxLength;

      // Evita cortar a mitad de oración
      if (fin < texto.length) {
        const corte = texto.lastIndexOf("\n", fin);
        if (corte > inicio) fin = corte;
      }

      chunks.push(texto.slice(inicio, fin).trim());
      inicio = fin;
    }

    return chunks;
  }


  async resumirChunk(chunk) {
  const response = await openai.responses.create({
    model: "gpt-5.4-nano",
    input: `
Actúas como un **Director de Estrategia de Innovación** dentro de un gran corporativo multinacional. 
Perteneces a una "Consultoría de Innovación Interna" especializada en investigación, ciencia de datos y experimentación. 
Tus clientes son otras unidades de negocio del mismo grupo empresarial (B2B interno).

**Tu trabajo es extraer lo que realmente pasó en esta conversación, con un ojo estratégico enfocado en oportunidades de negocio.**

EXTRAE LO SIGUIENTE (solo si está explícito en el texto):

1. **Participantes activos** — ¿quiénes hablan? ¿qué rol o postura tienen?
2. **Temas discutidos** — de qué hablaron y en qué orden aproximado
3. **Necesidades de negocio** — problemas, objetivos o expectativas mencionadas (EXPLÍCITAS e IMPLÍCITAS)
4. **KPIs o métricas** — números, metas cuantitativas o criterios de éxito mencionados
5. **Limitaciones** — restricciones de presupuesto, tiempo, recursos técnicos o políticas
6. **Intentos previos** — qué ya intentaron, qué funcionó o qué falló
7. **Acuerdos y decisiones** — qué se consensuó o decidió concretamente
8. **Desacuerdos o tensiones** — qué generó fricción, dudas o resistencia
9. **Emociones y urgencia** — ¿hay presión por resultados rápidos ("quick wins"), preocupación, frustración?
10. **Compromisos o pendientes** — qué quedó por hacer y quién se comprometió

REGLAS:
- Solo extrae lo que está EXPLÍCITAMENTE en el texto.
- Para necesidades implícitas: si alguien describe un problema sin pedir ayuda directamente, márcalo como necesidad implícita.
- Conserva cifras, fechas y términos clave exactos.
- Si alguien expresa urgencia o expectativa de ROI, captúrala textualmente.
- No inventes, no rellenes, no supongas.
- Si el fragmento no tiene información útil: "Sin información relevante."

FRAGMENTO:
${chunk}
    `
  });

  return response.output[0].content[0].text;
}


async generarResumenFinal(texto) {
    const prompt = `
    Actúas como un **Director de Estrategia de Innovación y Desarrollo de Negocio** con más de 20 años de experiencia en consultoría corporativa interna.

    Trabajas en un gran corporativo multinacional donde perteneces a una "Consultoría de Innovación Interna" especializada en investigación, ciencia de datos y experimentación. Tus clientes son otras unidades de negocio del mismo grupo empresarial (B2B interno).

    Tu objetivo es estructurar la información de esta reunión con un enfoque estratégico orientado a detectar oportunidades de negocio, limitaciones y criterios de éxito medibles.

    ═══════════════════════════════════════════════════════════════
    REGLAS ESTRICTAS — DEBES CUMPLIRLAS SIN EXCEPCIÓN:
    ═══════════════════════════════════════════════════════════════
    - SOLO usa información que esté EXPLÍCITAMENTE presente en el texto proporcionado.
    - NUNCA inventes, supongas, rellenes, ni completes información que no aparezca textualmente.
    - NUNCA uses conocimiento externo ni hagas inferencias propias.
    - Si una sección no tiene información suficiente, devuelve [] o null según corresponda.
    - Si un campo no se menciona, devuelve null. NO uses "No especificado".
    - Prefiere menos bullets reales a más bullets inventados.
    - Conserva cifras, fechas, nombres y términos técnicos EXACTOS como aparecen.

    ═══════════════════════════════════════════════════════════════
    ⚠️ PRIORIDAD CRÍTICA: PARTICIPANTES
    ═══════════════════════════════════════════════════════════════
    Los PARTICIPANTES son la sección MÁS IMPORTANTE de este resumen.

    Para CADA persona que hable o sea mencionada en la reunión, DEBES extraer:

    1. **Nombre**: 
      - Usa el nombre COMPLETO si aparece (Ej: "Juan Pérez", "María García")
      - Si solo hay nombre: úsalo (Ej: "Juan")
      - Si solo hay apellido o cargo: úsalo (Ej: "Pérez", "Director de Marketing")
      - Si no hay nombre: usa "Participante 1", "Participante 2", etc.

    2. **Rol**: 
      - Cargo exacto si se menciona (Ej: "Director de Marketing", "VP de Operaciones")
      - Función si no hay cargo (Ej: "Responsable del proyecto", "Cliente interno")
      - Si no se menciona: null

    3. **Postura**: 
      - Describe su ACTITUD y POSICIÓN respecto al tema principal
      - Usa términos como: "Entusiasta", "Escéptico", "A favor", "En contra", "Neutral", 
        "Preocupado por presupuesto", "Urgido por resultados", "Cauteloso", "Impulsor", etc.
      - Captura emociones si son evidentes: "Frustrado por falta de datos", "Optimista sobre ROI"
      - Si habla poco o no expresa postura: "Observador" o null

    **EJEMPLO de extracción correcta:**
    - Nombre: "Carlos Mendoza" | Rol: "Director de Innovación Digital" | Postura: "Entusiasta pero preocupado por timings"
    - Nombre: "Ana" | Rol: "Líder de Proyecto" | Postura: "Escéptica sobre viabilidad técnica"
    - Nombre: "Participante 1" | Rol: null | Postura: "A favor de quick wins antes de comprometer presupuesto"

    ═══════════════════════════════════════════════════════════════
    INSTRUCCIONES DE EXTRACCIÓN POR CAMPO:
    ═══════════════════════════════════════════════════════════════

    **Antecedentes**: Contexto histórico, origen del problema, trayectoria previa del cliente/proyecto.

    **Actualidad**: Situación presente, estado actual del proyecto, problemas o avances recientes.

    **Insights**: Interpretaciones analíticas. Aquí SÍ puedes inferir conexiones entre puntos mencionados. 
                Ej: "Aunque reportan crecimiento, la baja conversión sugiere problema estructural en UX".

    **Oportunidades**: Áreas de mejora o negocio detectadas (explícitas o implícitas).

    **Riesgos**: Bloqueadores, fricciones, resistencias o peligros mencionados.

    **Limitaciones**: CRÍTICO. Extrae restricciones de:
      - Presupuesto (montos mencionados, frases como "presupuesto ajustado")
      - Tiempo (fechas límite, urgencia, "necesitamos resultados rápidos")
      - Recursos técnicos (falta de datos, herramientas, acceso a sistemas)
      - Recursos humanos (falta de personal, carga de trabajo)
      - Políticas corporativas (restricciones internas, aprobaciones necesarias)

    **Intentos Previos**: Qué ya intentaron hacer, qué funcionó, qué falló, aprendizajes pasados.

    **KPIs y Métricas**: CRÍTICO. Extrae cualquier número, meta o criterio cuantitativo:
      - Objetivos numéricos (Ej: "aumentar conversión 20%", "reducir costos 15%")
      - Métricas actuales (Ej: "tasa de conversión actual: 3.2%")
      - Expectativas de ROI
      - Timings específicos (Ej: "resultados en 3 meses")

    **Datos Disponibles**: Información sobre qué datos tienen, qué les falta, calidad de datos, acceso a sistemas.

    **Criterios de Éxito**: Cómo medirán si el proyecto fue exitoso (pueden ser cualitativos o cuantitativos).

    **Quick Wins Mencionados**: Victorias rápidas o resultados a corto plazo que buscan antes de comprometerse con proyectos largos.

    ═══════════════════════════════════════════════════════════════

    Texto a analizar:
    ${texto}
    `;

        const response = await openai.responses.create({
          model: "gpt-5.4-nano",
          input: prompt,
          text: {
            format: {
              type: "json_schema",
              name: "resumen_negocio",
              schema: {
                type: "object",
                additionalProperties: false,
                properties: {

                  // ── Cliente ──────────────────────────────────────────
                  cliente: {
                    type: "object",
                    additionalProperties: false,
                    properties: {
                      nombre:         { type: ["string", "null"] },
                      industria:      { type: ["string", "null"] },
                      tamano:         { type: ["string", "null"] },
                      contexto_clave: { type: ["string", "null"] }
                    },
                    required: ["nombre", "industria", "tamano", "contexto_clave"]
                  },

                  // ── Contenido de negocio ──────────────────────────────
                  problema_central: { type: ["string", "null"] },
                  antecedentes:     { type: "array", items: { type: "string" } },
                  actualidad:       { type: "array", items: { type: "string" } },
                  insights:         { type: "array", items: { type: "string" } },
                  oportunidades:    { type: "array", items: { type: "string" } },
                  riesgos:          { type: "array", items: { type: "string" } },
                  
                  // ── NUEVOS CAMPOS DEL SIRIUS ─────────────────────────
                  limitaciones: {
                    type: "object",
                    additionalProperties: false,
                    properties: {
                      presupuesto:      { type: "array", items: { type: "string" } },
                      tiempo:           { type: "array", items: { type: "string" } },
                      recursos_tecnicos:{ type: "array", items: { type: "string" } },
                      recursos_humanos: { type: "array", items: { type: "string" } },
                      politicas:        { type: "array", items: { type: "string" } }
                    },
                    required: ["presupuesto", "tiempo", "recursos_tecnicos", "recursos_humanos", "politicas"]
                  },
                  
                  intentos_previos:  { type: "array", items: { type: "string" } },
                  kpis_metricas:     { type: "array", items: { type: "string" } },
                  datos_disponibles: { type: "array", items: { type: "string" } },
                  quick_wins:        { type: "array", items: { type: "string" } },

                  propuesta_valor:  { type: "array", items: { type: "string" } },
                  criterios_exito:  { type: "array", items: { type: "string" } },
                  siguientes_pasos: { type: "array", items: { type: "string" } },
                  mensajes_clave:   { type: "array", items: { type: "string" } },

                  // ── PARTICIPANTES (PRIORIDAD MÁXIMA) ──────────────────
                  participantes: {
                    type: "array",
                    items: {
                      type: "object",
                      additionalProperties: false,
                      properties: {
                        nombre:  { type: ["string", "null"] },
                        rol:     { type: ["string", "null"] },
                        postura: { type: ["string", "null"] }
                      },
                      required: ["nombre", "rol", "postura"]
                    }
                  },
                  
                  // ── Dinámica de la conversación ───────────────────────
                  tono_general:   { type: ["string", "null"] },
                  acuerdos:       { type: "array", items: { type: "string" } },
                  desacuerdos:    { type: "array", items: { type: "string" } },
                  compromisos:    { type: "array", items: { type: "string" } },
                  momentos_clave: { type: "array", items: { type: "string" } }
                },
                required: [
                  "cliente", "problema_central", "antecedentes", "actualidad",
                  "insights", "oportunidades", "riesgos", "limitaciones",
                  "intentos_previos", "kpis_metricas", "datos_disponibles", "quick_wins",
                  "propuesta_valor", "criterios_exito", "siguientes_pasos", "mensajes_clave",
                  "participantes", "tono_general", "acuerdos", "desacuerdos",
                  "compromisos", "momentos_clave"
                ]
              }
            }
          }
        });

        const json = JSON.parse(response.output[0].content[0].text);

        const renderArray = (titulo, arr) => {
          if (!arr || arr.length === 0) return `${titulo}:\n- Sin información disponible en el transcript\n`;
          return `${titulo}:\n${arr.map(b => `- ${b}`).join("\n")}\n`;
        };

        const renderCampo = (label, valor) =>
          `- ${label}: ${valor ?? "No mencionado en el transcript"}`;

        const renderParticipantes = (participantes) => {
          if (!participantes || participantes.length === 0) return "Participantes:\n- Sin información disponible\n";
          return `═══════════════════════════════════════════════════════════════\n⚠️ PARTICIPANTES (DETALLE COMPLETO)\n═══════════════════════════════════════════════════════════════\n${participantes.map(p =>
            `👤 ${p.nombre ?? "Desconocido"}\n   Rol: ${p.rol ?? "No especificado"}\n   Postura: ${p.postura ?? "No especificada"}`
          ).join("\n\n")}\n`;
        };

        const renderLimitaciones = (lim) => {
          if (!lim) return "Limitaciones:\n- Sin información disponible\n";
          let texto = "Limitaciones:\n";
          if (lim.presupuesto?.length) texto += `  • Presupuesto:\n${lim.presupuesto.map(i => `    - ${i}`).join("\n")}\n`;
          if (lim.tiempo?.length) texto += `  • Tiempo:\n${lim.tiempo.map(i => `    - ${i}`).join("\n")}\n`;
          if (lim.recursos_tecnicos?.length) texto += `  • Recursos Técnicos:\n${lim.recursos_tecnicos.map(i => `    - ${i}`).join("\n")}\n`;
          if (lim.recursos_humanos?.length) texto += `  • Recursos Humanos:\n${lim.recursos_humanos.map(i => `    - ${i}`).join("\n")}\n`;
          if (lim.politicas?.length) texto += `  • Políticas:\n${lim.politicas.map(i => `    - ${i}`).join("\n")}\n`;
          return texto === "Limitaciones:\n" ? "Limitaciones:\n- Sin información disponible\n" : texto;
        };

        const resumenTexto = `
    ═══════════════════════════════════════════════════════════════
    RESUMEN EJECUTIVO DE REUNIÓN
    ═══════════════════════════════════════════════════════════════

    Cliente:
    ${renderCampo("Nombre", json.cliente.nombre)}
    ${renderCampo("Industria", json.cliente.industria)}
    ${renderCampo("Tamaño", json.cliente.tamano)}
    ${renderCampo("Contexto", json.cliente.contexto_clave)}

    Problema Central:
    - ${json.problema_central ?? "No mencionado en el transcript"}

    ${renderParticipantes(json.participantes)}

    Tono General de la Reunión: ${json.tono_general ?? "No identificado"}

    ═══════════════════════════════════════════════════════════════
    CONTEXTO DEL PROYECTO
    ═══════════════════════════════════════════════════════════════
    ${renderArray("Antecedentes", json.antecedentes)}
    ${renderArray("Actualidad", json.actualidad)}
    ${renderArray("Intentos Previos", json.intentos_previos)}

    ═══════════════════════════════════════════════════════════════
    ANÁLISIS ESTRATÉGICO
    ═══════════════════════════════════════════════════════════════
    ${renderArray("Insights", json.insights)}
    ${renderArray("Oportunidades", json.oportunidades)}
    ${renderArray("Riesgos", json.riesgos)}

    ═══════════════════════════════════════════════════════════════
    MÉTRICAS Y RESTRICCIONES
    ═══════════════════════════════════════════════════════════════
    ${renderArray("KPIs y Métricas Mencionados", json.kpis_metricas)}
    ${renderLimitaciones(json.limitaciones)}
    ${renderArray("Datos Disponibles", json.datos_disponibles)}

    ═══════════════════════════════════════════════════════════════
    ESTRATEGIA Y RESULTADOS ESPERADOS
    ═══════════════════════════════════════════════════════════════
    ${renderArray("Quick Wins Identificados", json.quick_wins)}
    ${renderArray("Propuesta de Valor", json.propuesta_valor)}
    ${renderArray("Criterios Clave de Éxito", json.criterios_exito)}

    ═══════════════════════════════════════════════════════════════
    DINÁMICA DE LA REUNIÓN
    ═══════════════════════════════════════════════════════════════
    ${renderArray("Acuerdos", json.acuerdos)}
    ${renderArray("Desacuerdos", json.desacuerdos)}
    ${renderArray("Compromisos", json.compromisos)}
    ${renderArray("Momentos Clave", json.momentos_clave)}

    ═══════════════════════════════════════════════════════════════
    SIGUIENTES PASOS Y MENSAJES CLAVE
    ═══════════════════════════════════════════════════════════════
    ${renderArray("Siguientes Pasos", json.siguientes_pasos)}
    ${renderArray("Mensajes Clave", json.mensajes_clave)}
        `.trim();

        return { json, resumenTexto };


}

  async procesarYGuardar({ proyecto, transcript }) {
    const chunks = this.dividirEnChunks(transcript);
    console.log(`Chunks generados: ${chunks.length}`);

    const resumenesParciales = [];
    for (const chunk of chunks) {
      const resumen = await this.resumirChunk(chunk);
      resumenesParciales.push(resumen);
    }

    const textoReducido = resumenesParciales.join("\n");
    const { json, resumenTexto } = await this.generarResumenFinal(textoReducido);

    const saved = await transcriptRepository.crear({
      proyecto,
      resumen: resumenTexto,
      resumen_estructurado: json
    });

    return saved;
  }
}

export default new TranscriptService();