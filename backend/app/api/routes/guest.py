
from pydantic import BaseModel, Field
from fastapi import APIRouter, UploadFile, File, HTTPException, Depends

from app.core.database import supabase
from app.core.auth import get_current_user

from app.services.storage_service import (
    upload_pdf_to_storage,
    save_document_chunks,
    delete_pdf_from_storage
)

from app.services.document_service import (
    save_document,
    update_document_status
)

from app.services.conversation_service import (
    create_conversation,
    save_message
)

from app.services.guest_service import (
    create_guest_session,
    get_guest_session,
    save_guest_document,
    can_ask_guest_question,
    increment_guest_question_count,
    save_guest_message,
    delete_guest_session
)

from app.services.guest_search_service import search_guest_chunks

from app.services.pdf_service import extract_text_from_pdf
from app.services.chunking_service import split_text_into_chunks
from app.services.embedding_service import generate_embeddings
from app.services.llm_service import generate_answer


router = APIRouter(
    prefix="/api/guest",
    tags=["Guest"]
)

MAX_FILE_SIZE = 10 * 1024 * 1024


class GuestQuestion(BaseModel):
    session_id: str
    question: str = Field(min_length=3, max_length=1000)


class GuestTransferRequest(BaseModel):
    session_id: str


# --------------------------------------------------
# CREATE GUEST SESSION
# --------------------------------------------------

@router.post("/session")
def create_session():

    session_id = create_guest_session()

    return {
        "message": "Guest session created successfully!",
        "session_id": session_id,
        "question_limit": 3
    }


# --------------------------------------------------
# UPLOAD GUEST PDF
# --------------------------------------------------

@router.post("/upload")
async def upload_guest_pdf(
    session_id: str,
    file: UploadFile = File(...)
):

    try:
        session = get_guest_session(session_id)

        if not session:
            raise HTTPException(
                status_code=404,
                detail="Guest session expired. Please start again."
            )

        if session["document"]:
            raise HTTPException(
                status_code=400,
                detail="Only one PDF is allowed in guest mode."
            )

        if not file.filename or not file.filename.lower().endswith(".pdf"):
            raise HTTPException(
                status_code=400,
                detail="Only PDF files are allowed."
            )

        file_bytes = await file.read()

        if not file_bytes:
            raise HTTPException(
                status_code=400,
                detail="PDF file is empty."
            )

        if len(file_bytes) > MAX_FILE_SIZE:
            raise HTTPException(
                status_code=400,
                detail="PDF must be less than 10 MB."
            )

        extracted_pages = extract_text_from_pdf(file_bytes)

        if not extracted_pages:
            raise HTTPException(
                status_code=400,
                detail="No readable text found in PDF."
            )

        chunks = split_text_into_chunks(extracted_pages)

        if not chunks:
            raise HTTPException(
                status_code=400,
                detail="No text chunks generated."
            )

        texts = [
            chunk["content"]
            for chunk in chunks
        ]

        embeddings = generate_embeddings(texts)

        document = {
            "file_name": file.filename,
            "file_size": len(file_bytes),
            "total_pages": len(extracted_pages),
            "total_chunks": len(chunks)
        }

        saved = save_guest_document(
            session_id=session_id,
            document=document,
            chunks=chunks,
            embeddings=embeddings,
            pdf_bytes=file_bytes
        )

        if not saved:
            raise HTTPException(
                status_code=404,
                detail="Guest session expired. Please start again."
            )

        return {
            "message": "PDF uploaded and processed successfully!",
            "file_name": file.filename,
            "total_pages": len(extracted_pages),
            "total_chunks": len(chunks),
            "embedding_dimensions": 384,
            "status": "completed"
        }

    except HTTPException:
        raise

    except Exception as error:
        print("Guest PDF upload error:", error)

        raise HTTPException(
            status_code=500,
            detail="Guest PDF processing failed."
        )


# --------------------------------------------------
# GUEST ASK AI
# --------------------------------------------------

