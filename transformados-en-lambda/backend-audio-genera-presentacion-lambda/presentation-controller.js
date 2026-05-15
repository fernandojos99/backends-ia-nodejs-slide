/**
 * ============================================================
 * Google Slides Presentation Generator — v5
 * ============================================================
 *
 * Este módulo permite:
 *
 * 1. Crear presentaciones de Google Slides desde un template
 * 2. Editar presentaciones existentes
 * 3. Reemplazar placeholders dinámicos:
 *      {{nombre}}
 *      {{empresa}}
 *      {{objetivo}}
 *
 * 4. Reemplazar imágenes automáticamente
 * 5. Convertir arrays a listas con formato
 * 6. Eliminar slides automáticamente
 * 7. Hacer públicas las presentaciones generadas
 *
 * ============================================================
 * TECNOLOGÍAS UTILIZADAS
 * ============================================================
 *
 * - Node.js
 * - Express
 * - Google Slides API
 * - Google Drive API
 * - OAuth2 Google
 *
 * ============================================================
 * FLUJO GENERAL
 * ============================================================
 *
 * Cliente HTTP
 *      ↓
 * Endpoint Express
 *      ↓
 * Autenticación Google OAuth2
 *      ↓
 * Crear o abrir presentación
 *      ↓
 * Obtener slides
 *      ↓
 * Detectar placeholders
 *      ↓
 * Reemplazar texto/imágenes
 *      ↓
 * Ejecutar batchUpdate()
 *      ↓
 * Regresar URL de presentación
 *
 * ============================================================
 * VARIABLES DE ENTORNO NECESARIAS
 * ============================================================
 *
 * GOOGLE_CLIENT_ID=
 * GOOGLE_CLIENT_SECRET=
 * GOOGLE_REDIRECT_URI=
 * GOOGLE_REFRESH_TOKEN=
 * SLIDES_TEMPLATE_ID=
 *
 * ============================================================
 * MODOS DE OPERACIÓN
 * ============================================================
 *
 * A) Crear nueva presentación
 * --------------------------------
 * Se ejecuta cuando NO existe:
 *
 *    presentationId
 *
 * En este caso:
 * - Se copia el template
 * - Se genera una nueva presentación
 * - Se hacen reemplazos
 * - Se puede eliminar slides
 *
 *
 * B) Editar presentación existente
 * --------------------------------
 * Se ejecuta cuando SÍ existe:
 *
 *    presentationId
 *
 * En este caso:
 * - NO se crea copia
 * - Solo se modifica la presentación existente
 *
 *
 * ============================================================
 * TIPOS DE VARIABLES SOPORTADAS
 * ============================================================
 *
 * 1. Texto simple
 *
 * {
 *   titulo: "Hola mundo"
 * }
 *
 * → Reemplaza:
 *   {{titulo}}
 *
 *
 * 2. Números / booleanos
 *
 * {
 *   total: 45,
 *   activo: true
 * }
 *
 * → Se convierten a string
 *
 *
 * 3. Arrays simples
 *
 * {
 *   items: ["A", "B", "C"]
 * }
 *
 * → Se convierten a:
 *
 * • A
 * • B
 * • C
 *
 *
 * 4. Listas numeradas
 *
 * {
 *   items: {
 *     listStyle: "numbered",
 *     items: ["A", "B"]
 *   }
 * }
 *
 * →
 * 1. A
 * 2. B
 *
 *
 * 5. Listas por secciones
 *
 * {
 *   items: {
 *     listStyle: "sectioned",
 *     sections: [
 *       {
 *         title: "ETAPA 1",
 *         items: ["A", "B"]
 *       }
 *     ]
 *   }
 * }
 *
 * →
 * ETAPA 1
 * 1.1 A
 * 1.2 B
 *
 *
 * 6. Imágenes
 *
 * {
 *   logo: {
 *     type: "image",
 *     url: "https://..."
 *   }
 * }
 *
 * ============================================================
 */

import { google } from 'googleapis';


// ─────────────────────────────────────────────────────────────
// 🔐 AUTENTICACIÓN GOOGLE
// ─────────────────────────────────────────────────────────────

