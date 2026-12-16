
from uuid import UUID

from fastapi import (
    APIRouter,
    UploadFile,
    File,
    HTTPException,
    Depends
)

from app.core.database import supabase
from app.core.auth import get_current_user
from app.services.pdf_service import extract_text_from_pdf
from app.services.chunking_service import split_text_into_chunks
from app.services.embedding_service import generate_embeddings
from app.services.summary_service import generate_document_summary
from app.services.document_service import (
    save_document,
    update_document_status,
    get_user_documents,
    get_document_by_id,
    get_document_chunks
)
from app.services.comparison_service import compare_documents

from app.services.storage_service import (
    upload_pdf_to_storage,
    save_document_chunks,
    delete_pdf_from_storage,
    create_pdf_signed_url
)


router = APIRouter(
    prefix="/api/documents",
    tags=["Documents"]
)

MAX_FILE_SIZE = 10 * 1024 * 1024


# Upload PDF
@router.post("/upload")
async def upload_pdf(
    file: UploadFile = File(...),
    current_user=Depends(get_current_user)
):
    document = None
    user_id = str(current_user.id)

    try:
        # Step 1: Validate PDF file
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

        # Step 2: Extract PDF text
        extracted_pages = extract_text_from_pdf(file_bytes)

        if not extracted_pages:
            raise HTTPException(
                status_code=400,
                detail="No readable text found in PDF."
            )

        # Step 3: Generate text chunks
        chunks = split_text_into_chunks(extracted_pages)

        if not chunks:
            raise HTTPException(
                status_code=400,
                detail="No text chunks generated."
            )

        # Step 4: Generate embeddings
        texts = [chunk["content"] for chunk in chunks]
        embeddings = generate_embeddings(texts)

        # Step 5: Upload original PDF to Supabase Storage
        file_path = upload_pdf_to_storage(
            user_id=user_id,
            file_name=file.filename,
            file_bytes=file_bytes
        )

        # Step 6: Save document information
        document = save_document(
            user_id=user_id,
            file_name=file.filename,
            file_path=file_path,
            file_size=len(file_bytes),
            page_count=len(extracted_pages)
        )

        # Step 7: Save chunks and embeddings
        saved_chunks = save_document_chunks(
            document_id=document["id"],
            user_id=user_id,
            chunks=chunks,
            embeddings=embeddings
        )

        # Step 8: Mark document as completed
        update_document_status(
            document_id=document["id"],
            status="completed"
        )

        return {
            "message": "PDF uploaded and processed successfully!",
            "document_id": document["id"],
            "file_name": file.filename,
            "file_path": file_path,
            "total_pages": len(extracted_pages),
            "total_chunks": len(saved_chunks),
            "embedding_dimensions": 384,
            "status": "completed"
        }

    except HTTPException:
        raise

    except Exception as error:
        print("PDF upload error:", error)

        if document:
            try:
                update_document_status(
                    document_id=document["id"],
                    status="failed",
                    error_message="PDF processing failed."
                )
            except Exception as status_error:
                print("Status update error:", status_error)

        raise HTTPException(
            status_code=500,
            detail="PDF processing failed. Check backend logs."
        )


# Get logged-in user's documents
@router.get("/")
def get_documents(
    current_user=Depends(get_current_user)
):
    try:
        user_id = str(current_user.id)

        documents = get_user_documents(user_id)

        return {
            "message": "Documents retrieved successfully!",
            "total_documents": len(documents),
            "documents": documents
        }

    except Exception as error:
        print("Get documents error:", error)

        raise HTTPException(
            status_code=500,
            detail="Unable to retrieve documents."
        )


# Delete document
@router.delete("/{document_id}")
def delete_document(
    document_id: UUID,
    current_user=Depends(get_current_user)
):
    try:
        user_id = str(current_user.id)

        # Step 1: Verify document ownership
        document = get_document_by_id(
            document_id=str(document_id),
            user_id=user_id
        )

        if not document:
            raise HTTPException(
                status_code=404,
                detail="Document not found."
            )

        # Step 2: Delete document chunks
        (
            supabase.table("document_chunks")
            .delete()
            .eq("document_id", str(document_id))
            .eq("user_id", user_id)
            .execute()
        )

        # Step 3: Delete original PDF from Storage
        if (
            document.get("file_path")
            and document["file_path"] != "pending-storage-implementation"
        ):
            delete_pdf_from_storage(document["file_path"])

        # Step 4: Delete document record
        (
            supabase.table("documents")
            .delete()
            .eq("id", str(document_id))
            .eq("user_id", user_id)
            .execute()
        )

        return {
            "message": "Document deleted successfully!",
            "document_id": str(document_id)
        }

    except HTTPException:
        raise

    except Exception as error:
        print("Delete document error:", error)

        raise HTTPException(
            status_code=500,
            detail="Unable to delete document."
        )


