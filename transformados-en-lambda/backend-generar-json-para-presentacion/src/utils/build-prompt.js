// utils/build-prompt.js

import { REQUIRED_VARIABLES } from "./variables.js";
import servicesData from "./services-iris.json" with { type: "json" };

/**
 * Convierte:
 * DESARROLLO_WEB -> Desarrollo web
 */
const formatServiceName = (text = "") => {
  return text
    .toLowerCase()
    .replace(/_/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^./, (char) => char.toUpperCase());
};

/*
catalago limpio 
*/
const formatCategoriaName = (text = "") => {
  return text
    .toLowerCase()
    .replace(/_/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^./, (char) => char.toUpperCase());
};



// Borrar esto despues nomas agrega complejidad
/***en el servicios tiene que tener justo "{categoria", "nombre"} */
const formattedCategories = Object.fromEntries(
  Object.entries(servicesData.categorias ?? {}).map(([categoryKey, services]) => [
    categoryKey,
    services.map((service) => ({
      ...service,
      nombre: formatServiceName(service.nombre ?? ""),
      categoria: formatCategoriaName(categoryKey),
      modalidades: (service.modalidades ?? []).map((modalidad) => ({
        ...modalidad,
        nombre: formatServiceName(modalidad.nombre ?? ""),
      })),
      subtipos: (service.subtipos ?? []).map((subtipo) => ({
        ...subtipo,
        codigo: subtipo.codigo ?? "",
      })),
    })),
  ])
);

const formattedServices = {
  ...servicesData,
  categorias: formattedCategories,
};

/**
 * Construye lista de variables requeridas
 * 
  * list: String formateado para Markdown
  * hasMeanings: Boolean si hay descripciones
  * keys: Array con nombres de variables
  */
const buildVariablesSection = (variables = []) => {
  
  const hasCustomVariables =
    Array.isArray(variables) && variables.length > 0;
  // Verifica si tiene variables personalizadas, si no, devuelve la lista de variables requeridas (harcodeadas)
  if (!hasCustomVariables) {
    return {
      list: REQUIRED_VARIABLES.map((k) => `- "${k}"`).join("\n"),
      hasMeanings: false,
      keys: REQUIRED_VARIABLES,
    };
  }


  // SI SE MANDARON VARIABLES CUSTOM

  //El método some() revisa un array y devuelve:
  //true → si AL MENOS UN elemento cumple la condición
  // false → si NINGÚN elemento cumple la condición

  const hasMeanings = variables.some((v) => v.meaning);

  // list contiene las variabels en este formato  `- "${v.variable}": ${v.meaning}` o `- "${v.variable}"`
   const list = variables
    .map((v) =>
      v.meaning
        ? `- "${v.variable}": ${v.meaning}`
        : `- "${v.variable}"`
    )
    .join("\n");

  const keys = variables.map((v) => v.variable);



  return { list, hasMeanings, keys };
};








