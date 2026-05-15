import express from 'express';
import transcriptRoutes from './src/routes/transcriptRoutes.js';

const app = express();
//const PORT = 3000;

app.use(express.json());

app.use('/transcripts', transcriptRoutes);

app.get('/', (req, res) => {
  res.json({ message: 'Servidor de transcripts funcionando 🚀' });
});

// app.listen(PORT, () => {
//   console.log(`Servidor corriendo en http://localhost:${PORT}`);
// });

export default app;