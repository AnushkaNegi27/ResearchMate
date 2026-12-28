
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.paper import Paper
from app.services.vector_store import index_paper, search_chunks

router = APIRouter(prefix="/search", tags=["Semantic Search"])


# Request format for search
class SearchRequest(BaseModel):
    query: str = Field(min_length=1, max_length=1000)
    top_k: int = Field(default=5, ge=1, le=20)


# --------------------------------------------------
# 1. INDEX ALL EXISTING PAPERS
# --------------------------------------------------

@router.post("/index-all")
def index_all_papers(db: Session = Depends(get_db)):

    papers = db.query(Paper).all()

    if not papers:
        return {
            "message": "No research papers found",
            "indexed_papers": 0,
            "total_chunks": 0
        }

    indexed_papers = 0
    total_chunks = 0
    failed_papers = []

    for paper in papers:
        try:
            chunks = index_paper(paper)

            if chunks > 0:
                indexed_papers += 1
                total_chunks += chunks

        except Exception as error:
            failed_papers.append({
                "paper_id": paper.id,
                "title": paper.title,
                "error": str(error)
            })

    return {
        "message": "Paper indexing completed",
        "indexed_papers": indexed_papers,
        "total_papers": len(papers),
        "total_chunks": total_chunks,
        "failed_papers": failed_papers
    }


# --------------------------------------------------
# 2. SEMANTIC SEARCH
# --------------------------------------------------

@router.post("/")
def semantic_search(
    request: SearchRequest,
    db: Session = Depends(get_db)
):

    query = request.query.strip()

    if not query:
        raise HTTPException(
            status_code=400,
            detail="Search query cannot be empty"
        )

    try:
        results = search_chunks(
            query=query,
            top_k=request.top_k
        )

        return {
            "query": query,
            "total_results": len(results),
            "results": results
        }

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=f"Semantic search failed: {str(error)}"
        )
