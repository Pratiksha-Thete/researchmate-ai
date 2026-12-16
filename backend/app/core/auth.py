
from fastapi import Depends, HTTPException
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials

from app.core.database import supabase

security = HTTPBearer()


def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    try:
        token = credentials.credentials

        # Verify the access token with Supabase Auth
        response = supabase.auth.get_user(token)

        if not response or not response.user:
            raise HTTPException(
                status_code=401,
                detail="Invalid authentication token."
            )

        return response.user

    except HTTPException:
        raise

    except Exception as error:
        print("Authentication error:", error)

        raise HTTPException(
            status_code=401,
            detail="Invalid or expired authentication token."
        )