/**
 * Crea un cliente OAuth2 autenticado.
 *
 * Este cliente será utilizado para:
 *
 * - Google Slides API
 * - Google Drive API
 *
 * El refresh token permite generar nuevos access tokens
 * automáticamente sin intervención manual.
 */
const getAuth = () => {

  const oauth2Client = new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    process.env.GOOGLE_REDIRECT_URI
  );

  oauth2Client.setCredentials({
    refresh_token: process.env.GOOGLE_REFRESH_TOKEN,
  });

  return oauth2Client;
};


// ─────────────────────────────────────────────────────────────
// 📋 HELPERS PARA LISTAS
// ─────────────────────────────────────────────────────────────

/**
 * Convierte cualquier item a texto.
 *
 * Soporta:
 *
 * "Texto"
 *
 * o:
 *
 * {
 *   text: "Texto"
 * }
 */
const itemText = (item) =>
  typeof item === 'string'
    ? item
    : (item.text ?? String(item));


/**
 * Genera lista con bullets.
 *
 * Entrada:
 * ["A", "B"]
 *
 * Salida:
 * • A
 * • B
 */
const bulletList = (items, bullet = '•') =>
  items
    .map(i => `${bullet} ${itemText(i)}`)
    .join('\n');


/**
 * Genera lista numerada.
 *
 * Entrada:
 * ["A", "B"]
 *
 * Salida:
 * 1. A
 * 2. B
 */
const numberedList = (items, startAt = 1) =>
  items
    .map((item, i) => `${startAt + i}. ${itemText(item)}`)
    .join('\n');


/**
 * Genera listas numeradas por sección.
 *
 * Ejemplo:
 *
 * 1.1 Item
 * 1.2 Item
 * 2.1 Item
 */
const sectionedList = (
  sections,
  showSectionTitle = false,
  separator = '.'
) => {

  const lines = [];

  sections.forEach((section, sectionIdx) => {

    const sectionNum = sectionIdx + 1;

    // Mostrar título de sección
    if (showSectionTitle && section.title) {
      lines.push(section.title);
    }

    // Recorrer items de la sección
    (section.items ?? []).forEach((item, itemIdx) => {

      const itemNum = itemIdx + 1;

      lines.push(
        `${sectionNum}${separator}${itemNum} ${itemText(item)}`
      );
    });
  });

  return lines.join('\n');
};


// ─────────────────────────────────────────────────────────────
// 🔄 RESOLVER VARIABLES
// ─────────────────────────────────────────────────────────────

/**
 * Convierte cualquier variable a formato utilizable.
 *
 * Retorna:
 *
 * {
 *   type: 'text' | 'image',
 *   value: string
 * }
 *
 * Detecta automáticamente:
 *
 * - Texto
 * - Arrays
 * - Listas
 * - URLs de imagen
 * - Objetos imagen
 */
