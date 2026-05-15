import supabase from '../config/supabaseClient.js';
import ApiError from '../utils/ApiError.js';

class TranscriptRepository {

  /**
   * Crea un nuevo transcript.
   * @param {Object} transcriptData
   * @param {string} transcriptData.proyecto
   * @param {string} transcriptData.resumen
   * @param {Object} transcriptData.resumen_estructurado
   * @returns {Promise<Object>} Transcript creado.
   */
  async crear({ proyecto, resumen, resumen_estructurado }) {
    const { data, error } = await supabase
      .from('transcript')
      .insert({ proyecto, resumen, resumen_estructurado })
      .select()
      .single();

    if (error) {
      throw new ApiError(`Error al guardar transcript: ${error.message}`, 500);
    }

    return data;
  }

  /**
   * Obtiene todos los transcripts.
   * @returns {Promise<Object[]>}
   */
  async obtenerTodos() {
    const { data, error } = await supabase
      .from('transcript')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      throw new ApiError(`Error al obtener transcripts: ${error.message}`, 500);
    }

    return data;
  }

  /**
   * Obtiene un transcript por su ID.
   * @param {number} id
   * @returns {Promise<Object|null>}
   */
  async obtenerPorId(id) {
    const { data, error } = await supabase
      .from('transcript')
      .select('*')
      .eq('id', id)
      .single();

    if (error && error.code !== 'PGRST116') {
      throw new ApiError(`Error al obtener transcript: ${error.message}`, 500);
    }

    return data ?? null;
  }

  /**
   * Obtiene transcripts por nombre de proyecto.
   * @param {string} proyecto
   * @returns {Promise<Object[]>}
   */
  async obtenerPorProyecto(proyecto) {
    const { data, error } = await supabase
      .from('transcript')
      .select('*')
      .eq('proyecto', proyecto)
      .order('created_at', { ascending: false });

    if (error) {
      throw new ApiError(`Error al obtener transcripts por proyecto: ${error.message}`, 500);
    }

    return data;
  }

  /**
   * Elimina un transcript por su ID.
   * @param {number} id
   * @returns {Promise<Object|null>}
   */
  async eliminar(id) {
    const { data, error } = await supabase
      .from('transcript')
      .delete()
      .eq('id', id)
      .select()
      .single();

    if (error) {
      throw new ApiError(`Error al eliminar transcript: ${error.message}`, 500);
    }

    return data ?? null;
  }
}

export default new TranscriptRepository();