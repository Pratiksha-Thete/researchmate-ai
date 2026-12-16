
from uuid import UUID

from fastapi import APIRouter, HTTPException, Query

from app.services.search_service import search_document_chunks
from app.services.llm_service import generate_answer

from app.services.conversation_service import (
    get_user_conversation,
    save_message,
    update_conversation_title
)

router = APIRouter(
    prefix="/api/qa",
    tags=["Question Answering"]
)


@router.get("/ask")
def ask_question(
    question: str = Query(..., min_length=3, max_length=1000),
    user_id: UUID = Query(...),
    document_id: UUID | None = Query(default=None),
    conversation_id: UUID | None = Query(default=None)
):
    try:
        conversation = None

        # Step 1: Verify conversation ownership
        if conversation_id:
            conversation = get_user_conversation(
                conversation_id=str(conversation_id),
                user_id=str(user_id)
            )

            if not conversation:
                raise HTTPException(
                    status_code=404,
                    detail="Conversation not found."
                )

        # Step 2: Save user's question
        if conversation:
            save_message(
                conversation_id=str(conversation_id),
                role="user",
                content=question,
                citations=[]
            )

        # Step 3: Retrieve relevant document chunks
        chunks = search_document_chunks(
            question=question,
            user_id=str(user_id),
            document_id=str(document_id) if document_id else None,
            match_count=5
        )

        # Step 4: Handle empty search results
        if not chunks:
            answer = (
                "I couldn't find relevant information "
                "in your uploaded documents."
            )
            citations = []

        else:
            # Step 5: Generate AI answer using Groq
            answer = generate_answer(
                question=question,
                retrieved_chunks=chunks
            )

            # Step 6: Prepare citations
            citations = [
                {
                    "page_number": chunk["page_number"],
                    "chunk_index": chunk["chunk_index"],
                    "similarity": chunk["similarity"]
                }
                for chunk in chunks
            ]

             # Step 7: Save AI answer
        if conversation:
            save_message(
                conversation_id=str(conversation_id),
                role="assistant",
                content=answer,
                citations=citations
            )

            # Update conversation title and activity
            new_title = conversation["title"]

            if new_title == "New Conversation":
                new_title = question.strip()[:60]

            update_conversation_title(
                conversation_id=str(conversation_id),
                user_id=str(user_id),
                title=new_title
            )

        return {
            "message": "Answer generated successfully!",
            "question": question,
            "answer": answer,
            "citations": citations,
            "conversation_id": str(conversation_id) if conversation_id else None
        }

    except HTTPException:
        raise

    except Exception as error:
        print("Question answering error:", error)

        raise HTTPException(
            status_code=500,
            detail="Unable to generate an answer. Check backend logs."
        )
