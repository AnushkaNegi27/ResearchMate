
import os
import chromadb
from sentence_transformers import SentenceTransformer


# --------------------------------------------------
# 1. INITIALIZE CHROMADB
# --------------------------------------------------

BASE_DIR = os.path.dirname(
    os.path.dirname(
        os.path.dirname(os.path.abspath(__file__))
    )
)

CHROMA_DIR = os.path.join(BASE_DIR, "chroma_db")

client = chromadb.PersistentClient(path=CHROMA_DIR)

collection = client.get_or_create_collection(
    name="research_papers",
    metadata={"hnsw:space": "cosine"}
)


# --------------------------------------------------
# 2. LOAD EMBEDDING MODEL
# --------------------------------------------------

_model = None


def get_embedding_model():
    global _model

    if _model is None:
        _model = SentenceTransformer("all-MiniLM-L6-v2")

    return _model


# --------------------------------------------------
# 3. SPLIT TEXT INTO CHUNKS
# --------------------------------------------------

def split_text(text, chunk_size=1000, overlap=150):

    text = " ".join(text.split())

    if not text:
        return []

    chunks = []
    start = 0

    while start < len(text):

        end = min(start + chunk_size, len(text))

        # Prefer ending at a word boundary
        if end < len(text):
            space_index = text.rfind(" ", start, end)

            if space_index > start:
                end = space_index

        chunk = text[start:end].strip()

        if chunk:
            chunks.append(chunk)

        if end >= len(text):
            break

        start = max(end - overlap, start + 1)

    return chunks


# --------------------------------------------------
# 4. INDEX A RESEARCH PAPER
# --------------------------------------------------

def index_paper(paper):

    text = paper.extracted_text or ""
    chunks = split_text(text)

    if not chunks:
        return 0

    paper_id = str(paper.id)

    # Remove previous chunks of the same paper
    existing = collection.get(
        where={"paper_id": paper_id}
    )

    if existing["ids"]:
        collection.delete(ids=existing["ids"])

    model = get_embedding_model()

    embeddings = model.encode(
        chunks,
        convert_to_numpy=True
    ).tolist()

    ids = [
        f"paper_{paper_id}_chunk_{i}"
        for i in range(len(chunks))
    ]

    metadatas = [
        {
            "paper_id": paper_id,
            "title": paper.title or "Untitled",
            "authors": paper.authors or "Unknown",
            "publication_year": paper.publication_year or 0,
            "chunk_index": i
        }
        for i in range(len(chunks))
    ]

    collection.add(
        ids=ids,
        documents=chunks,
        embeddings=embeddings,
        metadatas=metadatas
    )

    return len(chunks)


# --------------------------------------------------
# 5. SEARCH WITH TITLE-LEVEL DEDUPLICATION
# --------------------------------------------------

def search_chunks(query, top_k=5):

    query = query.strip()

    if not query or collection.count() == 0:
        return []

    model = get_embedding_model()

    query_embedding = model.encode(
        [query],
        convert_to_numpy=True
    ).tolist()

    # Retrieve additional candidates for duplicate filtering
    candidate_count = min(
        top_k * 10,
        collection.count()
    )

    results = collection.query(
        query_embeddings=query_embedding,
        n_results=candidate_count,
        include=[
            "documents",
            "metadatas",
            "distances"
        ]
    )

    matches = []
    seen_titles = set()

    for i in range(len(results["ids"][0])):

        metadata = results["metadatas"][0][i]

        paper_id = int(metadata["paper_id"])
        title = metadata.get("title") or "Untitled"

        # Normalize title for duplicate detection
        title_key = title.strip().casefold()

        if title_key in seen_titles:
            continue

        distance = results["distances"][0][i]
        similarity = 1 - distance

        matches.append({
            "paper_id": paper_id,
            "title": title,
            "authors": metadata["authors"],
            "publication_year": metadata["publication_year"],
            "chunk_index": metadata["chunk_index"],
            "text": results["documents"][0][i],
            "similarity": round(similarity, 4)
        })

        seen_titles.add(title_key)

        if len(matches) >= top_k:
            break

    return matches
