
from fastapi import FastAPI, Depends
from fastapi.middleware.cors import CORSMiddleware

from app.api.routes import guest
from app.api.routes import documents, search, qa, conversations, dashboard
from app.core.auth import get_current_user

app = FastAPI(
    title="ResearchMate AI",
    description="RAG-powered Research and Document Intelligence Assistant",
    version="1.0.0"
)

# Allow local and deployed React frontends
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "https://researchmate-ai-bice.vercel.app"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register API routes
app.include_router(documents.router)
app.include_router(search.router)
app.include_router(qa.router)
app.include_router(conversations.router)
app.include_router(dashboard.router)
app.include_router(guest.router)


@app.get("/")
def root():
    return {
        "message": "ResearchMate AI Backend is running!"
    }


# Test authenticated user
@app.get("/api/auth/me")
def get_authenticated_user(
    current_user=Depends(get_current_user)
):
    return {
        "message": "Authentication successful!",
        "user_id": str(current_user.id),
        "email": current_user.email
    }
