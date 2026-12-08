import requests

from app.config import settings

OLLAMA_URL = f"{settings.OLLAMA_URL.rstrip('/')}/api/generate"
MODEL_NAME = settings.OLLAMA_MODEL

#LLM Generation Class
class LLMGenerator:

    def __init__(self):
        self.model = MODEL_NAME

    def build_prompt(self, query, contexts):
        context_parts = []
        for i, context in enumerate(contexts, start=1):
            parent_id = context.get("parent_id", "unknown")
            metadata = context.get("metadata", {})
            page = metadata.get("page")
            section = metadata.get("section")
            text = context.get("parent_text", "")
            context_parts.append(
                f"""
SOURCE {i}
Parent ID: {parent_id}
Section: {section}
Page: {page}

{text}
"""
            )
        context_text = "\n".join(context_parts)
        prompt = f"""
You are a document question-answering assistant.

Answer the user's question using ONLY
the information provided in the document
context below.

Do NOT use your pretrained knowledge
or outside information.

If the provided context does not contain
enough information to answer the question,
say:

"I couldn't find sufficient evidence in
the uploaded document to answer this
question."

Do not invent facts.

When possible, mention the relevant page
number.

DOCUMENT CONTEXT:
{context_text}

USER QUESTION:
{query}

ANSWER:
"""
        return prompt

    def generate_from_prompt(self, prompt):
        response = requests.post(
            OLLAMA_URL,
            json={
                "model": self.model,
                "prompt": prompt,
                "stream": False,
                "options": {
                    "num_ctx": 2048,
                    "num_predict": 512,
                    "temperature": 0.0
                }
            },
            timeout=300
        )
        response.raise_for_status()
        data = response.json()
        return data["response"].strip()

    def generate(self, query, contexts):
        prompt = self.build_prompt(query, contexts)
        return self.generate_from_prompt(prompt)


if __name__ == "__main__":

    generator = LLMGenerator()

    answer = generator.generate(
        "What were PDF Solutions' financial accomplishments in 2022?",
        [
            {
                "parent_id": "P0003",
                "parent_text": """
Our financial accomplishments from 2022 include:

- Record total full-year 2022 revenues of $148.5 million, up 34% year over year
- Non-GAAP gross margins of 71%, up from the previous year
- Bookings for full year 2022 up more than 30% compared to full year 2021 bookings
- Backlog of approximately $280 million as of December 31, 2022, up more than 50% compared to backlog as of December 31, 2021
                """,
                "metadata": {
                    "section": "DEAR FELLOW STOCKHOLDERS",
                    "page": 2
                }
            }
        ]
    )

    print("\nANSWER:")
    print(answer)