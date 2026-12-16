
import fitz  # PyMuPDF


def extract_text_from_pdf(file_bytes: bytes):
    """
    Extract text from every page of a PDF.
    Returns page-wise text with page numbers.
    """

    extracted_pages = []

    pdf_document = fitz.open(
        stream=file_bytes,
        filetype="pdf"
    )

    try:
        for page_number, page in enumerate(pdf_document, start=1):
            text = page.get_text("text").strip()

            if text:
                extracted_pages.append({
                    "page_number": page_number,
                    "text": text
                })

    finally:
        pdf_document.close()

    return extracted_pages
