
from app.core.database import supabase


def save_document(
    user_id: str,
    file_name: str,
    file_path: str,
    file_size: int,
    page_count: int
):
    document_data = {
        "user_id": user_id,
        "file_name": file_name,
        "file_path": file_path,
        "file_size": file_size,
        "page_count": page_count,
        "status": "processing"
    }

    response = supabase.table("documents").insert(
        document_data
    ).execute()

    return response.data[0]


def update_document_status(
    document_id: str,
    status: str,
    error_message: str = None
):
    update_data = {
        "status": status,
        "error_message": error_message
    }

    response = supabase.table("documents").update(
        update_data
    ).eq("id", document_id).execute()

    return response.data

def get_user_documents(user_id: str):
    response = (
        supabase.table("documents")
        .select(
            "id, file_name, file_size, page_count, status, created_at"
        )
        .eq("user_id", user_id)
        .order("created_at", desc=True)
        .execute()
    )

    return response.data


def get_document_by_id(document_id: str, user_id: str):
    response = (
        supabase.table("documents")
        .select("*")
        .eq("id", document_id)
        .eq("user_id", user_id)
        .limit(1)
        .execute()
    )

    if not response or not response.data:
        return None

    return response.data[0]


def get_document_chunks(document_id: str, user_id: str):
    response = (
        supabase.table("document_chunks")
        .select("chunk_index, content, page_number")
        .eq("document_id", document_id)
        .eq("user_id", user_id)
        .order("chunk_index")
        .execute()
    )

    return response.data
