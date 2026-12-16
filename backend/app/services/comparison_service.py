
from langchain_groq import ChatGroq
from langchain_core.messages import SystemMessage, HumanMessage

from app.core.config import GROQ_API_KEY


def compare_documents(document1_chunks: list, document2_chunks: list):

    if not GROQ_API_KEY:
        raise ValueError("GROQ_API_KEY is missing in .env")

    if not document1_chunks or not document2_chunks:
        raise ValueError("Both documents must contain text.")

    def prepare_document(chunks, max_chars=7000):
        parts = []
        total_chars = 0

        for chunk in chunks:
            content = chunk["content"]

            remaining = max_chars - total_chars

            if remaining <= 0:
                break

            content = content[:remaining]

            parts.append(
                f"Page {chunk['page_number']}: {content}"
            )

            total_chars += len(content)

        return "\n\n".join(parts)

    document1_text = prepare_document(document1_chunks)
    document2_text = prepare_document(document2_chunks)

    llm = ChatGroq(
        model="openai/gpt-oss-120b",
        temperature=0,
        groq_api_key=GROQ_API_KEY
    )

    system_prompt = """
    You are ResearchMate AI, an expert document comparison assistant.

    Compare the two documents using only their provided content.

    Include:
    1. Overview of both documents.
    2. Common topics and similarities.
    3. Major differences.
    4. Important technical comparisons.
    5. Unique information in each document.
    6. Final conclusion.

    Rules:
    - Never invent information.
    - Clearly identify Document 1 and Document 2.
    - Mention relevant page numbers.
    - Use headings and bullet points.
    """

    human_prompt = f"""
    DOCUMENT 1:
    {document1_text}

    DOCUMENT 2:
    {document2_text}

    Compare these documents.
    """

    response = llm.invoke([
        SystemMessage(content=system_prompt),
        HumanMessage(content=human_prompt)
    ])

    return response.content
