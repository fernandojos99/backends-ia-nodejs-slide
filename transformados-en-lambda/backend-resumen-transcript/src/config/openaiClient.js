import OpenAI from "openai";

// After pass the key as enviroment variable
const openai = new OpenAI({
  apiKey: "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", // 👈 reemplaza con tu key
});

export default openai;