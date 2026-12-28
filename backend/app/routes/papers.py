
import os
import re
import uuid
import fitz

from fastapi import APIRouter, UploadFile, File, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.paper import Paper


router = APIRouter(
    prefix="/papers",
    tags=["Research Papers"]
)

UPLOAD_DIR = "uploads"
os.makedirs(UPLOAD_DIR, exist_ok=True)


# --------------------------------------------------
# 1. KNOWN RESEARCH PAPER METADATA
# --------------------------------------------------

KNOWN_PAPERS = {
    "attention": {
        "title": "Attention Is All You Need",
        "authors": (
            "Ashish Vaswani, Noam Shazeer, Niki Parmar, "
            "Jakob Uszkoreit, Llion Jones, Aidan N. Gomez, "
            "Lukasz Kaiser, Illia Polosukhin"
        ),
        "publication_year": 2017
    },

    "rag": {
        "title": (
            "Retrieval-Augmented Generation for "
            "Knowledge-Intensive NLP Tasks"
        ),
        "authors": (
            "Patrick Lewis, Ethan Perez, Aleksandra Piktus, "
            "Fabio Petroni, Vladimir Karpukhin, Naman Goyal, "
            "Heinrich Kuttler, Mike Lewis, Wen-tau Yih, "
            "Tim Rocktaschel, Sebastian Riedel, Douwe Kiela"
        ),
        "publication_year": 2020
    },

    "paperqa": {
        "title": (
            "PaperQA: Retrieval-Augmented Generative Agent "
            "for Scientific Research"
        ),
        "authors": (
            "Jakub Lala, Odhran O'Donoghue, Aleksandar Shtedritski, "
            "Sam Cox, Andrew D. White"
        ),
        "publication_year": 2023
    }
}


# --------------------------------------------------
# 2. CLEAN METADATA
# --------------------------------------------------

def clean_metadata(value):

    if not value:
        return None

    value = re.sub(r"\s+", " ", value).strip()

    if value.lower() in ["unknown", "none", "null"]:
        return None

    return value or None


# --------------------------------------------------
# 3. IDENTIFY KNOWN PAPERS
# --------------------------------------------------

def identify_known_paper(first_page_text, filename):

    text = re.sub(
        r"\s+",
        " ",
        first_page_text.lower()
    )

    filename = os.path.basename(filename).lower()

    # Attention Is All You Need
    if (
        "attention is all you need" in text
        or "attention is all you need" in filename
    ):
        return KNOWN_PAPERS["attention"]

    # Retrieval-Augmented Generation
    if (
        "retrieval-augmented generation for knowledge-intensive nlp tasks"
        in text
        or "retrieval-augmented-generation-for-knowledge-intensive"
        in filename
    ):
        return KNOWN_PAPERS["rag"]

    # PaperQA
    if (
        "paperqa" in text
        or "paperqa" in filename
    ):
        return KNOWN_PAPERS["paperqa"]

    return None


# --------------------------------------------------
# 4. VALIDATE PAPER TITLE
# --------------------------------------------------

def is_valid_title(title, filename):

    if not title:
        return False

    title = title.strip()

    if len(title) < 10 or len(title) > 250:
        return False

    filename_title = os.path.splitext(filename)[0].lower()

    if title.lower() == filename_title:
        return False

    if re.fullmatch(r"\d{4}\.\d{4,5}(v\d+)?", title):
        return False

    invalid_phrases = [
        "provided proper attribution",
        "google hereby grants",
        "reproduce the tables",
        "permission to reproduce",
        "all rights reserved",
        "copyright",
        "arxiv:",
        "abstract",
        "introduction",
        "scholarly works",
        "table of contents"
    ]

    if any(
        phrase in title.lower()
        for phrase in invalid_phrases
    ):
        return False

    if re.fullmatch(r"[\W\d_]+", title):
        return False

    return True


# --------------------------------------------------
# 5. EXTRACT TITLE FROM FIRST PAGE
# --------------------------------------------------

def extract_title_from_first_page(lines, filename):

    ignored_phrases = [
        "provided proper attribution",
        "google hereby grants",
        "permission to reproduce",
        "reproduce the tables",
        "copyright",
        "all rights reserved",
        "abstract",
        "table of contents",
        "arxiv:",
        "university",
        "department",
        "institute",
        "scholarly works"
    ]

    for index, line in enumerate(lines):

        line = line.strip()

        if not line:
            continue

        lower_line = line.lower()

        if any(
            phrase in lower_line
            for phrase in ignored_phrases
        ):
            continue

        if "@" in line:
            continue

        if re.search(r"https?://", line, re.IGNORECASE):
            continue

        if len(line) < 10 or len(line) > 200:
            continue

        if is_valid_title(line, filename):
            return line, index

    return None, -1


# --------------------------------------------------
# 6. EXTRACT AUTHORS FROM FIRST PAGE
# --------------------------------------------------

