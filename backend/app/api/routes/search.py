
from uuid import UUID

from fastapi import APIRouter, HTTPException, Query

from app.services.search_service import search_document_chunks

router = APIRouter(
    prefix="/api/search",
    tags=["Semantic Search"]
)


@router.get("/")
def semantic_search(
    question: str = Query(..., min_length=3, max_length=1000),
    user_id: UUID = Query(...),
    document_id: UUID | None = Query(default=None),
    match_count: int = Query(default=5, ge=1, le=20)
):
    try:
        results = search_document_chunks(
            question=question,
            user_id=str(user_id),
            document_id=str(document_id) if document_id else None,
            match_count=match_count
        )

        return {
            "message": "Semantic search completed successfully!",
            "question": question,
            "total_results": len(results),
            "results": results
        }

    except Exception:
        raise HTTPException(
            status_code=500,
            detail="Semantic search failed. Check the backend logs."
        )
