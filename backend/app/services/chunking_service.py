
from langchain_text_splitters import RecursiveCharacterTextSplitter


def split_text_into_chunks(extracted_pages):

    text_splitter = RecursiveCharacterTextSplitter(
        chunk_size=500,
        chunk_overlap=100,
        separators=["\n\n", "\n", " ", ""]
    )

    all_chunks = []

    for page in extracted_pages:

        page_number = page["page_number"]
        page_text = page["text"]

        chunks = text_splitter.split_text(page_text)

        for index, chunk in enumerate(chunks):

            all_chunks.append({
                "chunk_index": index,
                "page_number": page_number,
                "content": chunk
            })

    return all_chunks
