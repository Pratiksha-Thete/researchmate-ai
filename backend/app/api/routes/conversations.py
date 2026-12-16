
from uuid import UUID

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Optional
from app.services.conversation_service import (
    create_conversation,
    get_user_conversations,
    get_user_conversation,
    get_conversation_messages,
    save_message,
    update_conversation_title,
    delete_conversation
)

router = APIRouter(
    prefix="/api/conversations",
    tags=["Conversations"]
)

class MessageRequest(BaseModel):
    conversation_id: UUID
    user_id: UUID
    role: str
    content: str
    citations: Optional[list] = []

class RenameConversationRequest(BaseModel):
    user_id: UUID
    title: str    
@router.post("/")
def create_new_conversation(user_id: UUID):
    try:
        conversation = create_conversation(
            user_id=str(user_id)
        )

        return {
            "message": "Conversation created successfully!",
            "conversation": conversation
        }

    except Exception as error:
        print("Create conversation error:", error)

        raise HTTPException(
            status_code=500,
            detail="Unable to create conversation."
        )


@router.get("/")
def list_conversations(user_id: UUID):
    try:
        conversations = get_user_conversations(
            user_id=str(user_id)
        )

        return {
            "message": "Conversations retrieved successfully!",
            "total_conversations": len(conversations),
            "conversations": conversations
        }

    except Exception as error:
        print("Get conversations error:", error)

        raise HTTPException(
            status_code=500,
            detail="Unable to retrieve conversations."
        )

@router.post("/messages")
def create_message(request: MessageRequest):
    try:
        # Verify conversation ownership
        conversation = get_user_conversation(
            conversation_id=str(request.conversation_id),
            user_id=str(request.user_id)
        )

        if not conversation:
            raise HTTPException(
                status_code=404,
                detail="Conversation not found."
            )

        # Save message
        message = save_message(
            conversation_id=str(request.conversation_id),
            role=request.role,
            content=request.content,
            citations=request.citations
        )

        # Update conversation activity
        update_conversation_title(
            conversation_id=str(request.conversation_id),
            user_id=str(request.user_id),
            title=conversation["title"]
        )

        return {
            "message": "Message saved successfully!",
            "data": message
        }

    except HTTPException:
        raise

    except ValueError as error:
        raise HTTPException(
            status_code=400,
            detail=str(error)
        )

    except Exception as error:
        print("Save message error:", error)

        raise HTTPException(
            status_code=500,
            detail="Unable to save message."
        )

@router.get("/{conversation_id}/messages")
def list_conversation_messages(
    conversation_id: UUID,
    user_id: UUID
):
    try:
        # Verify conversation ownership
        conversation = get_user_conversation(
            conversation_id=str(conversation_id),
            user_id=str(user_id)
        )

        if not conversation:
            raise HTTPException(
                status_code=404,
                detail="Conversation not found."
            )

        messages = get_conversation_messages(
            conversation_id=str(conversation_id)
        )

        return {
            "message": "Messages retrieved successfully!",
            "total_messages": len(messages),
            "messages": messages
        }

    except HTTPException:
        raise

    except Exception as error:
        print("Get messages error:", error)

        raise HTTPException(
            status_code=500,
            detail="Unable to retrieve messages."
        )

@router.put("/{conversation_id}")
def rename_conversation(
    conversation_id: UUID,
    request: RenameConversationRequest
):
    try:
        # Verify conversation ownership
        conversation = get_user_conversation(
            conversation_id=str(conversation_id),
            user_id=str(request.user_id)
        )

        if not conversation:
            raise HTTPException(
                status_code=404,
                detail="Conversation not found."
            )

        # Validate title
        new_title = request.title.strip()

        if not new_title:
            raise HTTPException(
                status_code=400,
                detail="Conversation title cannot be empty."
            )

        if len(new_title) > 100:
            raise HTTPException(
                status_code=400,
                detail="Conversation title cannot exceed 100 characters."
            )

        # Update conversation title
        updated_conversation = update_conversation_title(
            conversation_id=str(conversation_id),
            user_id=str(request.user_id),
            title=new_title
        )

        return {
            "message": "Conversation renamed successfully!",
            "conversation": updated_conversation
        }

    except HTTPException:
        raise

    except Exception as error:
        print("Rename conversation error:", error)

        raise HTTPException(
            status_code=500,
            detail="Unable to rename conversation."
        )
@router.delete("/{conversation_id}")
def remove_conversation(
    conversation_id: UUID,
    user_id: UUID
):
    try:
        deleted = delete_conversation(
            conversation_id=str(conversation_id),
            user_id=str(user_id)
        )

        if not deleted:
            raise HTTPException(
                status_code=404,
                detail="Conversation not found."
            )

        return {
            "message": "Conversation deleted successfully!",
            "conversation_id": str(conversation_id)
        }

    except HTTPException:
        raise

    except Exception as error:
        print("Delete conversation error:", error)
        raise HTTPException(
            status_code=500,
            detail="Unable to delete conversation."
        )