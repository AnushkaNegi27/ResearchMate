# ResearchMate
### AI-Powered Research Intelligence and Knowledge Discovery Platform

ResearchMate is an AI-powered research assistance platform designed to simplify the process of reading, searching, understanding, and analysing academic research papers.

The platform combines semantic search, Retrieval-Augmented Generation (RAG), and Large Language Models (LLMs) to help students and researchers explore research papers more efficiently.

## Key Features

- **PDF Upload and Research Library:** Upload and manage research papers in one place.
- **PDF Text Extraction:** Extract text and metadata from research documents using PyMuPDF.
- **Semantic Search:** Find relevant information based on the meaning of queries rather than exact keyword matching.
- **AI Research Assistant:** Ask questions about uploaded research papers and receive context-based answers using RAG.
- **Multi-Paper Comparison:** Compare 2–5 research papers based on objectives, methodologies, datasets, findings, advantages, and limitations.
- **Literature Review Generation:** Generate structured literature reviews with source references.
- **PDF Export:** Download generated paper comparisons and literature reviews.

## Technology Stack

| Component | Technology |
|---|---|
| Frontend | React, Vite, Tailwind CSS |
| Backend | FastAPI |
| Database | SQLite |
| ORM | SQLAlchemy |
| Vector Database | ChromaDB |
| Embedding Model | all-MiniLM-L6-v2 |
| PDF Extraction | PyMuPDF |
| Large Language Model | Google Gemini API |

## System Architecture

1. **Document Upload:** Users upload research papers in PDF format.
2. **Text Extraction:** PyMuPDF extracts text and metadata from the documents.
3. **Text Processing:** Extracted text is divided into smaller chunks.
4. **Embedding Generation:** Sentence Transformers converts text chunks into numerical embeddings.
5. **Vector Storage:** ChromaDB stores embeddings for similarity-based retrieval.
6. **Information Retrieval:** Relevant chunks are retrieved based on user queries.
7. **AI Response Generation:** Gemini receives the retrieved context and generates understandable responses.
8. **Output:** Users can explore search results, AI answers, paper comparisons, and generated literature reviews.

## Project Structure

```text
ResearchMate/
│
├── backend/
│   ├── app/
│   │   ├── models/
│   │   ├── routes/
│   │   ├── services/
│   │   ├── utils/
│   │   ├── database.py
│   │   └── main.py
│   │
│   ├── requirements.txt
│   └── check_models.py
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   ├── layouts/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── App.jsx
│   │   └── main.jsx
│   │
│   └── package.json
│
├── .gitignore
└── README.md
```

## Installation and Setup

### 1. Clone the Repository

```bash
git clone https://github.com/AnushkaNegi27/ResearchMate.git
cd ResearchMate
```

### 2. Backend Setup

Navigate to the backend directory:

```bash
cd backend
```

Create and activate a virtual environment:

```bash
python -m venv venv
venv\Scripts\activate
```

Install the required dependencies:

```bash
pip install -r requirements.txt
```

### 3. Configure Environment Variables

Create a `.env` file inside the `backend` directory.

Add your Gemini API key:

```env
GEMINI_API_KEY=your_gemini_api_key
```

Replace the placeholder with your actual API key.

**Important:** Never upload your `.env` file or API keys to GitHub.

### 4. Run the Backend

From the `backend` directory, run:

```bash
uvicorn app.main:app --reload
```

### 5. Frontend Setup

Open a new terminal and navigate to the frontend directory:

```bash
cd frontend
```

Install dependencies:

```bash
npm install
```

Start the development server:

```bash
npm run dev
```

Open the local URL displayed in your terminal to access ResearchMate.

## Implementation and Testing

The current prototype includes the following implemented and tested functionalities:

- PDF upload and research library management.
- PDF text extraction and metadata processing.
- Semantic indexing and search.
- RAG-based AI question answering with source references.
- Multi-paper comparison with PDF export.
- Literature review generation with inline source references and PDF export.

**Semantic Search Testing:**
- Research papers indexed: 3
- Text chunks indexed: 206
- Embedding model: all-MiniLM-L6-v2

These are prototype testing observations, not formal model accuracy metrics.

## Current Limitations

- Scanned PDF OCR support is not currently implemented.
- Complex tables, equations, and images may not be extracted accurately.
- AI-generated responses may require manual verification.
- AI functionalities depend on Gemini API availability and internet connectivity.

## Future Scope

- OCR support for scanned research documents.
- Advanced research gap identification.
- Improved retrieval and citation verification.
- Support for additional document formats.
- Enhanced research analysis capabilities.

---

*ResearchMate — Making Academic Research Smarter and Simpler.*
