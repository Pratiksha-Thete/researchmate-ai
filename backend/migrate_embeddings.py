
import json
import time
from pathlib import Path

from app.core.database import supabase
from app.services.embedding_service import generate_embeddings

BATCH_SIZE = 20
EXPECTED_DIMENSION = 384

# The previous run successfully migrated the first 140 chunks.
PREVIOUSLY_MIGRATED = 140

PROGRESS_FILE = Path("embedding_migration_progress.json")


def load_progress(chunks):
    if PROGRESS_FILE.exists():
        with open(PROGRESS_FILE, "r", encoding="utf-8") as file:
            return set(json.load(file))

    # Record the 140 chunks successfully migrated in the previous run.
    completed_ids = {
        chunk["id"] for chunk in chunks[:PREVIOUSLY_MIGRATED]
    }

    save_progress(completed_ids)
    return completed_ids


def save_progress(completed_ids):
    with open(PROGRESS_FILE, "w", encoding="utf-8") as file:
        json.dump(list(completed_ids), file)


def generate_embeddings_with_retry(texts):
    max_retries = 5

    for attempt in range(max_retries):
        try:
            return generate_embeddings(texts)

        except Exception as error:
            error_message = str(error)

            if (
                "429" in error_message
                or "RESOURCE_EXHAUSTED" in error_message
            ):
                if attempt == max_retries - 1:
                    raise

                print(
                    "\nGemini rate limit reached."
                    "\nWaiting 65 seconds before retrying..."
                )
                time.sleep(65)

            else:
                raise


def migrate_embeddings():
    print("Starting Gemini embedding migration...")

    response = (
        supabase.table("document_chunks")
        .select("id, content")
        .order("created_at")
        .execute()
    )

    chunks = response.data or []

    if not chunks:
        print("No chunks found.")
        return

    completed_ids = load_progress(chunks)

    remaining_chunks = [
        chunk for chunk in chunks
        if chunk["id"] not in completed_ids
    ]

    print(f"Total chunks: {len(chunks)}")
    print(f"Already migrated: {len(completed_ids)}")
    print(f"Remaining chunks: {len(remaining_chunks)}")

    for start in range(0, len(remaining_chunks), BATCH_SIZE):
        batch = remaining_chunks[start:start + BATCH_SIZE]

        texts = [chunk["content"] for chunk in batch]

        embeddings = generate_embeddings_with_retry(texts)

        if len(embeddings) != len(batch):
            raise RuntimeError("Embedding count mismatch.")

        for chunk, embedding in zip(batch, embeddings):
            if len(embedding) != EXPECTED_DIMENSION:
                raise ValueError(
                    f"Invalid embedding dimension: {chunk['id']}"
                )

            supabase.table("document_chunks").update(
                {"embedding": embedding}
            ).eq("id", chunk["id"]).execute()

            completed_ids.add(chunk["id"])

        save_progress(completed_ids)

        print(
            f"Progress: {len(completed_ids)}/{len(chunks)} chunks migrated."
        )

    print("\nMigration completed successfully!")
    print(f"Total migrated: {len(completed_ids)}")


if __name__ == "__main__":
    migrate_embeddings()
