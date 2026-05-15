import dotenv from 'dotenv';
dotenv.config();

export const config = {
  port: process.env.PORT || 3000,
  backends: {
    transcripts:  process.env.BACKEND_TRANSCRIPTS_URL,
    generator:    process.env.BACKEND_GENERATOR_URL,
    presentation: process.env.BACKEND_PRESENTATION_URL,
  },
};
