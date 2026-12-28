
import os
from pathlib import Path

from dotenv import load_dotenv
from google import genai


# --------------------------------------------------
# 1. LOAD ENVIRONMENT VARIABLES
# --------------------------------------------------

BASE_DIR = Path(__file__).resolve().parents[2]
ENV_PATH = BASE_DIR / ".env"

load_dotenv(ENV_PATH)

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")

if not GEMINI_API_KEY:
    raise ValueError(
        "GEMINI_API_KEY not found. Please check your .env file."
    )


# --------------------------------------------------
# 2. INITIALIZE GEMINI CLIENT
# --------------------------------------------------

client = genai.Client(api_key=GEMINI_API_KEY)

# Primary model followed by fallback models
GEMINI_MODELS = [
    "gemini-3.1-flash-lite",
    "gemini-3.5-flash-lite",
    "gemini-3.5-flash",
    "gemini-3.6-flash",
]


# --------------------------------------------------
# 3. CREATE PROMPT
# --------------------------------------------------

def create_prompt(question, context):

    return f"""
You are ResearchMate, an AI research assistant.

Answer the user's question using ONLY the research paper
context provided below.

Instructions:
1. Give clear and accurate answers.
2. Do not invent information.
3. If the context does not contain the answer,
   clearly say that the available papers do not provide
   enough information.
4. Explain technical concepts in simple language.
5. Use headings and bullet points when useful.
6. Keep answers focused and avoid unnecessary repetition.
7. Mention relevant paper titles when appropriate.

RESEARCH PAPER CONTEXT:
{context}

USER QUESTION:
{question}

ANSWER:
"""


# --------------------------------------------------
# 4. CHECK WHETHER ERROR ALLOWS FALLBACK
# --------------------------------------------------

def is_retryable_error(error):

    error_message = str(error).lower()

    retryable_codes = [
        "429",
        "500",
        "502",
        "503",
        "504",
        "404",
        "unavailable",
        "resource_exhausted",
        "not_found",
        "overloaded",
    ]

    return any(
        code in error_message
        for code in retryable_codes
    )


# --------------------------------------------------
# 5. NORMAL AI RESPONSE WITH FALLBACK
# Used by Paper Comparison
# --------------------------------------------------

def generate_answer(question, context):

    prompt = create_prompt(question, context)

    errors = []

    for model in GEMINI_MODELS:

        try:
            print(f"Trying Gemini model: {model}")

            response = client.models.generate_content(
                model=model,
                contents=prompt
            )

            answer = response.text

            if not answer:
                raise RuntimeError(
                    "Gemini returned an empty response."
                )

            print(f"Successfully generated using: {model}")

            return answer

        except Exception as error:

            print(f"Model {model} failed: {error}")

            errors.append(
                f"{model}: {str(error)}"
            )

            if not is_retryable_error(error):
                break

    raise RuntimeError(
        "All available Gemini models failed. "
        + " | ".join(errors)
    )


# --------------------------------------------------
# 6. STREAMING AI RESPONSE WITH FALLBACK
# Used by AI Assistant
# --------------------------------------------------

def stream_answer(question, context):

    prompt = create_prompt(question, context)

    errors = []

    for model in GEMINI_MODELS:

        received_content = False

        try:
            print(f"Trying streaming model: {model}")

            response_stream = client.models.generate_content_stream(
                model=model,
                contents=prompt
            )

            for chunk in response_stream:

                text = chunk.text

                if text:
                    received_content = True
                    yield text

            if received_content:
                print(f"Streaming completed using: {model}")
                return

            raise RuntimeError(
                "Gemini returned an empty streaming response."
            )

        except Exception as error:

            print(f"Streaming model {model} failed: {error}")

            errors.append(
                f"{model}: {str(error)}"
            )

            # Do not retry after partial output.
            # Retrying would duplicate already displayed text.
            if received_content:
                raise RuntimeError(
                    f"Gemini streaming interrupted: {str(error)}"
                )

            if not is_retryable_error(error):
                break

    raise RuntimeError(
        "All available Gemini streaming models failed. "
        + " | ".join(errors)
    )
