/*
* CREA LA PRESENTACION POR MEDIO DE TITLE Y BODY Y NO 
* POR MEDIO DE PLACEHOLDERS
*
* 
*/

import { google } from 'googleapis';

/**Use authentication with a refresh token stored in environment 
 * variables to create and populate a Google Slides presentation.
 * This one use a refresh token that never expires (unless revoked)
 * 
 * I chose this controller .
 * @returns 
 * 
 */


// ─── Auth OAuth con refresh token guardado ──────────────────────────────────
const getAuth = () => {
  const oauth2Client = new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    process.env.GOOGLE_REDIRECT_URI      // el mismo que usaste al generar el token
  );

  oauth2Client.setCredentials({
    refresh_token: process.env.GOOGLE_REFRESH_TOKEN,  // 🔑 nunca expira (salvo revocación)
  });

  return oauth2Client;
};

export const makePresentation = async (req, res) => {
  try {
    const { title, slides } = req.body;

    if (!title || !slides || !Array.isArray(slides)) {
      return res.status(400).json({ error: 'Se requiere title y slides[]' });
    }

    const auth          = getAuth();
    const slidesService = google.slides({ version: 'v1', auth });
    const driveService  = google.drive({ version: 'v3', auth });

    // ── 1. Crear presentación en TU Drive (opcionalmente en una carpeta) ──────
    const file = await driveService.files.create({
      requestBody: {
        name: title,
        mimeType: 'application/vnd.google-apps.presentation',
        parents: [process.env.GOOGLE_FOLDER_ID],  // carpeta en TU cuenta
      },
    });

    const presentationId = file.data.id;

    // ── 2. Obtener slide vacío inicial ────────────────────────────────────────
    const pres       = await slidesService.presentations.get({ presentationId });
    const firstSlide = pres.data.slides[0];
    const requests   = [];

    requests.push({ deleteObject: { objectId: firstSlide.objectId } });

    // ── 3. Construir slides ───────────────────────────────────────────────────
    slides.forEach((slide, index) => {
      const slideId = `slide_${index}`;
      const titleId = `title_${index}`;
      const bodyId  = `body_${index}`;

      requests.push({
        createSlide: {
          objectId: slideId,
          insertionIndex: index,
          slideLayoutReference: { predefinedLayout: 'TITLE_AND_BODY' },
          placeholderIdMappings: [
            { layoutPlaceholder: { type: 'TITLE', index: 0 }, objectId: titleId },
            { layoutPlaceholder: { type: 'BODY',  index: 0 }, objectId: bodyId  },
          ],
        },
      });

      requests.push({ insertText: { objectId: titleId, insertionIndex: 0, text: slide.title   } });
      requests.push({ insertText: { objectId: bodyId,  insertionIndex: 0, text: slide.content } });
    });

    await slidesService.presentations.batchUpdate({
      presentationId,
      requestBody: { requests },
    });


    await driveService.permissions.create({
      fileId: presentationId,
      requestBody: {
        type: 'anyone',
        role: 'writer',
      },
    });

    return res.status(200).json({
      success: true,
      presentationId,
      url: `https://docs.google.com/presentation/d/${presentationId}/edit`,
    });

  } catch (error) {
    console.error('Error creando presentación:', error);
    return res.status(500).json({
      error:   'Fallo al crear la presentación',
      details: error.message,
      
    });
  }
};