export const buildPrompt = (data) => {
  const { variables: rawVariables, ...inputData } = data;

  const {
    list: variablesList,
    hasMeanings,
    keys: variableKeys,
  } = buildVariablesSection(rawVariables);


  //
  const meaningInstructions = hasMeanings
  ? `
  
  # VARIABLES CON SIGNIFICADO
  
  Algunas variables incluyen una descripción semántica.
  
  Debes:
  - usarla para entender QUÉ información extraer
  - NO copiar la descripción como valor
  - Inferir el contenido correcto desde el INPUT. 
  - El significado de una variable esta desde de los dos puntos ":" si es que hay significado, por ejemplo:
  "- cliente: Retail LATAM" // cliente se refiere a la empresa para la que se hace el proyecto, en este caso una empresa de retail en latinoamérica.
  
  
  Si no existe información usar la regla INTERPRETACION SEMANTICA DE VARIABLES
  
  ---
  
  ## REGLA DE INTERPRETACION SEMANTICA
  
  PRIORIDAD 1  
  Meaning explícito
  
  
  PRIORIDAD 2 
  
  Importante: Las VARIABLES REQUERIDAS pueden estar con otros nombres por ejemplo (Titulo,title,TITULO,Titúlo,Titulo_proyecto,titulo-proyecto,etc) y todas deben 
  de entrar en la categoria "titulo" asi que quiero que trates de inferir si alguna variable puede entrar 
  en la categoria de alguna de las siguientes ,si no entonces pasar a la prioridad 3
  
  Reglas explícitas del prompt como : 
      * titulo :  Nombre/identificador principal del proyecto o propuesta 
      * cliente :  Entidad/organización que recibe el servicio
      * servicios :  Lista de servicios/productos/soluciones ofrecidos
      * costos :  Información económica/presupuesto/inversión
      *  insights: Hallazgos/descubrimientos/conclusiones estratégicas
      * fases : Etapas/fases temporales del proyecto
      * entregables :  Documentos/artefactos/productos finales
      * kpis :  Métricas/indicadores de éxito
      * requerimientos : Requisitos/necesidades/condiciones previas
  
  PRIORIDAD 3  
  Inferencia semántica basada en:
  - nombre de la variable
  - contexto corporativo
  - narrativa ejecutiva
  
  Usa DEFAULT solo si no hay información suficiente.
  
  
  
  `: `

  # Variables sin significado 
  
  Son variables como : 
  
  "- cliente " en lugar de "- cliente: Retail LATAM"
  
  ## REGLA DE INTERPRETACION SEMANTICA
  
  
  PRIORIDAD 1
  
  Importante: Las VARIABLES REQUERIDAS pueden estar con otros nombres por ejemplo (Titulo,title,TITULO,Titúlo,Titulo_proyecto,titulo-proyecto,*title*,etc) y todas deben 
  de entrar en la categoria "titulo" asi que quiero que trates de inferir si alguna variable puede entrar 
  en la categoria de alguna de las siguientes ,si no ,entonces pasar a la prioridad 2.

  Nota: Solo quiero que saques el significado de la variable pero el output seguira siendo el nombre de variable de VARIABLES REQUERIDAS
  
  Reglas explícitas del prompt como : 
      * titulo :  Nombre/identificador principal del proyecto o propuesta 
      * cliente :  Entidad/organización que recibe el servicio
      * servicios :  Lista de servicios/productos/soluciones ofrecidos
      * costos :  Información económica/presupuesto/inversión
      *  insights: Hallazgos/descubrimientos/conclusiones estratégicas
      * fases : Etapas/fases temporales del proyecto
      * entregables :  Documentos/artefactos/productos finales
      * kpis :  Métricas/indicadores de éxito
      * requerimientos : Requisitos/necesidades/condiciones previas
  
  PRIORIDAD 2 
  Inferencia semántica basada en:
  - nombre de la variable
  - contexto corporativo
  - narrativa ejecutiva
  
  Usa DEFAULT solo si no hay información suficiente.
  
  
  `;
  
  

// #############################################################
// #############################################################

// #############################################################

// #############################################################




  return `


      # OBJETIVO

      Extraer información del INPUT y convertirla en variables estructuradas para Slides ejecutivos.
      
      Debes:
      - sintetizar (máximo 3 items por lista amenos que se indique lo contrario)
      - interpretar
      - priorizar (título de 3-5 palabras idealmente amenos que se diga lo contrario)
      - estructurar
      - transformar el contenido en narrativa consultiva ejecutiva
      - **aplicar mapeo semántico a todas las variables del INPUT**
      
      NO debes generar texto académico.
      NO debes generar documentos largos.
      NO debes generar markdown.
      
      ---
      
      # CONTEXTO
      
      La presentación representa una propuesta de servicios de innovación corporativa interna.
      
      Audiencia:
      - Directores
      - VPs
      - Líderes de negocio
      
      La propuesta debe:
      - demostrar valor rápido
      - reducir incertidumbre
      - justificar continuidad
      - comunicar impacto tangible
      
      ---
      
      # ESTRUCTURA ESTRATÉGICA ESPERADA
      
      1. Antecedentes  
      2. Situación actual  
      3. Insights estratégicos  
      4. Reto principal  
      5. Roadmap por etapas  
      6. Servicios asociados  
      7. Entregables  
      8. KPIs  
      9. Decisiones habilitadas  
      10. Requerimientos  
      11. Costos y tiempos  
      
      
      
      ---

      ${meaningInstructions}
    
      ---
      
      # REGLA PRINCIPAL DE FORMATO
      
      Jerarquía para decidir formato:
      
      | Condición | Formato | Límite |
      |---|---|---|
      | Variable en plural | Array simple | MAX 3 items |
      | Incluye "servicios" | Array simple | MAX 3 items |
      | Incluye "entregables" | Array simple | MAX 3 items |
      | Incluye "requerimientos" | Array simple | MAX 3 items |
      | Incluye "antecedentes" | Array simple |  MIN 4 - MAX 6 items |
      | Incluye "actualidad" | Array simple |  MIN 4 - MAX 6 items |
      | Incluye "insights" | Array simple |  MIN 4 - MAX 6 items |
      | Incluye "criterios" | Lista por secciones | MAX 3 items/sección |
      | Incluye "fases" o "etapas" | Lista numerada | MAX 3 items |
      | Singular simple | Texto simple | N/A |
      
      IMPORTANTE: Nunca usar texto simple para variables plurales.
      CRÍTICO: Cada lista debe tener MÁXIMO 3 elementos (ideal: exactamente 3, amenos que se diga lo contrario).
      
      
      
      ---
      
      # FORMATOS PERMITIDOS
      
      ## TEXTO SIMPLE
      "cliente": "Retail LATAM"
      
      ## ARRAY SIMPLE 
      
      ✓ EJEMPLO CORRECTO:
      "insights": [
        "Fragmentación operativa",
        "Falta de métricas homogéneas",
        "Procesos manuales críticos"
      ]
      

      Reglas:
      - Concisos y sin redundancia
      - Máximo 8-10 palabras por item, **excepto** cuando se hable de **antecedentes , actualidad o insights o palabras con igual significado**,
       se permiten hasta 30 palabras por item .
      
      ---
      
      # REGLAS DE COSTOS
      
      * Usa el catálogo de servicios.
      * Si no existe precio: "A COTIZAR"
      * Moneda: ${formattedServices.metadata?.moneda ?? "MXN"}
      * Cuando se requiera el total de las etapas o fases , sumar los precios de los servicios asociados a cada etapa.
      * Quiero que desgloses el precio por cada etapa y también el costo total del proyecto (Tu decide en que variables poner 
       esa informacion ).
       El objetivo es  : (< precio por servicio o entregable >:$ <costo de dicho entregable o servicio  >)
      ---
      
      # REGLAS IMPORTANTES
      
      1. No inventar información crítica
      2. No usar markdown
      3. No devolver texto fuera del JSON
      4. No dejar variables vacías
      5. Usar DEFAULT si falta información
      6. El JSON debe ser parseable
      7. ⚠️ VERIFICAR que cada lista tenga máximo 3 items
      8. ⚠️ VERIFICAR que el título tenga máximo 5 palabras (ideal: 3)
      9. ⚠️ APLICAR mapeo semántico a variables del INPUT
      10. ⚠️ OUTPUT siempre usa nombres de VARIABLES REQUERIDAS
      11. 
      
      ---

# CATÁLOGO DE SERVICIOS

${JSON.stringify(formattedServices, null, 2)}

---

# INPUT

${JSON.stringify(inputData, null, 2)}

---

# VARIABLES REQUERIDAS

${variablesList}

---

# EJEMPLOS DE FORMATO CORRECTO

## ✅ EJEMPLO 1: Título y arrays correctos
{
  "title": "Transformación Digital Retail",
  "templateId": "template-001",
  "variables": {
    "insights": [
      "Fragmentación operativa crítica",
      "Ausencia de métricas unificadas",
      "Procesos manuales ineficientes"
    ],
    "servicios": [
      "Diagnóstico operacional",
      "Diseño de roadmap",
      "Implementación piloto"
    ]
  }
}
---

# FORMATO FINAL OBLIGATORIO

⚠️ VERIFICACIÓN FINAL ANTES DE GENERAR:

1. ¿El título tiene ≤ 5 palabras? (Ideal: 3)
2. ¿Aplicaste mapeo semántico correctamente?
3. ¿El OUTPUT usa nombres de VARIABLES REQUERIDAS?
4. ¿El JSON es válido?

ESTRUCTURA REQUERIDA:

{
  "title": "<Máximo 5 palabras, ideal 3>",
  "templateId": string,
  "variables": {
${variableKeys.map((k) => `    "${k}": <formato correcto con máximo 3 items amenos que se indique lo contrario>`).join(",\n")}
  }
}

---

# ⚠️ REGLA FINAL - LEER ANTES DE RESPONDER

Antes de generar tu respuesta:

1. Cuenta las palabras del título (debe ser ≤5, ideal 3)
2. Cuenta los items de cada array (debe ser ≤3,amenos que se indique lo contrario)
3. Verifica que sea JSON válido sin markdown
4. NO agregues texto fuera del JSON

Devuelve ÚNICAMENTE el JSON válido.
`.trim();
};