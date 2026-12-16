
from supabase import create_client, Client

from app.core.config import (
    SUPABASE_URL,
    SUPABASE_SECRET_KEY
)

# Create Supabase client
supabase: Client = create_client(
    SUPABASE_URL,
    SUPABASE_SECRET_KEY
)

print("Supabase client initialized successfully!")
