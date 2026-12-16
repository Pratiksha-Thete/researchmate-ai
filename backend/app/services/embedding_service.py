
from sentence_transformers import SentenceTransformer

# Load embedding model
print("Loading embedding model...")

embedding_model = SentenceTransformer(
    "sentence-transformers/all-MiniLM-L6-v2"
)

print("Embedding model loaded successfully!")


def generate_embedding(text: str):
    """
    Convert text into a 384-dimensional vector.
    """

    embedding = embedding_model.encode(
        text,
        normalize_embeddings=True
    )

    return embedding.tolist()


def generate_embeddings(texts: list[str]):
    """
    Generate embeddings for multiple text chunks.
    """

    embeddings = embedding_model.encode(
        texts,
        normalize_embeddings=True
    )

    return embeddings.tolist()
