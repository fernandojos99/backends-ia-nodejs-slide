import express from "express";
import { generarResumen } from "../controllers/generate.controller.js";

const router = express.Router();

router.post("/generate", generarResumen);

export default router;