# Download document
@router.get("/{document_id}/download")
def download_document(
    document_id: UUID,
    current_user=Depends(get_current_user)
):
    try:
        user_id = str(current_user.id)

        # Step 1: Check document ownership
        document = get_document_by_id(
            document_id=str(document_id),
            user_id=user_id
        )

        if not document:
            raise HTTPException(
                status_code=404,
                detail="Document not found."
            )

        # Step 2: Check storage path
        file_path = document.get("file_path")

        if not file_path or file_path == "pending-storage-implementation":
            raise HTTPException(
                status_code=404,
                detail="PDF file is not available in storage."
            )

        # Step 3: Generate temporary signed URL
        signed_url = create_pdf_signed_url(file_path)

        return {
            "message": "Download link generated successfully!",
            "file_name": document["file_name"],
            "download_url": signed_url,
            "expires_in": 300
        }

    except HTTPException:
        raise

    except Exception as error:
        print("Download document error:", error)

        raise HTTPException(
            status_code=500,
            detail="Unable to generate download link."
        )



# Summarize document
@router.get("/{document_id}/summary")
def summarize_document(
    document_id: UUID,
    current_user=Depends(get_current_user)
):
    try:
        user_id = str(current_user.id)

        # Step 1: Check document ownership
        document = get_document_by_id(
            document_id=str(document_id),
            user_id=user_id
        )

        if not document:
            raise HTTPException(
                status_code=404,
                detail="Document not found."
            )

        # Step 2: Retrieve document chunks
        chunks = get_document_chunks(
            document_id=str(document_id),
            user_id=user_id
        )

        if not chunks:
            raise HTTPException(
                status_code=404,
                detail="No document content found."
            )

        # Step 3: Generate AI summary
        summary = generate_document_summary(chunks)

        # Step 4: Save summary in Supabase
        supabase.table("document_summaries").upsert(
            {
                "document_id": str(document_id),
                "user_id": user_id,
                "summary": summary
            },
            on_conflict="document_id"
        ).execute()

        return {
            "message": "Document summarized successfully!",
            "document_id": str(document_id),
            "file_name": document["file_name"],
            "summary": summary
        }

    except HTTPException:
        raise

    except Exception as error:
        print("Document summary error:", error)

        raise HTTPException(
            status_code=500,
            detail="Unable to generate document summary."
        )


# Compare two documents
@router.get("/compare")
def compare_uploaded_documents(
    document1_id: UUID,
    document2_id: UUID,
    current_user=Depends(get_current_user)
):
    try:
        user_id = str(current_user.id)

        # Step 1: Prevent comparing the same document
        if document1_id == document2_id:
            raise HTTPException(
                status_code=400,
                detail="Please select two different documents."
            )

        # Step 2: Check first document ownership
        document1 = get_document_by_id(
            document_id=str(document1_id),
            user_id=user_id
        )

        if not document1:
            raise HTTPException(
                status_code=404,
                detail="First document not found."
            )

        # Step 3: Check second document ownership
        document2 = get_document_by_id(
            document_id=str(document2_id),
            user_id=user_id
        )

        if not document2:
            raise HTTPException(
                status_code=404,
                detail="Second document not found."
            )

        # Step 4: Retrieve chunks from both documents
        document1_chunks = get_document_chunks(
            document_id=str(document1_id),
            user_id=user_id
        )

        document2_chunks = get_document_chunks(
            document_id=str(document2_id),
            user_id=user_id
        )

        if not document1_chunks or not document2_chunks:
            raise HTTPException(
                status_code=404,
                detail="One or both documents contain no text."
            )

        # Step 5: Generate AI comparison
        comparison = compare_documents(
            document1_chunks,
            document2_chunks
        )

        return {
            "message": "Documents compared successfully!",
            "document1": {
                "id": str(document1_id),
                "file_name": document1["file_name"]
            },
            "document2": {
                "id": str(document2_id),
                "file_name": document2["file_name"]
            },
            "comparison": comparison
        }

    except HTTPException:
        raise

    except Exception as error:
        print("Document comparison error:", error)

        raise HTTPException(
            status_code=500,
            detail="Unable to compare documents."
        )
