
from pathlib import Path
from dotenv import load_dotenv
from google import genai
import os

# Load API key
load_dotenv(Path(__file__).parent / ".env")

api_key = os.getenv("GEMINI_API_KEY")

if not api_key:
    raise ValueError("GEMINI_API_KEY not found in .env")

client = genai.Client(api_key=api_key)

# Models to test
models_to_test = [
    "gemini-2.5-flash",
    "gemini-2.5-flash-lite",
    "gemini-2.5-pro",
    "gemini-3.1-flash-lite",
    "gemini-3.5-flash",
    "gemini-3.5-flash-lite",
    "gemini-3.6-flash",
]

print("\nTesting Gemini models...\n")

for model_name in models_to_test:
    print(f"Testing: {model_name}")

    try:
        response = client.models.generate_content(
            model=model_name,
            contents="Reply with only: API working"
        )

        if response.text:
            print("SUCCESS:", response.text.strip())
        else:
            print("NO TEXT RESPONSE")

    except Exception as error:
        print("FAILED:", str(error)[:300])

    print("-" * 60)
