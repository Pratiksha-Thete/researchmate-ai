
from app.core.database import supabase
from app.services.embedding_service import generate_embedding


def search_document_chunks(
    question: str,
    user_id: str,
    document_id: str | None = None,
    match_count: int = 5
):
    # Convert question into a 384-dimensional vector
    query_embedding = generate_embedding(question)

    # Prepare search parameters
    search_params = {
        "query_embedding": query_embedding,
        "filter_user_id": user_id,
        "match_count": match_count,
        "filter_document_id": document_id
    }

    # Search relevant chunks in Supabase
    response = supabase.rpc(
        "match_document_chunks",
        search_params
    ).execute()

    return response.data
