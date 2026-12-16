
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException

from app.core.database import supabase
from app.core.auth import get_current_user

router = APIRouter(
    prefix="/api/dashboard",
    tags=["Dashboard"]
)


@router.get("/stats")
def get_dashboard_stats(
    current_user=Depends(get_current_user)
):
    try:
        user_id = str(current_user.id)

        # Get documents
        documents_response = (
            supabase.table("documents")
            .select("id, file_name, status, created_at")
            .eq("user_id", user_id)
            .order("created_at", desc=True)
            .execute()
        )

        documents = documents_response.data or []

        # Get conversations
        conversations_response = (
            supabase.table("conversations")
            .select("id, title, updated_at, created_at")
            .eq("user_id", user_id)
            .order("updated_at", desc=True)
            .execute()
        )

        conversations = conversations_response.data or []

        conversation_ids = [
            item["id"] for item in conversations
        ]

        # Get user questions
        questions = []

        if conversation_ids:
            messages_response = (
                supabase.table("messages")
                .select("id, created_at")
                .in_("conversation_id", conversation_ids)
                .eq("role", "user")
                .execute()
            )

            questions = messages_response.data or []

        # Get summaries
        summaries_response = (
            supabase.table("document_summaries")
            .select("id, created_at")
            .eq("user_id", user_id)
            .execute()
        )

        summaries = summaries_response.data or []

        # Prepare weekly activity
        today = datetime.now(timezone.utc).date()

        weekly_activity = []

        for i in range(6, -1, -1):
            current_date = today - timedelta(days=i)

            weekly_activity.append({
                "date": current_date.isoformat(),
                "day": current_date.strftime("%a"),
                "uploads": 0,
                "questions": 0
            })

        activity_lookup = {
            item["date"]: item
            for item in weekly_activity
        }

        # Count document uploads per day
        for document in documents:
            created_at = document.get("created_at")

            if created_at:
                activity_date = (
                    datetime.fromisoformat(
                        created_at.replace("Z", "+00:00")
                    ).date().isoformat()
                )

                if activity_date in activity_lookup:
                    activity_lookup[activity_date]["uploads"] += 1

        # Count questions per day
        for question in questions:
            created_at = question.get("created_at")

            if created_at:
                activity_date = (
                    datetime.fromisoformat(
                        created_at.replace("Z", "+00:00")
                    ).date().isoformat()
                )

                if activity_date in activity_lookup:
                    activity_lookup[activity_date]["questions"] += 1

        # Prepare recent activity
        recent_activity = []

        for document in documents:
            recent_activity.append({
                "type": "document",
                "title": document["file_name"],
                "description": "Document uploaded",
                "created_at": document["created_at"]
            })

        for conversation in conversations:
            recent_activity.append({
                "type": "conversation",
                "title": conversation["title"],
                "description": "Research conversation",
                "created_at": conversation["updated_at"]
            })

        recent_activity.sort(
            key=lambda item: item["created_at"] or "",
            reverse=True
        )

        return {
            "message": "Dashboard data retrieved successfully!",
            "stats": {
                "total_documents": len(documents),
                "ai_questions": len(questions),
                "ai_summaries": len(summaries)
            },
            "weekly_activity": weekly_activity,
            "recent_activity": recent_activity[:6]
        }

    except Exception as error:
        print("Dashboard statistics error:", error)

        raise HTTPException(
            status_code=500,
            detail="Unable to retrieve dashboard statistics."
        )
