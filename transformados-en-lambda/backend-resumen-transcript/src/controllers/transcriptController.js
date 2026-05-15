import transcriptService from '../services/transcriptService.js';
import transcriptRepository from '../repositories/transcriptRepository.js';

const transcriptController = {


  // method to handle file uploads 
  async procesarArchivo(req, res) {
    try {
      const { proyecto } = req.body;

      if (!req.file) {
        return res.status(400).json({ error: "Se requiere un archivo Word (.docx)" });
      }

      if (!proyecto) {
        return res.status(400).json({ error: "El campo 'proyecto' es requerido" });
      }

      console.log(`📄 Extrayendo texto del archivo: ${req.file.originalname}`);
      const transcript = await transcriptService.extraerTextoDeWord(req.file.buffer);

      console.log(`🤖 Procesando transcript del proyecto: ${proyecto}`);
      const resultado = await transcriptService.procesarYGuardar({ proyecto, transcript });

      // descomentar para ver el transcript extraído antes de procesar, útil para debugging
      console.log(`✅ Archivo procesado y guardado con éxito para el proyecto: ${transcript}`);

      res.status(201).json({
        success: true,
        message: "Archivo procesado exitosamente",
        data: resultado
        //data: transcript // temporal para ver el transcript
      });

    } catch (error) {
      console.error("Error al procesar archivo:", error.message);
      res.status(500).json({ error: "Error al procesar el archivo", details: error.message });
    }
  },





  async procesar(req, res) {
    try {
      console.log("📥 Recibiendo solicitud para procesar transcript... procesar");
      const { proyecto, transcript } = req.body;

      if (!transcript || typeof transcript !== 'string' || transcript.trim() === '') {
        return res.status(400).json({ error: "El campo 'transcript' es requerido y debe ser texto" });
      }

      if (!proyecto) {
        return res.status(400).json({ error: "El campo 'proyecto' es requerido" });
      }

      console.log(`📄 Procesando transcript del proyecto: ${proyecto}`);

      const resultado = await transcriptService.procesarYGuardar({ proyecto, transcript });

      res.status(201).json({
        success: true,
        message: "Transcript procesado exitosamente",
        data: resultado
      });

    } catch (error) {
      console.error("Error al procesar transcript:", error.message);
      res.status(500).json({ error: "Error al procesar el transcript", details: error.message });
    }
  },

  async obtenerTodos(req, res) {
    try {
      const transcripts = await transcriptRepository.obtenerTodos();
      res.json({ success: true, data: transcripts, total: transcripts.length });
    } catch (error) {
      res.status(500).json({ error: "Error al obtener transcripts", details: error.message });
    }
  },

  async obtenerPorId(req, res) {
    try {
      const { id } = req.params;
      const transcript = await transcriptRepository.obtenerPorId(id);

      if (!transcript) {
        return res.status(404).json({ error: "Transcript no encontrado" });
      }

      res.json({ success: true, data: transcript });
    } catch (error) {
      res.status(500).json({ error: "Error al obtener transcript", details: error.message });
    }
  },

  async obtenerPorProyecto(req, res) {
    try {
      const { proyecto } = req.params;
      const transcripts = await transcriptRepository.obtenerPorProyecto(proyecto);
      res.json({ success: true, data: transcripts, total: transcripts.length });
    } catch (error) {
      res.status(500).json({ error: "Error al obtener transcripts por proyecto", details: error.message });
    }
  },

  async eliminar(req, res) {
    try {
      const { id } = req.params;
      const transcript = await transcriptRepository.eliminar(id);

      if (!transcript) {
        return res.status(404).json({ error: "Transcript no encontrado" });
      }

      res.json({ success: true, message: "Transcript eliminado exitosamente", data: transcript });
    } catch (error) {
      res.status(500).json({ error: "Error al eliminar transcript", details: error.message });
    }
  }
};

export default transcriptController;