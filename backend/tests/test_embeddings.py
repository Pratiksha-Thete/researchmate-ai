
from app.services.embedding_service import (
    generate_embedding,
    generate_embeddings
)

# Test single text embedding
sample_text = "ResearchMate AI is a document intelligence assistant."

embedding = generate_embedding(sample_text)

print("\nSingle Embedding Test")
print("Vector dimensions:", len(embedding))
print("First 5 values:", embedding[:5])


# Test multiple text embeddings
sample_texts = [
    "ResearchMate AI is a document intelligence assistant.",
    "It helps users upload and search PDF documents.",
    "Python is a programming language."
]

embeddings = generate_embeddings(sample_texts)

print("\nMultiple Embeddings Test")
print("Total embeddings:", len(embeddings))

for index, vector in enumerate(embeddings):
    print(
        f"Text {index + 1}: {len(vector)} dimensions"
    )
