# src/ingestion/ingest_news.py
from newspaper import Article
from sentence_transformers import SentenceTransformer
from qdrant_client import QdrantClient
from qdrant_client.http.models import PointStruct
import feedparser
import os
import uuid
from bs4 import BeautifulSoup
import requests

MODEL_NAME = "all-MiniLM-L6-v2"
model = SentenceTransformer(MODEL_NAME)
q = QdrantClient(url=os.getenv("QDRANT_URL", "http://localhost:6333"))

COLLECTION = "news"
q.recreate_collection(collection_name=COLLECTION, vectors_config={"size": 384, "distance": "Cosine"})

def get_articles_from_rss(url, limit=50):
    d = feedparser.parse(url)
    links = [entry.link for entry in d.entries][:limit]
    return links

def fetch_article_text(url):
    try:
        a = Article(url)
        a.download()
        a.parse()
        return a.title, a.text
    except Exception as e:
        # fallback to requests + soup
        r = requests.get(url, timeout=10)
        soup = BeautifulSoup(r.text, "html.parser")
        text = " ".join([p.get_text() for p in soup.find_all("p")])
        title = soup.title.string if soup.title else url
        return title, text

def chunk_text(text, chunk_size=800, overlap=100):
    words = text.split()
    chunks=[]
    i=0
    while i < len(words):
        chunk = " ".join(words[i:i+chunk_size])
        chunks.append(chunk)
        i += (chunk_size - overlap)
    return chunks

def main():
    rss = "https://www.reuters.com/arc/outboundfeeds/sitemapindex/?outputType=xml"
    links = get_articles_from_rss(rss, limit=60)
    points=[]
    for link in links[:60]:
        title, text = fetch_article_text(link)
        chunks = chunk_text(text, chunk_size=200, overlap=20)
        for idx, chunk in enumerate(chunks):
            emb = model.encode(chunk).tolist()
            pid = str(uuid.uuid4())
            payload = {"title": title, "source": link, "chunk_index": idx, "text": chunk}
            points.append(PointStruct(id=pid, vector=emb, payload=payload))
        # send in batches
        if len(points) > 512:
            q.upload_collection(collection_name=COLLECTION, points=points)
            points = []
    if points:
        q.upload_collection(collection_name=COLLECTION, points=points)
    print("Ingested to Qdrant.")

if __name__ == "__main__":
    main()