const resolveVariable = (
  value,
  defaultBullet = '•'
) => {

  // ─────────────────────────────────────────────
  // IMAGEN EXPLÍCITA
  // ─────────────────────────────────────────────
  //
  // {
  //   type: "image",
  //   url: "https://..."
  // }
  //
  if (
    value &&
    typeof value === 'object' &&
    !Array.isArray(value) &&
    value.type === 'image'
  ) {

    return {
      type: 'image',
      value: value.url ?? '',
    };
  }


  // ─────────────────────────────────────────────
  // AUTODETECTAR URL DE IMAGEN
  // ─────────────────────────────────────────────
  //
  // "https://dominio.com/logo.png"
  //
  if (typeof value === 'string') {

    try {

      const url = new URL(value);

      if (['http:', 'https:'].includes(url.protocol)) {

        const ext = url.pathname
          .split('.')
          .pop()
          .split('?')[0]
          .toLowerCase();

        const validExtensions = [
          'jpg',
          'jpeg',
          'png',
          'gif',
          'webp',
          'svg',
          'bmp',
          'tiff',
        ];

        if (validExtensions.includes(ext)) {

          return {
            type: 'image',
            value,
          };
        }
      }

    } catch {
      // No es URL válida
    }

    return {
      type: 'text',
      value,
    };
  }


  // ─────────────────────────────────────────────
  // PRIMITIVOS
  // ─────────────────────────────────────────────
  //
  // number
  // boolean
  // null
  //
  if (typeof value !== 'object' || value === null) {

    return {
      type: 'text',
      value: String(value ?? ''),
    };
  }


  // ─────────────────────────────────────────────
  // ARRAY SIMPLE → BULLETS
  // ─────────────────────────────────────────────
  //
  // ["A", "B"]
  //
  if (Array.isArray(value)) {

    return {
      type: 'text',
      value: bulletList(value, defaultBullet),
    };
  }


  // ─────────────────────────────────────────────
  // OBJETO CON listStyle
  // ─────────────────────────────────────────────

  const { listStyle } = value;

  switch (listStyle) {

    // ─────────────────────────
    // BULLET
    // ─────────────────────────
    case 'bullet':

      return {
        type: 'text',
        value: bulletList(
          value.items ?? [],
          value.bullet ?? defaultBullet
        ),
      };


    // ─────────────────────────
    // NUMBERED
    // ─────────────────────────
    case 'numbered':

      return {
        type: 'text',
        value: numberedList(
          value.items ?? [],
          value.startAt ?? 1
        ),
      };


    // ─────────────────────────
    // SECTIONED
    // ─────────────────────────
    case 'sectioned':

      return {
        type: 'text',
        value: sectionedList(
          value.sections ?? [],
          value.showSectionTitle ?? false,
          value.separator ?? '.'
        ),
      };


    // ─────────────────────────
    // OBJETO NO RECONOCIDO
    // ─────────────────────────
    default:

      return {
        type: 'text',
        value: JSON.stringify(value),
      };
  }
};


// ─────────────────────────────────────────────────────────────
// 🔎 DETECTAR PLACEHOLDERS DE IMAGEN
// ─────────────────────────────────────────────────────────────

/**
 * Extrae:
 *
 * "{{logo}}"
 *
 * → "logo"
 */
const extractPlaceholderName = (text = '') => {

  const match = text
    .trim()
    .match(/^\{\{(.+?)\}\}$/);

  return match
    ? match[1].trim()
    : null;
};


/**
 * Busca placeholders de imagen en los slides.
 *
 * IMPORTANTE:
 * Los placeholders de imagen deben estar en:
 *
 * element.description
 *
 * Ejemplo:
 *
 * {{logo}}
 */
const findImagePlaceholders = (slides = []) => {

  const results = [];

  for (const slide of slides) {

    for (const el of (slide.pageElements ?? [])) {

      const varName = extractPlaceholderName(
        el.description ?? ''
      );

      if (!varName) continue;

      results.push({

        slideId: slide.objectId,

        objectId: el.objectId,

        varName,

        size: {
          width: el.size?.width?.magnitude ?? 0,
          height: el.size?.height?.magnitude ?? 0,
        },

        transform: {
          scaleX: el.transform?.scaleX ?? 1,
          scaleY: el.transform?.scaleY ?? 1,
          translateX: el.transform?.translateX ?? 0,
          translateY: el.transform?.translateY ?? 0,
        },
      });
    }
  }

  return results;
};


// ─────────────────────────────────────────────────────────────
// 🗂️ ELIMINAR SLIDES
// ─────────────────────────────────────────────────────────────

/**
 * Determina qué slides eliminar.
 *
 * Soporta:
 *
 * slideIndexes
 * slideCount
 */
