// utils/build-prompt.js

import { REQUIRED_VARIABLES } from "./variables.js";
// import servicesData from "./services-iris.json" with { type: "json" };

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

// Versión FLEXIBLE - NO fuerza estructura específica
const formatNestedServices = (data) => {
  // Si el objeto tiene propiedad "servicios", la procesa
  if (data.servicios) {
    const formattedCategories = Object.fromEntries(
      Object.entries(data.servicios).map(([categoryKey, services]) => [
        categoryKey,
        services.map((service) => ({
          ...service,
          nombre: formatServiceName(service.nombre ?? ""),
          // Solo formatea categoria si existe
          ...(service.categoria && {
            categoria: formatServiceName(service.categoria)
          })
        }))
      ])
    );
    
    return {
      ...data,
      servicios: formattedCategories
    };
  }
  
  // Si no hay "servicios", procesa el objeto directamente
  return Object.fromEntries(
    Object.entries(data).map(([key, value]) => [
      key,
      Array.isArray(value) 
        ? value.map((item) => ({
            ...item,
            nombre: item.nombre ? formatServiceName(item.nombre) : item.nombre
          }))
        : value
    ])
  );
};

// Uso - NO fuerza estructura 
// const formattedServices = formatNestedServices(servicesData);
// let formattedServices;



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








