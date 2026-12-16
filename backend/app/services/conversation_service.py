
from datetime import datetime, timezone

from app.core.database import supabase


def create_conversation(user_id: str, title: str = "New Conversation"):

    conversation_data = {
        "user_id": user_id,
        "title": title,
        "updated_at": datetime.now(timezone.utc).isoformat()
    }

    response = (
        supabase.table("conversations")
        .insert(conversation_data)
        .execute()
    )

    return response.data[0]


def get_user_conversations(user_id: str):

    response = (
        supabase.table("conversations")
        .select("id, title, created_at, updated_at")
        .eq("user_id", user_id)
        .order("updated_at", desc=True)
        .execute()
    )

    return response.data

def save_message(
    conversation_id: str,
    role: str,
    content: str,
    citations: list | None = None
):

    if role not in ["user", "assistant"]:
        raise ValueError("Role must be user or assistant.")

    message_data = {
        "conversation_id": conversation_id,
        "role": role,
        "content": content,
        "citations": citations or []
    }

    response = (
        supabase.table("messages")
        .insert(message_data)
        .execute()
    )

    return response.data[0]

def get_conversation_messages(conversation_id: str):

    response = (
        supabase.table("messages")
        .select("id, conversation_id, role, content, citations, created_at")
        .eq("conversation_id", conversation_id)
        .order("created_at", desc=False)
        .execute()
    )

    return response.data

def update_conversation_title(
    conversation_id: str,
    user_id: str,
    title: str
):

    response = (
        supabase.table("conversations")
        .update({
            "title": title,
            "updated_at": datetime.now(timezone.utc).isoformat()
        })
        .eq("id", conversation_id)
        .eq("user_id", user_id)
        .execute()
    )

    if not response.data:
        return None

    return response.data[0]

def delete_conversation(conversation_id: str, user_id: str):

    # Check conversation ownership
    conversation = (
        supabase.table("conversations")
        .select("id")
        .eq("id", conversation_id)
        .eq("user_id", user_id)
        .limit(1)
        .execute()
    )

    if not conversation.data:
        return False

    # Delete all messages in this conversation
    (
        supabase.table("messages")
        .delete()
        .eq("conversation_id", conversation_id)
        .execute()
    )

    # Delete the conversation
    (
        supabase.table("conversations")
        .delete()
        .eq("id", conversation_id)
        .eq("user_id", user_id)
        .execute()
    )

    return True

def get_user_conversation(conversation_id: str, user_id: str):

    response = (
        supabase.table("conversations")
        .select("id, user_id, title")
        .eq("id", conversation_id)
        .eq("user_id", user_id)
        .limit(1)
        .execute()
    )

    if not response.data:
        return None

    return response.data[0]
