
// Esta debe se ser la primer linea
import "dotenv/config";

import express from "express";
import generateRoutes from "./src/routes/generate.routes.js";

const app = express();

// app.use(express.json({ limit: "15mb" }));
app.use(express.json());

app.use("/api", generateRoutes);

app.get("/", (req, res) => {
  res.send("API funcionando 🚀");
});

// const PORT = process.env.PORT || 3000;

// app.listen(PORT, () => {
//   console.log(`Servidor corriendo en http://localhost:${PORT}`);
// });

export default app;