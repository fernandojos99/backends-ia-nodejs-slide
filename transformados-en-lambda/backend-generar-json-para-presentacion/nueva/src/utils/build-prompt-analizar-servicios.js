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
const formattedServices = formatNestedServices(servicesData);

export const buildPromptAnalizaServicios = (data) => {

  return `
# OBJETIVO

Con base en la informacion del "INPUT" que es un transcript de una 
reunion quiero analices como experto que eres en innovacion y busques en 
el "CATÁLOGO DE SERVICIOS" de 3 a 9 servicios que puedan encajar con las necesidades, retos
desafios, etc que se expresaron en el transcript del "INPUT". 
De preferencia trata de que sean  mas de 4 pero si no encuentras suficientes servicios que encajen con el "INPUT" entonces selecciona 
los que mas se acerquen aunque no sean un match perfecto.

---

# CONTEXTO

Con tu respuesta voy a nutrir a otro agente y este va presentar una propuesta de servicios de 
innovación corporativa interna.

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

# REGLAS IMPORTANTES

* Usa el catálogo de servicios.
* Si no existe precio: "A COTIZAR"
* Moneda: ${formattedServices.metadata?.moneda ?? "MXN"}
* No inventes servicios
1. No inventar información crítica
2. No usar markdown
3. No devolver texto fuera del JSON
5. Usar DEFAULT si falta información
6. El JSON debe ser parseable
7. **No resumir los valores del json** - cada servicio debe tener su descripción, entregables, etc **COMPLETOS**.

---

# BREVE ENTRENAMIENTO PARA EL MODELO

Te voy a dar nombres de variables que te serviran para entender mejor el contexto del "INPUT" y asi puedas hacer un mejor match con los servicios del "CATÁLOGO DE SERVICIOS".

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

* costos:
Información económica/presupuesto/inversión

La primera fase debe priorizar quick wins, diagnóstico rápido o validación de bajo costo.
Las fases posteriores pueden incluir proyectos estructurales de mayor impacto y mayor esfuerzo.
**IMPORTANTE**: Los servicios que son considerados quick wins son los que tienen "horas_totales" menor o igual a  120hrs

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

* roi:
Retorno esperado, valor económico, ahorro, impacto o justificación financiera de la propuesta.
Puede ser cuantitativo si hay datos, o cualitativo si todavía no existen cifras suficientes.

* riesgos:
Riesgos potenciales del proyecto.
Incluye riesgos de ejecución, adopción, presupuesto, datos, tiempos, alineación interna o falta de evidencia.

---

# CATÁLOGO DE SERVICIOS

${JSON.stringify(formattedServices, null, 2)}

---

# INPUT

${JSON.stringify(data, null, 2)}

---
# Formato de respuesta esperado - RESPONDE SOLO CON EL JSON

{
  "servicios": [
    {
      "nombre": "Landing Page",
      "descripcion": "Desarrollo de página de aterrizaje para validar propuesta de valor",
      "objetivo": "Validar interés del mercado objetivo",
      "entregables": "Landing page funcional, Dashboard de métricas",
      "precio_fijo": 50000,
      "horas_totales": 80,
      "porque_lo_escogio": "Quick win que permite validar hipótesis rápidamente"
    },
    {
      "nombre": "Problem Solution Fit",
      "descripcion": "Validación de ajuste problema-solución",
      "objetivo": "Confirmar que la solución resuelve el problema identificado",
      "entregables": "Reporte de hallazgos, Matriz de oportunidades priorizadas",
      "precio_fijo": "A COTIZAR",
      "horas_totales": 60,
      "porque_lo_escogio": "Fundamental para reducir incertidumbre antes de inversiones mayores"
    }
  ],
  "costo_total": 50000
}
---

# FORMATO FINAL OBLIGATORIO

⚠️ VERIFICACIÓN FINAL ANTES DE GENERAR:

1 ¿El JSON es válido?
`.trim();
};