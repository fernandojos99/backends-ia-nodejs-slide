// src/config/supabaseClient.js
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import ws from 'ws';

// Cargar variables de entorno
dotenv.config();

// Verificar variables
if (!process.env.SUPABASE_URL || !process.env.SUPABASE_KEY) {
  console.error('ERROR: Las variables SUPABASE_URL y SUPABASE_KEY deben estar definidas en .env');
  process.exit(1); // Detener la aplicación si faltan variables
}

// Crear cliente Supabase
const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_KEY,
  {
    // tuve que agregar el ws para que funcione el realtime, sino me tiraba el error: "WebSocket is not defined"
    // nota , tengo que importarlo
    realtime: {
      transport:ws// 👈 ESTO SOLUCIONA EL ERROR
    }
  }
);

export default supabase;