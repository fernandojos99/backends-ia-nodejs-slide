import { google } from 'googleapis';
import path from 'path';


/**
 * 
 * Authentication with Google APIs using a service 
 * account and a credentials JSON file.
 * This method is suitable for server-to-server interactions,
 * But I don't understand how work so , I won't use it 
 * 
 */

const auth = new google.auth.GoogleAuth({
  keyFile: path.join(process.cwd(), 'credentials.json'),
  scopes: [
    'https://www.googleapis.com/auth/presentations',
    'https://www.googleapis.com/auth/drive.file',
    'https://www.googleapis.com/auth/drive'
  ]
});

export const makePresentation = async (req, res) => {
  try {
    const { title, slides } = req.body;

    const slidesService = google.slides({ version: 'v1', auth });

    // 1. Crear la presentación
    const presentation = await slidesService.presentations.create({
      requestBody: { title }
    });
    const presentationId = presentation.data.presentationId;

    // 2. Obtener el slide inicial que Google crea automáticamente
    const pres = await slidesService.presentations.get({ presentationId });
    const firstSlide = pres.data.slides[0];

    const requests = [];

    slides.forEach((slide, index) => {
      const slideId = `slide_${index}`;
      const titleId = `title_${index}`;
      const bodyId = `body_${index}`;

      requests.push({
        createSlide: {
          objectId: slideId,
          insertionIndex: index + 1,
          slideLayoutReference: { predefinedLayout: 'TITLE_AND_BODY' },
          placeholderIdMappings: [
            { layoutPlaceholder: { type: 'TITLE', index: 0 }, objectId: titleId },
            { layoutPlaceholder: { type: 'BODY', index: 0 }, objectId: bodyId }
          ]
        }
      });

      requests.push({
        insertText: { objectId: titleId, insertionIndex: 0, text: slide.title }
      });

      requests.push({
        insertText: { objectId: bodyId, insertionIndex: 0, text: slide.content }
      });
    });

    // 3. Eliminar el slide vacío inicial
    requests.push({
      deleteObject: { objectId: firstSlide.objectId }
    });

    // 4. Ejecutar todo en un solo lote
    await slidesService.presentations.batchUpdate({
      presentationId,
      requestBody: { requests }
    });

    // 5. Compartir con tu cuenta personal
    const driveService = google.drive({ version: 'v3', auth });

    await driveService.permissions.create({
      fileId: presentationId,
      requestBody: {
        type: 'user',
        role: 'writer',
        emailAddress: 'fernando1trabajo@gmail.com'
      }
    });

    res.status(200).json({
      success: true,
      presentationId,
      url: `https://docs.google.com/presentation/d/${presentationId}/edit`
    });

  } catch (error) {
    console.error('Error creando presentación:', error);
    res.status(500).json({ error: 'Fallo al crear la presentación', details: error.message });
  }
};