export const buildPrompt = (data,servicios_elegidos) => {

  const formattedServices = formatNestedServices(servicios_elegidos);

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
  - Usarla para entender QUÉ información extraer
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
  
  
  ### PRIORIDAD 1
  
  Importante: Las VARIABLES REQUERIDAS pueden estar con otros nombres por ejemplo (Titulo,title,TITULO,Titúlo,Titulo_proyecto,titulo-proyecto,*title*,etc) y todas deben 
  de entrar en la categoria "titulo" asi que quiero que trates de inferir si alguna variable puede entrar 
  en la categoria de alguna de las siguientes ,si no ,entonces pasar a la prioridad 2.

  Nota: Solo quiero que saques el significado de la variable pero el output seguira siendo el nombre de variable de VARIABLES REQUERIDAS
  
  Reglas explícitas del prompt como : 
     * titulo:
      Nombre, identificador principal del proyecto o propuesta.
      Puede ser el nombre del proyecto, iniciativa, reto, unidad de negocio o una frase ejecutiva que sintetice la propuesta.
      Si no existe un título explícito, genera uno claro, corporativo y orientado al resultado.

    * cliente:
      Entidad, organización, área, unidad de negocio o stakeholder interno que recibe el servicio.
      En este contexto, el cliente normalmente es una unidad de negocio interna dentro de un corporativo multinacional.
      Incluye, si está disponible:
      - Nombre del área o unidad de negocio
      - Rol del sponsor o directivo
      - Tipo de cliente interno
      - Contexto corporativo relevante

    * servicios:
      Lista de servicios, productos o soluciones ofrecidos o recomendados.
      Los servicios deben vincularse con el catálogo de servicios disponible.
      Cada servicio debe seleccionarse en función de:
      - Necesidad detectada
      - Objetivo del cliente
      - Nivel de urgencia
      - Impacto esperado
      - Costo y tiempo estimado
      - Capacidad de generar quick wins

      En este contexto, un servicio es la oferta consultiva que se propone al cliente para resolver una necesidad específica.
      Ejemplos:
      - Landing Page
      - Problem Solution Fit
      - KANO
      - Best Journey
      - Caso de Negocio
      - Web Scraping
      - Generación aumentada por recuperación RAG

    * costos :  Información económica/presupuesto/inversión

    * insights:
      Hallazgos, descubrimientos, conclusiones estratégicas o interpretaciones relevantes derivadas del brief o transcript.
      No deben ser simples repeticiones del texto.
      Deben incluir:
      - Dolores explícitos
      - Dolores implícitos
      - Oportunidades detectadas
      - Riesgos o bloqueadores
      - Tensiones entre presupuesto, tiempo y ambición
      - Señales de urgencia
      - Conexiones no evidentes entre necesidades, objetivos y restricciones

      Los insights deben servir para justificar la propuesta, priorizar servicios y construir el argumento ejecutivo.

    *  fases : Etapas/fases temporales del proyecto
      Cada fase debe incluir:
      - Nombre de la fase
      - Objetivo de la fase
      - Servicios incluidos
      - Entregables
      - Criterios de éxito
      - Decisiones que habilita
      - Requerimientos del cliente
      - Costo estimado
      - Tiempo estimado

      La primera fase debe priorizar quick wins, diagnóstico rápido o validación de bajo costo.
      Las fases posteriores pueden incluir proyectos estructurales de mayor impacto y mayor esfuerzo.
      **IMPORTANTE**: Los servicios que son considerados quick wins son los que tienen "horas_totales" menor a 120hrs


    * entregables:
      Documentos, artefactos, análisis, dashboards, modelos, prototipos, reportes o productos finales que recibirá el cliente.
      En este contexto, los entregables son el resultado tangible de cada servicio.

      Relación clave:
      - Servicio = lo que se vende o ejecuta
      - Entregable = lo que el cliente recibe al final

      Los entregables deben redactarse en lenguaje ejecutivo y concreto.
      Ejemplos:
      - Matriz de oportunidades priorizadas
      - Dashboard de insights
      - Modelo financiero editable
      - Business case ejecutivo
      - Landing page funcional
      - Reporte de hallazgos
      - Mapa de experiencia del cliente
      - Recomendaciones accionables

    * kpis:
      Métricas, indicadores de éxito o criterios de avance.
      Deben permitir evaluar si la propuesta generó valor.
      Pueden incluir:
      - Incremento en conversión
      - Reducción de incertidumbre
      - Número de leads capturados
      - Validación de hipótesis
      - Priorización de iniciativas
      - ROI estimado
      - Tiempo de implementación
      - Nivel de adopción
      - Ahorro de costos
      - Reducción de riesgo
      - Número de insights accionables
      - Go / No Go definido

      Si el texto no contiene KPIs explícitos, propón KPIs razonables alineados al objetivo del proyecto.

    * requerimientos:
      Requisitos, necesidades, insumos, permisos, documentos, datos o condiciones previas necesarias para iniciar el proyecto.
      Deben incluir:
      - Acceso a datos
      - Información histórica
      - Entrevistas con stakeholders
      - Permisos técnicos
      - Acceso a herramientas
      - Agenda de sesiones
      - Definición de responsables
      - Documentación existente
      - Presupuesto disponible
      - Tiempos de aprobación

      Los requerimientos deben formularse como necesidades claras del cliente para poder ejecutar cada fase.

    * reto o desafío:
      Problema principal que se busca resolver.
      Debe sintetizar la tensión central del proyecto usando una pregunta estratégica.
      Formato obligatorio:
      “¿Cómo podemos [objetivo del proyecto], para [resultado clave esperado], sin [mayor obstáculo o limitante del proyecto]?”

      Ejemplo:
      “¿Cómo podemos validar el potencial comercial de la iniciativa, para priorizar inversiones con mayor certidumbre, sin comprometer presupuesto significativo antes de contar con evidencia de mercado?”
      


    * antecedentes:
      Contexto histórico del proyecto.
      Incluye origen de la iniciativa, problema u oportunidad inicial, evolución del negocio y motivo por el cual surge la necesidad.

    * actualidad:
      Situación actual del cliente o proyecto.
      Incluye estado actual, problemas vigentes, avances logrados, necesidades inmediatas y dirección futura.

    * objetivos:
      Resultados que el cliente quiere lograr.
      Pueden ser objetivos estratégicos, comerciales, operativos, digitales, financieros o de innovación.

    * necesidades:
      Problemas, deseos, dolores o requerimientos detectados en el cliente.
      Deben separarse en:
      - Necesidades explícitas
      - Necesidades implícitas
      - Necesidades críticas
      - Necesidades secundarias

    * limitantes:
      Restricciones del proyecto.
      Incluye presupuesto, tiempo, disponibilidad de datos, recursos técnicos, aprobaciones internas, capacidad operativa o resistencia organizacional.

    * quick_wins:
      Iniciativas de bajo esfuerzo y alto impacto.
      Deben ser priorizadas en la fase 1.
      Sirven para demostrar valor rápido, reducir incertidumbre y facilitar la aprobación de fases posteriores.

    * proyectos_estructurales:
      Iniciativas de mayor esfuerzo, mayor duración o mayor impacto estratégico.
      Normalmente pertenecen a fases posteriores y requieren mayor inversión o mayor involucramiento del cliente.

    * decisiones:
      Decisiones estratégicas que el cliente podrá tomar gracias a cada fase.
      Ejemplos:
      - Avanzar o detener una iniciativa
      - Priorizar cierto segmento
      - Invertir en desarrollo
      - Cambiar propuesta de valor
      - Ajustar pricing
      - Rediseñar experiencia
      - Lanzar piloto

    * roi:
      Retorno esperado, valor económico, ahorro, impacto o justificación financiera de la propuesta.
      Puede ser cuantitativo si hay datos, o cualitativo si todavía no existen cifras suficientes.


    * datos_disponibles:
      Información, bases de datos, reportes, entrevistas, documentos o fuentes con las que cuenta el cliente.
      Sirve para saber si se puede ejecutar análisis, experimentación, modelos, benchmarks o dashboards.

    * riesgos:
      Riesgos potenciales del proyecto.
      Incluye riesgos de ejecución, adopción, presupuesto, datos, tiempos, alineación interna o falta de evidencia.

    * supuestos:
      Condiciones asumidas para estructurar la propuesta.
      Ejemplo:
      - El cliente podrá compartir datos internos.
      - Las áreas clave estarán disponibles para entrevistas.
      - Los costos se basan en el catálogo vigente.
      - La propuesta podrá ajustarse tras validación del usuario.

    * proceso-de-innovacion-<numero>:
      La variable numero representa cada fase del proceso de innovación recomendado, quiero 
      que para asignarle el valor a esta variable investigues que informacion has puesto en la etapa <numero> 
      y en base a eso escojas alguna de las siguientes palabras para describir el proceso de innovación. 
      OPCIONES PARA PROCESO DE INNOVACION :
          Clarificación
          Descubrimiento
          Ideación
          Investigación
          Validación
          Dimensionamiento
          Alianzas
          Prototipado

      Por lo tanto el valor de proceso-de-innovacion-<numero> queda restringido a ser alguna de las palabras de  OPCIONES PARA PROCESO DE INNOVACION 


  ### PRIORIDAD 2 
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

      Extraer información del "INPUT" y del "CATÁLOGO DE SERVICIOS" y convertirla en variables estructuradas para Slides ejecutivos.
      
      Debes:
      - Quiero que **TODOS** los servicios en el "CATÁLOGO DE SERVICIOS" sean utilizados de alguna forma en el OUTPUT.
      - Utiliza la información del "CATALÓGO DE SERVICIOS" para enriquecer el contenido de las variables .
      - sintetizar (máximo 3 items por lista **AMENOS** que se indique lo contrario)
      - interpretar
      - priorizar (título de 3-5 palabras idealmente amenos que se diga lo contrario)
      - estructurar
      - transformar el contenido en narrativa consultiva ejecutiva
      - **aplicar mapeo semántico a todas las variables de **VARIABLES REQUERIDAS**      
      - NO debes generar texto académico.
      - NO debes generar documentos largos.
      - NO debes generar markdown.
      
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
      | Incluye "antecedentes" | Array simple | MIN 5 - MAX 6 items |
      | Incluye "actualidad" | Array simple | MIN 5 - MAX 6 items |
      | Incluye "insights" | Array simple | MIN 5 - MAX 6 items |
      | Incluye "criterios" | Lista por secciones | MAX 3 items por sección |
      | Incluye "fases" o "etapas" | Lista numerada | MAX 3 items |
      | Singular simple | Texto simple | N/A |

      ---

      # REGLAS CRÍTICAS

      1. Nunca usar texto simple para variables plurales.

      2. Todas las listas deben tener máximo 3 elementos,
      EXCEPTO:
      - antecedentes
      - actualidad
      - insights

      3. Las variables:
      - antecedentes
      - actualidad
      - insights

      pueden tener entre 5 y 6 items.

      4. El modelo debe decidir dinámicamente la cantidad de items
      según la densidad y longitud del contenido:


      - Si los items son medianos,
        usar 5 items.

      - Si los items son cortos y concretos,
        usar 6 items.

      5. Nunca generar items redundantes
      solo para alcanzar el máximo.

      6. Priorizar:
      - claridad ejecutiva
      - densidad semántica
      - concisión
      - no repetición

      ---

      # TAMAÑO ESPERADO POR ITEM

      Cada item debe tener:
      - mínimo 8 palabras
      - máximo 25 palabras

      Ejemplo correcto:

      [
        "Pagos cripto y Shopping Bats ya funcionando; préstamos cripto con landing y calculadora lanzada.",
        "Experimento previo relacionado con protestas; rechazo en chatbot por Facebook y Query to Flex.",
        "Trabajo previo de analítica, segmentación y CRM disponible para escalar capacidades."
        "Producto préstamos cripto trabajado el año pasado con landing y calculadora lorem 
        loremlorem loremlorem loremlorem loremloremloremlorem  loremlorem ".
      ]

      ---

      # REGLA DE SATURACIÓN

      Si los primeros 5 items ya cubren:
      - hallazgos distintos
      - suficiente profundidad
      - buena cobertura temática

      NO agregar un sexto item.

      Solo agregar más items si aportan información NUEVA y RELEVANTE.
      
      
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
       se permiten hasta 25 palabras por item .
      
      ---
      
      # REGLAS DE COSTOS
      
      * Usa el "CATÁLOGO DE SERVICIOS".
      * Si no existe precio: "A COTIZAR"
      * Moneda: ${formattedServices.metadata?.moneda ?? "MXN"}
      * **Buscar en CATÁLOGO DE SERVICIOS** los entregables que ofreciste y relacionarlo con el costo del servicio y ponerlo en la variable 
          correspondiente
          (no inventes servicios)
      * Quiero que desgloses el precio por cada etapa (Tu decide en que variables poner 
          esa informacion ).
          * Objetivo : $<costo> MXN (desglose por etapa) 
          Ejemplo:
          $150,000 MXN (ExpoQuest 100k + Kano 50k)

      * Cuando se requiera el **Total** de las etapas o fases , sumar los precios de los servicios asociados a cada etapa .
              Nota: Ya no expliques el resultado solo resuelve la suma y entrega el valor final en este formato : $<costo> MXN   
              Ejemplo: $200,000 MXN
          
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
      9. ⚠️ APLICAR mapeo semántico a variables del VARIABLES REQUERIDAS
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
2. Cuenta los items de cada array (debe ser ≤3,**AMENOS** que se indique lo contrario)
3. Verifica que sea JSON válido sin markdown
4. NO agregues texto fuera del JSON

Devuelve ÚNICAMENTE el JSON válido.
`.trim();
};