const getSlidesToDelete = (
  slides,
  slideIndexes,
  slideCount
) => {

  const total = slides.length;

  if (
    slideIndexes == null &&
    slideCount == null
  ) {
    return [];
  }

  let keepIndexes;

  // Mantener slides específicos
  if (
    Array.isArray(slideIndexes) &&
    slideIndexes.length > 0
  ) {

    keepIndexes = [...new Set(slideIndexes)]
      .filter(i => i >= 0 && i < total)
      .sort((a, b) => a - b);
  }

  // Mantener primeros N slides
  else if (
    typeof slideCount === 'number' &&
    slideCount > 0
  ) {

    keepIndexes = Array.from(
      {
        length: Math.min(slideCount, total),
      },
      (_, i) => i
    );
  }

  else {
    return [];
  }

  if (keepIndexes.length === 0) {

    throw new Error(
      'slideIndexes no contiene índices válidos.'
    );
  }

  const deleteIds = slides
    .filter((_, i) => !keepIndexes.includes(i))
    .map(s => s.objectId);

  return deleteIds;
};


/**
 * Construye requests deleteObject.
 */
const buildDeleteSlideRequests = (ids) =>
  ids.map(objectId => ({
    deleteObject: { objectId },
  }));


// ─────────────────────────────────────────────────────────────
// 🧩 BUILDERS DE REQUESTS
// ─────────────────────────────────────────────────────────────

/**
 * Reemplazar texto.
 */
const buildReplaceTextRequest = (
  varName,
  value
) => ({

  replaceAllText: {

    containsText: {
      text: `{{${varName}}}`,
      matchCase: false,
    },

    replaceText: value,
  },
});


/**
 * Eliminar elemento.
 */
const buildDeleteElementRequest = (
  objectId
) => ({

  deleteObject: {
    objectId,
  },
});


/**
 * Crear imagen en slide.
 */
const buildCreateImageRequest = (
  pageObjectId,
  imageUrl,
  transform,
  size,
  newObjectId
) => ({

  createImage: {

    objectId: newObjectId,

    url: imageUrl,

    elementProperties: {

      pageObjectId,

      size: {
        width: {
          magnitude: size.width,
          unit: 'EMU',
        },
        height: {
          magnitude: size.height,
          unit: 'EMU',
        },
      },

      transform: {
        scaleX: transform.scaleX,
        scaleY: transform.scaleY,
        translateX: transform.translateX,
        translateY: transform.translateY,
        unit: 'EMU',
      },
    },
  },
});


// ─────────────────────────────────────────────────────────────
// 🌐 HACER PÚBLICA LA PRESENTACIÓN
// ─────────────────────────────────────────────────────────────

/**
 * Da permisos públicos de escritura.
 */
const makePublic = async (
  driveService,
  fileId
) => {

  await driveService.permissions.create({

    fileId,

    requestBody: {
      role: 'writer',
      type: 'anyone',
    },
  });
};


// ─────────────────────────────────────────────────────────────
// 🎯 CONTROLADOR PRINCIPAL
// ─────────────────────────────────────────────────────────────

/**
 * Endpoint principal.
 *
 * POST /make-presentation
 */
