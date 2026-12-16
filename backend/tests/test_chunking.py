
from app.services.chunking_service import split_text_into_chunks

sample_pages = [
    {
        "page_number": 1,
        "text": """
        ResearchMate AI is a document intelligence assistant.
        It helps users upload PDFs and ask questions.
        It uses Retrieval Augmented Generation.
        """
    }
]

chunks = split_text_into_chunks(sample_pages)

print("Total chunks:", len(chunks))

for chunk in chunks:
    print("\n--------------------")
    print("Chunk Index:", chunk["chunk_index"])
    print("Page Number:", chunk["page_number"])
    print("Content:", chunk["content"])
