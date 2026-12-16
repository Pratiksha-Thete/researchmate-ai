
import os
from functools import lru_cache

from google import genai
from google.genai import types


MODEL_NAME = "gemini-embedding-001"
EMBEDDING_DIMENSION = 384


@lru_cache(maxsize=1)
def get_embedding_client():
    api_key = os.getenv("GEMINI_API_KEY")

    if not api_key:
        raise RuntimeError("GEMINI_API_KEY is missing from backend/.env")

    return genai.Client(api_key=api_key)


def generate_embedding(text: str):
    """
    Generate a normalized 384-dimensional query embedding.
    """

    if not text or not text.strip():
        raise ValueError("Text cannot be empty.")

    client = get_embedding_client()

    response = client.models.embed_content(
        model=MODEL_NAME,
        contents=text,
        config=types.EmbedContentConfig(
            task_type="RETRIEVAL_QUERY",
            output_dimensionality=EMBEDDING_DIMENSION,
        ),
    )

    embedding = response.embeddings[0].values

    if len(embedding) != EMBEDDING_DIMENSION:
        raise ValueError(
            f"Expected 384 dimensions, received {len(embedding)}."
        )

    return embedding


def generate_embeddings(texts: list[str]):
    """
    Generate normalized 384-dimensional document embeddings.
    """

    if not texts:
        return []

    client = get_embedding_client()

    response = client.models.embed_content(
        model=MODEL_NAME,
        contents=texts,
        config=types.EmbedContentConfig(
            task_type="RETRIEVAL_DOCUMENT",
            output_dimensionality=EMBEDDING_DIMENSION,
        ),
    )

    embeddings = [
        item.values for item in response.embeddings
    ]

    if len(embeddings) != len(texts):
        raise ValueError("Embedding count does not match input count.")

    if any(len(item) != EMBEDDING_DIMENSION for item in embeddings):
        raise ValueError("Unexpected embedding dimensions.")

    return embeddings
