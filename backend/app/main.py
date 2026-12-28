
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.database import Base, engine
from app.models.paper import Paper

from app.routes.papers import router as papers_router
from app.routes.search import router as search_router
from app.routes.chat import router as chat_router
from app.routes.comparison import router as comparison_router
from app.routes.literature_review import router as literature_review_router


# INITIALIZE FASTAPI APPLICATION

app = FastAPI(
    title="ResearchMate API",
    description="AI-Powered Research Intelligence Platform",
    version="1.0.0"
)


# INITIALIZE DATABASE

Base.metadata.create_all(bind=engine)


# CORS CONFIGURATION

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# REGISTER API ROUTERS

app.include_router(papers_router)
app.include_router(search_router)
app.include_router(chat_router)
app.include_router(comparison_router)
app.include_router(literature_review_router)


# HOME ENDPOINT

@app.get("/")
def home():
    return {
        "message": "Welcome to ResearchMate API!",
        "status": "Running"
    }


# HEALTH CHECK ENDPOINT

@app.get("/health")
def health():
    return {
        "status": "healthy"
    }
