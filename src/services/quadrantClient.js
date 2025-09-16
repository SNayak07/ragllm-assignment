// src/services/qdrantClient.js
import { QdrantClient } from "@qdrant/js-client-rest";

const qClient = new QdrantClient({ url: process.env.QDRANT_URL || "http://localhost:6333" });

export async function qdrantSearch(vector, { top = 5, collectionName = "news" } = {}) {
  const resp = await qClient.search({
    collection_name: collectionName,
    vector,
    limit: top,
    with_payload: true,
    with_vector: false,
  });
  return resp;
}
