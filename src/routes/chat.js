// src/routes/chat.js
import express from "express";
import { embedText } from "../services/embedding.js";
import { qdrantSearch } from "../services/qdrantClient.js";
import { callLLM } from "../services/llmClient.js";
import { getSessionHistory, appendSessionMessage } from "../services/redisClient.js";
import { chunkText } from "../utils/chunk_text.js";

const router = express.Router();

// POST /api/chat/send
router.post("/send", async (req, res) => {
  const { sessionId, message } = req.body;
  if (!sessionId || !message) return res.status(400).json({ error: "sessionId & message required" });

  // 1. Append user message to session history in Redis
  await appendSessionMessage(sessionId, { role: "user", text: message });

  // 2. Embed and retrieve top-k passages
  const qEmbedding = await embedText(message);
  const topResults = await qdrantSearch(qEmbedding, { top: 5 });

  // 3. Build prompt for LLM (concatenate top passages)
  const context = topResults.map(r => `Source: ${r.payload.source}\n${r.payload.text}`).join("\n\n");
  const prompt = `You are a news assistant. Use the context below to answer.\n\nCONTEXT:\n${context}\n\nUSER: ${message}\n\nAnswer concisely and cite source names.`;

  // 4. Call Gemini (LLM) for final answer
  const llmResponse = await callLLM({ prompt });

  // 5. Append assistant message and return
  await appendSessionMessage(sessionId, { role: "assistant", text: llmResponse });
  const history = await getSessionHistory(sessionId);

  return res.json({ answer: llmResponse, context: topResults, history });
});

export default router;
