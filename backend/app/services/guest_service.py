
import secrets
from datetime import datetime, timedelta, timezone

# Temporary guest sessions (development storage)
guest_sessions = {}

GUEST_QUESTION_LIMIT = 3
GUEST_SESSION_HOURS = 2


def create_guest_session():
    """Create a temporary guest session."""

    session_id = secrets.token_urlsafe(32)

    now = datetime.now(timezone.utc)

    guest_sessions[session_id] = {
        "created_at": now,
        "expires_at": now + timedelta(hours=GUEST_SESSION_HOURS),

        "document": None,
        "pdf_bytes": None,

        "chunks": [],
        "embeddings": [],

        "questions_asked": 0,
        "conversation": [],

        "transferred": False
    }

    return session_id


def get_guest_session(session_id: str):
    """Retrieve and validate a guest session."""

    session = guest_sessions.get(session_id)

    if not session:
        return None

    if datetime.now(timezone.utc) > session["expires_at"]:
        guest_sessions.pop(session_id, None)
        return None

    return session


def save_guest_document(
    session_id: str,
    document: dict,
    chunks: list,
    embeddings: list,
    pdf_bytes: bytes
):
    """Save PDF and processed data temporarily."""

    session = get_guest_session(session_id)

    if not session or session["document"] is not None:
        return False

    session["document"] = document
    session["pdf_bytes"] = pdf_bytes
    session["chunks"] = chunks
    session["embeddings"] = embeddings

    return True


def can_ask_guest_question(session_id: str):
    """Check whether guest can ask another question."""

    session = get_guest_session(session_id)

    if not session:
        return False

    return (
        session["questions_asked"] < GUEST_QUESTION_LIMIT
    )


def increment_guest_question_count(session_id: str):
    """Increase guest question count."""

    session = get_guest_session(session_id)

    if not session:
        return False

    if session["questions_asked"] >= GUEST_QUESTION_LIMIT:
        return False

    session["questions_asked"] += 1

    return True


def save_guest_message(
    session_id: str,
    role: str,
    content: str,
    citations: list | None = None
):
    """Save guest conversation temporarily."""

    session = get_guest_session(session_id)

    if not session:
        return False

    session["conversation"].append({
        "role": role,
        "content": content,
        "citations": citations or [],
        "created_at": datetime.now(timezone.utc).isoformat()
    })

    return True


def delete_guest_session(session_id: str):
    """Delete temporary guest data after successful transfer."""

    if session_id not in guest_sessions:
        return False

    guest_sessions.pop(session_id, None)

    return True
