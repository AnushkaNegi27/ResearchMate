
import re

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.database import SessionLocal
from app.models.paper import Paper
from app.services.gemini_service import generate_answer


router = APIRouter(
    prefix="/literature-review",
    tags=["Literature Review"]
)


# --------------------------------------------------
# 1. REQUEST MODEL
# --------------------------------------------------

class LiteratureReviewRequest(BaseModel):
    paper_ids: list[int] = Field(min_length=2, max_length=5)


# --------------------------------------------------
# 2. SPLIT TEXT INTO SOURCE CHUNKS
# --------------------------------------------------

def split_into_source_chunks(text, chunk_size=1200, overlap=150):

    text = " ".join(text.split())

    if not text:
        return []

    chunks = []
    start = 0

    while start < len(text):

        end = min(start + chunk_size, len(text))

        # Prefer ending at a word boundary
        if end < len(text):

            space_index = text.rfind(" ", start, end)

            if space_index > start:
                end = space_index

        chunk = text[start:end].strip()

        if chunk:
            chunks.append(chunk)

        if end >= len(text):
            break

        start = max(end - overlap, start + 1)

    return chunks


# --------------------------------------------------
# 3. GENERATE LITERATURE REVIEW
# --------------------------------------------------

@router.post("/")
def generate_literature_review(request: LiteratureReviewRequest):

    db: Session = SessionLocal()

    try:

        # Remove duplicate paper IDs
        paper_ids = list(dict.fromkeys(request.paper_ids))

        if len(paper_ids) < 2:

            raise HTTPException(
                status_code=400,
                detail="Please select at least 2 different research papers."
            )

        if len(paper_ids) > 5:

            raise HTTPException(
                status_code=400,
                detail="You can select a maximum of 5 papers."
            )

        # Fetch selected papers
        papers = (
            db.query(Paper)
            .filter(Paper.id.in_(paper_ids))
            .all()
        )

        if len(papers) != len(paper_ids):

            raise HTTPException(
                status_code=404,
                detail="One or more selected papers were not found."
            )

        # Preserve user's selected paper order
        paper_map = {
            paper.id: paper
            for paper in papers
        }

        papers = [
            paper_map[paper_id]
            for paper_id in paper_ids
        ]

        # Prepare context and source information
        context_parts = []
        reviewed_papers = []
        sources = []

        for paper in papers:

            extracted_text = (
                paper.extracted_text or ""
            ).strip()

            if not extracted_text:
                continue

            # Maintain the previous text limit
            extracted_text = extracted_text[:10000]

            reviewed_papers.append({
                "id": paper.id,
                "title": paper.title,
                "authors": paper.authors,
                "publication_year": paper.publication_year
            })

            chunks = split_into_source_chunks(
                extracted_text
            )

            for chunk_index, chunk in enumerate(chunks):

                # Generate a unique source ID
                source_id = f"S{len(sources) + 1}"

                source = {
                    "source_id": source_id,
                    "paper_id": paper.id,
                    "title": paper.title,
                    "authors": paper.authors,
                    "publication_year": paper.publication_year,
                    "chunk_index": chunk_index,
                    "excerpt": chunk
                }

                sources.append(source)

                context_parts.append(
                    f"""
                    SOURCE ID: [{source_id}]

                    PAPER TITLE: {paper.title}

                    AUTHORS: {paper.authors or "Not specified"}

                    PUBLICATION YEAR:
                    {paper.publication_year or "Not specified"}

                    TEXT SEGMENT:
                    {chunk}
                    """
                )

        # At least two papers must contain extracted text
        if len(reviewed_papers) < 2:

            raise HTTPException(
                status_code=400,
                detail="At least 2 selected papers must contain extracted text."
            )

        context = "\n\n".join(context_parts)

        # --------------------------------------------------
        # 4. LITERATURE REVIEW PROMPT
        # --------------------------------------------------

        prompt = """
        Generate a well-structured academic literature review
        using ONLY the research paper excerpts provided in the context.

        Follow this structure:

        1. Title
        2. Introduction
        3. Review of Individual Research Papers
        4. Research Methodologies and Techniques
        5. Comparative Analysis of Existing Studies
        6. Common Findings and Research Trends
        7. Research Gaps and Limitations
        8. Future Research Directions
        9. Conclusion
        10. References

        IMPORTANT SOURCE-CITATION RULES:

        - Every important factual claim must have an inline citation.
        - Use ONLY source IDs provided in the context.
        - Write citations in this format: [S1] or [S1, S2].
        - Use multiple source IDs when multiple excerpts support a claim.
        - Place citations immediately after the relevant statement.
        - Never invent source IDs, authors, years, results or references.
        - Do not cite a source unless its excerpt supports the statement.
        - Do not present unsupported claims as established facts.
        - Clearly distinguish paper findings from suggested future directions.
        - Do not invent experimental results or evaluation metrics.
        - Mention when relevant information is unavailable.

        REVIEW INSTRUCTIONS:

        - Explain the contribution of each paper.
        - Compare methodologies, techniques and findings.
        - Identify similarities and differences.
        - Identify research gaps only when supported by the excerpts.
        - Use clear academic language.
        - Include only supplied papers in References.
        - Use the paper title, authors and publication year as provided.
        - Do not treat missing information as evidence.

        The source IDs are evidence references, not paper numbers.

        Write a detailed and organized academic literature review.
        """

        # --------------------------------------------------
        # 5. GENERATE REVIEW USING GEMINI
        # --------------------------------------------------

        literature_review = generate_answer(
            question=prompt,
            context=context
        )

        if not literature_review or not literature_review.strip():

            raise HTTPException(
                status_code=500,
                detail="The AI could not generate a literature review."
            )

        # --------------------------------------------------
        # 6. EXTRACT ALL CITED SOURCE IDS
        # --------------------------------------------------

        # Handles both:
        # [S1]
        # [S1, S2]
        # [S1, S5, S10]

        cited_source_ids = sorted(
            set(
                re.findall(
                    r"\bS\d+\b",
                    literature_review
                )
            ),
            key=lambda source_id: int(source_id[1:])
        )

        # --------------------------------------------------
        # 7. VALIDATE SOURCE IDS
        # --------------------------------------------------

        valid_source_ids = {
            source["source_id"]
            for source in sources
        }

        # Citations that do not exist in the supplied sources
        invalid_citations = [
            source_id
            for source_id in cited_source_ids
            if source_id not in valid_source_ids
        ]

        # Only valid citations
        valid_cited_source_ids = [
            source_id
            for source_id in cited_source_ids
            if source_id in valid_source_ids
        ]

        # --------------------------------------------------
        # 8. RETURN RESPONSE
        # --------------------------------------------------

        return {
            "success": True,

            "reviewed_papers": reviewed_papers,

            "literature_review": literature_review,

            "sources": sources,

            "cited_source_ids": valid_cited_source_ids,

            "invalid_citations": invalid_citations
        }

    except HTTPException:
        raise

    except Exception as e:

        raise HTTPException(
            status_code=500,
            detail=f"Literature review generation failed: {str(e)}"
        )

    finally:
        db.close()