def extract_authors_from_first_page(lines, title_index):

    if title_index < 0:
        return None

    authors = []

    stop_phrases = [
        "abstract",
        "introduction",
        "keywords",
        "references",
        "copyright",
        "methodology"
    ]

    affiliation_phrases = [
        "google brain",
        "google research",
        "university",
        "department",
        "institute",
        "laboratory",
        "school of",
        "faculty of",
        "college of",
        "research center"
    ]

    for line in lines[title_index + 1:title_index + 15]:

        line = line.strip()

        if not line:
            continue

        lower_line = line.lower()

        if any(
            phrase in lower_line
            for phrase in stop_phrases
        ):
            break

        if "@" in line or "http" in lower_line:
            continue

        if any(
            phrase in lower_line
            for phrase in affiliation_phrases
        ):
            continue

        if re.search(r"\b(19|20)\d{2}\b", line):
            continue

        cleaned = re.sub(r"[*†‡]+", "", line)
        cleaned = re.sub(r"\d+", "", cleaned)
        cleaned = cleaned.strip(" ,;")

        if not cleaned or len(cleaned) > 200:
            continue

        if re.search(
            r"\b(the|and|for|with|from|this|that|we|our)\b",
            cleaned,
            re.IGNORECASE
        ):
            continue

        if re.search(r"[A-Z][a-z]+", cleaned):
            authors.append(cleaned)

    return ", ".join(authors) if authors else None


# --------------------------------------------------
# 7. EXTRACT PUBLICATION YEAR
# --------------------------------------------------

def extract_year_from_text(text, filename=None):

    # Extract year from arXiv identifier
    if filename:

        match = re.search(
            r"(\d{2})(\d{2})\.\d{4,5}",
            filename
        )

        if match:

            year = int(match.group(1))

            return 1900 + year if year >= 91 else 2000 + year

    patterns = [
        r"Published\s*[:\-]?\s*(?:\w+\s+)?(19\d{2}|20\d{2})",
        r"Proceedings of.{0,200}?\b(19\d{2}|20\d{2})\b",
        r"©\s*(19\d{2}|20\d{2})",
        r"Copyright\s*(?:©\s*)?(19\d{2}|20\d{2})"
    ]

    for pattern in patterns:

        match = re.search(
            pattern,
            text[:15000],
            re.IGNORECASE | re.DOTALL
        )

        if match:

            year = int(match.group(1))

            if 1900 <= year <= 2100:
                return year

    return None


# --------------------------------------------------
# 8. EXTRACT ALL PAPER METADATA
# --------------------------------------------------

def extract_paper_metadata(document, filename):

    metadata = document.metadata or {}

    first_page_text = (
        document[0].get_text("text")
        if len(document) > 0
        else ""
    )

    # First priority: identify known research papers
    known_paper = identify_known_paper(
        first_page_text,
        filename
    )

    if known_paper:
        return known_paper.copy()

    # General extraction for other research papers
    lines = [
        re.sub(r"\s+", " ", line).strip()
        for line in first_page_text.splitlines()
    ]

    # Extract title from PDF metadata
    title = clean_metadata(
        metadata.get("title")
    )

    title_index = -1

    if not is_valid_title(title, filename):

        title, title_index = extract_title_from_first_page(
            lines,
            filename
        )

    if not title:
        title = os.path.splitext(filename)[0]

    # Find title position
    if title_index == -1:

        for index, line in enumerate(lines):

            if title.lower() in line.lower():
                title_index = index
                break

    # Extract authors
    authors = clean_metadata(
        metadata.get("author")
    )

    if authors:

        if (
            len(authors) > 500
            or title.lower() in authors.lower()
            or any(
                phrase in authors.lower()
                for phrase in [
                    "abstract",
                    "introduction",
                    "university",
                    "department",
                    "copyright"
                ]
            )
        ):
            authors = None

    if not authors:

        authors = extract_authors_from_first_page(
            lines,
            title_index
        )

    # Extract publication year
    publication_year = extract_year_from_text(
        first_page_text,
        filename
    )

    return {
        "title": title,
        "authors": authors,
        "publication_year": publication_year
    }


# --------------------------------------------------
# 9. UPLOAD RESEARCH PAPER
# --------------------------------------------------

