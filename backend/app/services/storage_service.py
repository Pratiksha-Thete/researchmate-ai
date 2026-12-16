
from uuid import uuid4

from app.core.database import supabase


BUCKET_NAME = "research-documents"


def upload_pdf_to_storage(
    user_id: str,
    file_name: str,
    file_bytes: bytes
):
    # Generate a unique file path
    unique_file_name = f"{uuid4()}.pdf"

    file_path = f"{user_id}/{unique_file_name}"

    # Upload PDF to private Supabase Storage
    response = supabase.storage.from_(BUCKET_NAME).upload(
        path=file_path,
        file=file_bytes,
        file_options={
            "content-type": "application/pdf",
            "upsert": "false"
        }
    )

    return file_path


def save_document_chunks(
    document_id: str,
    user_id: str,
    chunks: list,
    embeddings: list
):
    if len(chunks) != len(embeddings):
        raise ValueError("Number of chunks and embeddings must match.")

    records = []

    for chunk, embedding in zip(chunks, embeddings):

        if len(embedding) != 384:
            raise ValueError(
                "Embedding must contain exactly 384 dimensions."
            )

        records.append({
            "document_id": document_id,
            "user_id": user_id,
            "chunk_index": chunk["chunk_index"],
            "content": chunk["content"],
            "page_number": chunk["page_number"],
            "embedding": embedding
        })

    if not records:
        return []

    response = supabase.table("document_chunks").insert(
        records
    ).execute()

    return response.data

def delete_pdf_from_storage(file_path: str):
    response = supabase.storage.from_(BUCKET_NAME).remove(
        [file_path]
    )

    return response

def create_pdf_signed_url(file_path: str):
    response = supabase.storage.from_(BUCKET_NAME).create_signed_url(
        path=file_path,
        expires_in=300
    )

    return response["signedURL"]
