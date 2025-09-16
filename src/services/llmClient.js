// src/services/llmClient.js
import fetch from "node-fetch";

export async function callLLM({ prompt }) {
  const API_KEY = process.env.GEMINI_API_KEY;
  const url = `https://api.generativeai.googleapis.com/v1beta2/models/gemini-x1:generateText`;
  const body = {
    prompt,
    // any additional parameters like temperature, maxOutputTokens
  };
  const resp = await fetch(url, {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });
  const json = await resp.json();
  // parse whichever field contains text
  return json?.candidates?.[0]?.content || json?.output || JSON.stringify(json);
}