@router.post("/ask")
def ask_guest_question(payload: GuestQuestion):

    try:
        session = get_guest_session(payload.session_id)

        if not session:
            raise HTTPException(
                status_code=404,
                detail="Guest session expired. Please start again."
            )

        if not session.get("document"):
            raise HTTPException(
                status_code=400,
                detail="Please upload a PDF before asking questions."
            )

        if not can_ask_guest_question(payload.session_id):
            return {
                "limit_reached": True,
                "questions_remaining": 0,
                "message": "You have reached your free question limit. Please log in to continue."
            }

        chunks = search_guest_chunks(
            question=payload.question,
            session=session,
            match_count=5
        )

        if not chunks:
            answer = (
                "I couldn't find relevant information "
                "in your uploaded document."
            )

            citations = []

        else:
            answer = generate_answer(
                question=payload.question,
                retrieved_chunks=chunks
            )

            citations = [
                {
                    "page_number": chunk["page_number"],
                    "chunk_index": chunk["chunk_index"],
                    "similarity": chunk["similarity"]
                }
                for chunk in chunks
            ]

        if not increment_guest_question_count(payload.session_id):
            raise HTTPException(
                status_code=429,
                detail="Guest question limit reached."
            )

        save_guest_message(
            session_id=payload.session_id,
            role="user",
            content=payload.question
        )

        save_guest_message(
            session_id=payload.session_id,
            role="assistant",
            content=answer,
            citations=citations
        )

        questions_remaining = (
            3 - session["questions_asked"]
        )

        return {
            "message": "Answer generated successfully!",
            "question": payload.question,
            "answer": answer,
            "citations": citations,
            "questions_remaining": questions_remaining,
            "limit_reached": False
        }

    except HTTPException:
        raise

    except Exception as error:
        print("Guest question error:", error)

        raise HTTPException(
            status_code=500,
            detail="Unable to generate an answer."
        )


# --------------------------------------------------
# TRANSFER GUEST DATA TO REGISTERED USER
# --------------------------------------------------

@router.post("/transfer")
def transfer_guest_data(
    payload: GuestTransferRequest,
    current_user=Depends(get_current_user)
):

    user_id = str(current_user.id)

    session = get_guest_session(payload.session_id)

    if not session:
        raise HTTPException(
            status_code=404,
            detail="Guest session expired. Please start again."
        )

    if session.get("transferred"):
        raise HTTPException(
            status_code=409,
            detail="Guest data has already been transferred."
        )

    if not session.get("document") or not session.get("pdf_bytes"):
        raise HTTPException(
            status_code=400,
            detail="No guest PDF found to transfer."
        )

    file_path = None
    document_id = None
    conversation_id = None

    try:
        document_data = session["document"]

        # 1. Upload original PDF
        file_path = upload_pdf_to_storage(
            user_id=user_id,
            file_name=document_data["file_name"],
            file_bytes=session["pdf_bytes"]
        )

        # 2. Save document metadata
        saved_document = save_document(
            user_id=user_id,
            file_name=document_data["file_name"],
            file_path=file_path,
            file_size=document_data["file_size"],
            page_count=document_data["total_pages"]
        )

        document_id = saved_document["id"]

        # 3. Save chunks and embeddings
        saved_chunks = save_document_chunks(
            document_id=document_id,
            user_id=user_id,
            chunks=session["chunks"],
            embeddings=session["embeddings"]
        )

        # 4. Create conversation and transfer messages
        guest_messages = session.get("conversation", [])

        if guest_messages:

            first_question = next(
                (
                    message["content"]
                    for message in guest_messages
                    if message["role"] == "user"
                ),
                "Guest Research Conversation"
            )

            conversation = create_conversation(
                user_id=user_id,
                title=first_question[:60]
            )

            conversation_id = conversation["id"]

            for message in guest_messages:
                save_message(
                    conversation_id=conversation_id,
                    role=message["role"],
                    content=message["content"],
                    citations=message.get("citations", [])
                )

        # 5. Mark document as completed
        update_document_status(
            document_id=document_id,
            status="completed"
        )

        # 6. Delete temporary guest data after success
        delete_guest_session(payload.session_id)

        return {
            "message": "Guest data transferred successfully!",
            "document_id": document_id,
            "conversation_id": conversation_id,
            "total_chunks": len(saved_chunks),
            "total_messages": len(guest_messages)
        }

    except Exception as error:

        print("Guest data transfer error:", error)

        # Best-effort cleanup of created records
        if conversation_id:
            try:
                (
                    supabase.table("messages")
                    .delete()
                    .eq("conversation_id", conversation_id)
                    .execute()
                )

                (
                    supabase.table("conversations")
                    .delete()
                    .eq("id", conversation_id)
                    .eq("user_id", user_id)
                    .execute()
                )

            except Exception as cleanup_error:
                print("Conversation cleanup error:", cleanup_error)

        if document_id:
            try:
                (
                    supabase.table("document_chunks")
                    .delete()
                    .eq("document_id", document_id)
                    .eq("user_id", user_id)
                    .execute()
                )

                (
                    supabase.table("documents")
                    .delete()
                    .eq("id", document_id)
                    .eq("user_id", user_id)
                    .execute()
                )

            except Exception as cleanup_error:
                print("Document cleanup error:", cleanup_error)

        if file_path:
            try:
                delete_pdf_from_storage(file_path)

            except Exception as cleanup_error:
                print("PDF cleanup error:", cleanup_error)

        raise HTTPException(
            status_code=500,
            detail="Guest data transfer failed. Your temporary guest session has been preserved. Please try again."
        )
