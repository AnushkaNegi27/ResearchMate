
import json

from fastapi import APIRouter, HTTPException
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field

from app.services.vector_store import search_chunks
from app.services.gemini_service import stream_answer


router = APIRouter(
    prefix="/chat",
    tags=["AI Research Assistant"]
)


# --------------------------------------------------
# REQUEST MODEL
# --------------------------------------------------

class ChatRequest(BaseModel):
    question: str = Field(min_length=1, max_length=2000)
    top_k: int = Field(default=5, ge=1, le=10)


# --------------------------------------------------
# STREAMING AI RESEARCH ASSISTANT
# --------------------------------------------------

@router.post("/")

def chat_with_researchmate(request: ChatRequest):

    question = request.question.strip()

    if not question:
        raise HTTPException(
            status_code=400,
            detail="Question cannot be empty"
        )

    # Retrieve relevant research paper chunks
    try:
        results = search_chunks(
            query=question,
            top_k=request.top_k
        )

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=f"Search failed: {str(error)}"
        )

    if not results:
        return {
            "question": question,
            "answer": (
                "No relevant research paper content was found "
                "in your library. Please upload and index papers first."
            ),
            "sources": []
        }

    # Prepare context for Gemini
    context_parts = []

    for index, result in enumerate(results, start=1):

        context_parts.append(
            f"""
Source {index}
Paper Title: {result['title']}
Authors: {result['authors']}
Publication Year: {result['publication_year']}

Relevant Content:
{result['text']}
"""
        )

    context = "\n".join(context_parts)

    # Prepare source references
    sources = [
        {
            "paper_id": result["paper_id"],
            "title": result["title"],
            "publication_year": result["publication_year"],
            "chunk_index": result["chunk_index"],
            "similarity": result["similarity"]
        }
        for result in results
    ]

    # Stream answer and send sources as the first event
    def generate_events():

        try:
            yield (
                json.dumps({
                    "type": "sources",
                    "sources": sources
                }) + "\n"
            )

            for text in stream_answer(
                question=question,
                context=context
            ):

                yield (
                    json.dumps({
                        "type": "token",
                        "content": text
                    }) + "\n"
                )

            yield (
                json.dumps({
                    "type": "done"
                }) + "\n"
            )

        except Exception as error:

            yield (
                json.dumps({
                    "type": "error",
                    "message": str(error)
                }) + "\n"
            )

    return StreamingResponse(
        generate_events(),
        media_type="application/x-ndjson",
        headers={
            "Cache-Control": "no-cache",
            "X-Accel-Buffering": "no"
        }
    )
