
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.database import SessionLocal
from app.models.paper import Paper
from app.services.gemini_service import generate_answer


router = APIRouter(
    prefix="/comparison",
    tags=["Paper Comparison"]
)


# --------------------------------------------------
# REQUEST MODEL
# --------------------------------------------------

class ComparisonRequest(BaseModel):
    paper_ids: list[int] = Field(min_length=2, max_length=5)


# --------------------------------------------------
# COMPARE RESEARCH PAPERS
# --------------------------------------------------

@router.post("/")
def compare_papers(request: ComparisonRequest):

    db: Session = SessionLocal()

    try:
        # Remove duplicate paper IDs
        paper_ids = list(dict.fromkeys(request.paper_ids))

        if len(paper_ids) < 2:
            raise HTTPException(
                status_code=400,
                detail="Please select at least 2 different papers."
            )

        if len(paper_ids) > 5:
            raise HTTPException(
                status_code=400,
                detail="You can compare a maximum of 5 papers."
            )

        # Fetch selected papers from database
        papers = (
            db.query(Paper)
            .filter(Paper.id.in_(paper_ids))
            .all()
        )

        # Check whether all selected papers exist
        if len(papers) != len(paper_ids):
            raise HTTPException(
                status_code=404,
                detail="One or more selected papers were not found."
            )

        # Preserve the order in which papers were selected
        papers_by_id = {
            paper.id: paper for paper in papers
        }

        papers = [
            papers_by_id[paper_id]
            for paper_id in paper_ids
        ]

        # Prepare research paper context
        context_parts = []

        for paper in papers:

            extracted_text = paper.extracted_text or ""

            if not extracted_text.strip():
                continue

            # Limit text to control Gemini prompt size
            extracted_text = extracted_text[:12000]

            context_parts.append(f"""
PAPER TITLE: {paper.title}

AUTHORS: {paper.authors or "Unavailable"}

PUBLICATION YEAR: {paper.publication_year or "Unavailable"}

PAPER CONTENT:
{extracted_text}
""")

        # Ensure at least two papers have extracted text
        if len(context_parts) < 2:
            raise HTTPException(
                status_code=400,
                detail=(
                    "At least two selected papers must contain "
                    "extracted text for comparison."
                )
            )

        context = "\n\n".join(context_parts)

        # Generate comparison instructions
        prompt = """
You are ResearchMate, an expert research paper comparison assistant.

Compare all the research papers provided in the context.

Use ONLY the information available in the provided paper content.

Prepare a detailed and structured comparison covering:

1. Research Objective
2. Problem Addressed
3. Methodology
4. Algorithms and Models
5. Datasets Used
6. Experimental Results and Performance
7. Advantages
8. Limitations

Instructions:

- Compare every selected research paper.
- Use a Markdown comparison table wherever appropriate.
- Keep each paper clearly distinguishable.
- Explain technical concepts in simple language.
- Do not invent information or experimental results.
- If information is unavailable, write:
  "Not specified in the provided paper."
- Keep the comparison factual and balanced.
- Do not assume that a newer paper is automatically better.
- End with an overall comparative analysis.
- Mention which approaches are different and why they matter.

Generate the comparison with clear headings and readable formatting.
"""

        # Generate comparison using Gemini
        comparison = generate_answer(
            question=prompt,
            context=context
        )

        # Return comparison result
        return {
            "success": True,

            "compared_papers": [
                {
                    "paper_id": paper.id,
                    "title": paper.title,
                    "authors": paper.authors,
                    "publication_year": paper.publication_year
                }
                for paper in papers
            ],

            "comparison": comparison
        }

    except HTTPException:
        raise

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=f"Paper comparison failed: {str(error)}"
        )

    finally:
        db.close()
