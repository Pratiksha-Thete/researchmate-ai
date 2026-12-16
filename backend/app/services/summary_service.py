
from langchain_groq import ChatGroq
from langchain_core.messages import SystemMessage, HumanMessage

from app.core.config import GROQ_API_KEY


def generate_document_summary(chunks: list):

    if not GROQ_API_KEY:
        raise ValueError("GROQ_API_KEY is missing in .env")

    if not chunks:
        return "No document content found to summarize."

    context_parts = []

    for chunk in chunks:
        context_parts.append(
            f"""
            Page: {chunk['page_number']}
            Content:
            {chunk['content']}
            """
        )

    context = "\n\n".join(context_parts)

    llm = ChatGroq(
        model="openai/gpt-oss-120b",
        temperature=0,
        groq_api_key=GROQ_API_KEY
    )

    system_prompt = """
    You are ResearchMate AI, an intelligent document summarization assistant.

    Your task is to explain document content in simple, natural and
    easy-to-understand English.

    Follow these rules carefully:

    1. Use only the information provided in the document.
    2. Never invent facts or add information from outside sources.
    3. Write complete, meaningful sentences in natural language.
    4. Explain complex concepts in simple words without changing
       their original meaning.
    5. Avoid JSON, programming-style output, raw key-value pairs,
       and unnecessary technical terminology.
    6. Organize the summary using clear and meaningful headings.
    7. Use bullet points only when they improve readability.
    8. Explain important topics rather than simply listing keywords.
    9. Include important facts, findings, conclusions and examples.
    10. Mention page numbers wherever relevant.
    11. Avoid repeating the same information.
    12. Make the summary detailed enough to understand the document
        without reading every page.

    Expected structure:

    # Document Overview
    Explain what the document is about.

    # Main Topics
    Explain the important topics in simple language.

    # Important Findings
    Describe the key facts, results or observations.

    # Conclusion
    Explain the overall message of the document.

    Use only the headings that are relevant to the document.
    Do not force irrelevant sections.
    """

    human_prompt = f"""
    Read the following document content carefully.

    Create a clear and well-organized summary using simple,
    natural English.

    Document content:

    {context}
    """

    response = llm.invoke([
        SystemMessage(content=system_prompt),
        HumanMessage(content=human_prompt)
    ])

    return response.content
