// src/services/embedding.js
import fetch from "node-fetch";
export async function embedText(text) {
  const resp = await fetch(`${process.env.EMBED_SERVER_URL||"http://localhost:5000"}/embed`, {
    method: "POST",
    body: JSON.stringify({ text }),
    headers: { "Content-Type": "application/json" },
  });
  const json = await resp.json();
  return json.embedding;
}
