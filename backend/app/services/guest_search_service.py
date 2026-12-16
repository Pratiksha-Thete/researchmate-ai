
import numpy as np

from app.services.embedding_service import generate_embedding


def search_guest_chunks(
    question: str,
    session: dict,
    match_count: int = 5
):
    """
    Find the most relevant temporary PDF chunks
    using cosine similarity.
    """

    chunks = session.get("chunks", [])
    embeddings = session.get("embeddings", [])

    if not chunks or not embeddings:
        return []

    # Generate question embedding
    query_embedding = np.array(
        generate_embedding(question)
    )

    # Convert stored embeddings to NumPy array
    document_embeddings = np.array(embeddings)

    # Calculate cosine similarity
    similarities = np.dot(
        document_embeddings,
        query_embedding
    )

    # Get indexes of most relevant chunks
    top_indexes = np.argsort(similarities)[::-1][:match_count]

    results = []

    for index in top_indexes:
        chunk = chunks[index]

        results.append({
            "chunk_index": chunk["chunk_index"],
            "page_number": chunk["page_number"],
            "content": chunk["content"],
            "similarity": float(similarities[index])
        })

    return results