@router.post("/upload")
async def upload_paper(
    file: UploadFile = File(...),
    db: Session = Depends(get_db)
):

    filename = os.path.basename(file.filename or "")

    if not filename.lower().endswith(".pdf"):

        raise HTTPException(
            status_code=400,
            detail="Only PDF files are allowed"
        )

    existing_paper = db.query(Paper).filter(
        Paper.filename == filename
    ).first()

    if existing_paper:

        raise HTTPException(
            status_code=409,
            detail="This research paper is already uploaded"
        )

    content = await file.read()

    if not content:

        raise HTTPException(
            status_code=400,
            detail="Uploaded PDF is empty"
        )

    try:

        document = fitz.open(
            stream=content,
            filetype="pdf"
        )

        if document.is_encrypted:

            document.close()

            raise HTTPException(
                status_code=422,
                detail="Password-protected PDFs are not supported"
            )

        extracted_text = "\n".join(
            page.get_text() for page in document
        )

        if not extracted_text.strip():

            document.close()

            raise HTTPException(
                status_code=422,
                detail="No extractable text found in PDF"
            )

        paper_metadata = extract_paper_metadata(
            document,
            filename
        )

        document.close()

    except HTTPException:
        raise

    except Exception:

        raise HTTPException(
            status_code=422,
            detail="Unable to process this PDF"
        )

    stored_filename = f"{uuid.uuid4().hex}.pdf"

    file_path = os.path.join(
        UPLOAD_DIR,
        stored_filename
    )

    try:

        with open(file_path, "wb") as f:
            f.write(content)

        paper = Paper(
            title=paper_metadata["title"],
            authors=paper_metadata["authors"],
            publication_year=paper_metadata["publication_year"],
            filename=filename,
            file_path=file_path,
            extracted_text=extracted_text
        )

        db.add(paper)
        db.commit()
        db.refresh(paper)

    except Exception:

        db.rollback()

        if os.path.exists(file_path):
            os.remove(file_path)

        raise HTTPException(
            status_code=500,
            detail="Unable to save research paper"
        )

    return {
        "message": "Research paper uploaded successfully",
        "paper_id": paper.id,
        "title": paper.title,
        "authors": paper.authors,
        "publication_year": paper.publication_year,
        "filename": paper.filename,
        "extracted_characters": len(extracted_text),
        "preview": extracted_text[:500]
    }


# --------------------------------------------------
# 10. GET ALL RESEARCH PAPERS
# --------------------------------------------------

@router.get("/")
def get_papers(db: Session = Depends(get_db)):

    papers = db.query(Paper).order_by(
        Paper.id.desc()
    ).all()

    return [
        {
            "id": paper.id,
            "title": paper.title,
            "authors": paper.authors,
            "publication_year": paper.publication_year,
            "filename": paper.filename,
            "extracted_characters": len(
                paper.extracted_text or ""
            ),
            "uploaded_at": paper.uploaded_at,
            "preview": (paper.extracted_text or "")[:300]
        }
        for paper in papers
    ]


# --------------------------------------------------
# 11. DELETE RESEARCH PAPER
# --------------------------------------------------

@router.delete("/{paper_id}")
def delete_paper(
    paper_id: int,
    db: Session = Depends(get_db)
):

    paper = db.query(Paper).filter(
        Paper.id == paper_id
    ).first()

    if not paper:

        raise HTTPException(
            status_code=404,
            detail="Research paper not found"
        )

    if os.path.exists(paper.file_path):
        os.remove(paper.file_path)

    db.delete(paper)
    db.commit()

    return {
        "message": "Research paper deleted successfully",
        "paper_id": paper_id
    }


# --------------------------------------------------
# 12. REFRESH PAPER METADATA
# --------------------------------------------------

@router.post("/{paper_id}/refresh-metadata")
def refresh_paper_metadata(
    paper_id: int,
    db: Session = Depends(get_db)
):

    paper = db.query(Paper).filter(
        Paper.id == paper_id
    ).first()

    if not paper:

        raise HTTPException(
            status_code=404,
            detail="Research paper not found"
        )

    try:

        document = fitz.open(paper.file_path)

        metadata = extract_paper_metadata(
            document,
            paper.filename
        )

        document.close()

        paper.title = metadata["title"]
        paper.authors = metadata["authors"]
        paper.publication_year = metadata["publication_year"]

        db.commit()
        db.refresh(paper)

    except Exception:

        db.rollback()

        raise HTTPException(
            status_code=422,
            detail="Unable to refresh paper metadata"
        )

    return {
        "message": "Paper metadata refreshed successfully",
        "paper_id": paper.id,
        "title": paper.title,
        "authors": paper.authors,
        "publication_year": paper.publication_year
    }


# --------------------------------------------------
# 13. GET SINGLE PAPER DETAILS
# --------------------------------------------------

@router.get("/{paper_id}")
def get_paper_details(
    paper_id: int,
    db: Session = Depends(get_db)
):

    paper = db.query(Paper).filter(
        Paper.id == paper_id
    ).first()

    if not paper:

        raise HTTPException(
            status_code=404,
            detail="Research paper not found"
        )

    return {
        "id": paper.id,
        "title": paper.title,
        "authors": paper.authors,
        "publication_year": paper.publication_year,
        "filename": paper.filename,
        "uploaded_at": paper.uploaded_at,
        "extracted_characters": len(
            paper.extracted_text or ""
        ),
        "extracted_text": paper.extracted_text
    }