export const makePresentation = async (
  req,
  res
) => {

  try {

    // ─────────────────────────────────────────
    // BODY
    // ─────────────────────────────────────────

    const {

      title = 'Presentación',

      templateId,

      presentationId: existingId,

      slideIndexes,

      slideCount,

      variables = {},

      listBullet = '•',

    } = req.body;


    // ─────────────────────────────────────────
    // SERVICIOS GOOGLE
    // ─────────────────────────────────────────

    const auth = getAuth();

    const slidesService = google.slides({
      version: 'v1',
      auth,
    });

    const driveService = google.drive({
      version: 'v3',
      auth,
    });


    let presentationId;

    let isNewPresentation = false;


    // ─────────────────────────────────────────
    // MODO EDITAR
    // ─────────────────────────────────────────

    if (existingId) {

      presentationId = existingId;

      isNewPresentation = false;

      console.log(
        `✏️ Editando: ${presentationId}`
      );
    }


    // ─────────────────────────────────────────
    // MODO CREAR
    // ─────────────────────────────────────────

    else {

      const TEMPLATE_ID =
        templateId
        ?? process.env.SLIDES_TEMPLATE_ID;

      // Copiar template
      const copy = await driveService.files.copy({

        fileId: TEMPLATE_ID,

        requestBody: {
          name: title,
        },
      });

      presentationId = copy.data.id;

      isNewPresentation = true;

      console.log(
        `✅ Copia creada: ${presentationId}`
      );

      // Hacer pública
      await makePublic(
        driveService,
        presentationId
      );
    }


    // ─────────────────────────────────────────
    // OBTENER PRESENTACIÓN
    // ─────────────────────────────────────────

    const pres =
      await slidesService.presentations.get({
        presentationId,
      });

    const slides = pres.data.slides ?? [];


    // ─────────────────────────────────────────
    // ELIMINAR SLIDES
    // ─────────────────────────────────────────

    let slideDeleteRequests = [];

    if (isNewPresentation) {

      const idsToDelete =
        getSlidesToDelete(
          slides,
          slideIndexes,
          slideCount
        );

      slideDeleteRequests =
        buildDeleteSlideRequests(
          idsToDelete
        );
    }


    // ─────────────────────────────────────────
    // SLIDES ACTIVOS
    // ─────────────────────────────────────────

    const deleteIds = new Set(
      slideDeleteRequests.map(
        r => r.deleteObject.objectId
      )
    );

    const activeSlides = slides.filter(
      s => !deleteIds.has(s.objectId)
    );


    // ─────────────────────────────────────────
    // CLASIFICAR VARIABLES
    // ─────────────────────────────────────────

    const textVars = {};

    const imageVars = {};

    for (const [key, value] of Object.entries(variables)) {

      const resolved =
        resolveVariable(
          value,
          listBullet
        );

      if (resolved.type === 'image') {

        imageVars[key] = resolved.value;
      }

      else {

        textVars[key] = resolved.value;
      }
    }


    // ─────────────────────────────────────────
    // DETECTAR PLACEHOLDERS IMAGEN
    // ─────────────────────────────────────────

    const imagePlaceholders =
      findImagePlaceholders(activeSlides);


    // ─────────────────────────────────────────
    // CONSTRUIR REQUESTS
    // ─────────────────────────────────────────

    const requests = [];


    // Eliminar slides
    requests.push(
      ...slideDeleteRequests
    );


    // Reemplazar texto
    for (const [varName, value] of Object.entries(textVars)) {

      requests.push(
        buildReplaceTextRequest(
          varName,
          value
        )
      );
    }


    // Reemplazar imágenes
    for (const placeholder of imagePlaceholders) {

      const imageUrl =
        imageVars[placeholder.varName];

      if (!imageUrl) continue;

      // Eliminar placeholder
      requests.push(
        buildDeleteElementRequest(
          placeholder.objectId
        )
      );

      // Crear imagen
      requests.push(
        buildCreateImageRequest(
          placeholder.slideId,
          imageUrl,
          placeholder.transform,
          placeholder.size,
          `img_${placeholder.objectId}`
        )
      );
    }


    // ─────────────────────────────────────────
    // EJECUTAR batchUpdate
    // ─────────────────────────────────────────

    if (requests.length > 0) {

      await slidesService.presentations.batchUpdate({

        presentationId,

        requestBody: {
          requests,
        },
      });
    }


    // ─────────────────────────────────────────
    // RESPUESTA
    // ─────────────────────────────────────────

    return res.json({

      success: true,

      mode:
        isNewPresentation
          ? 'created'
          : 'edited',

      presentationId,

      url:
        `https://docs.google.com/presentation/d/${presentationId}/edit`,

      stats: {

        totalSlidesInTemplate:
          slides.length,

        slidesDeleted:
          slideDeleteRequests.length,

        slidesKept:
          activeSlides.length,

        textReplacements:
          Object.keys(textVars).length,

        imageReplacements:
          imagePlaceholders.filter(
            p => imageVars[p.varName]
          ).length,

        skippedImages:
          imagePlaceholders.filter(
            p => !imageVars[p.varName]
          ).length,

        totalRequests:
          requests.length,

        isPublic:
          isNewPresentation,
      },
    });

  } catch (error) {

    console.error(
      '❌ Error en makePresentation:',
      error
    );

    return res.status(500).json({

      success: false,

      error: error.message,

      details: error.errors ?? null,
    });
  }
};