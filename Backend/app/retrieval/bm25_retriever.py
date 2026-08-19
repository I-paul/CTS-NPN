import json
import re
from pathlib import Path

from rank_bm25 import BM25Okapi


from app.config import settings

CHUNK_FILE = settings.CHUNK_FILE


class BM25Retriever:

    def __init__(self):

        self.chunks = []
        structured_dir = Path(CHUNK_FILE).parent
        if structured_dir.exists() and structured_dir.is_dir():
            for json_file in structured_dir.glob("*.json"):
                try:
                    with open(json_file, "r", encoding="utf-8") as f:
                        data = json.load(f)
                    self.chunks.extend(data.get("children", []))
                except Exception as e:
                    print(f"Error loading BM25 chunk file {json_file}: {e}")

        # Keep the original chunk records.
        self.chunk_map = {
            chunk["chunk_id"]: chunk
            for chunk in self.chunks
        }

        # Tokenize chunk text for BM25.
        self.tokenized_corpus = [
            self.tokenize(chunk["text"])
            for chunk in self.chunks
        ]

        if self.tokenized_corpus:
            self.bm25 = BM25Okapi(
                self.tokenized_corpus
            )
        else:
            self.bm25 = None

        print(
            f"BM25 index created for "
            f"{len(self.chunks)} chunks"
        )

    @staticmethod
    def tokenize(text):

        return re.findall(
            r"\b\w+\b",
            text.lower()
        )

    def search(
        self,
        query,
        top_k=10,
        document_ids=None
    ):
        if not self.bm25:
            return []

        query_tokens = self.tokenize(
            query
        )

        scores = self.bm25.get_scores(
            query_tokens
        )

        ranked_indices = sorted(
            range(len(scores)),
            key=lambda i: scores[i],
            reverse=True
        )

        results = []

        for rank, index in enumerate(
            ranked_indices,
            start=1
        ):

            chunk = self.chunks[index]

            if document_ids and chunk.get("metadata", {}).get("document_id") not in document_ids:
                continue

            results.append({

                "chunk_id": chunk["chunk_id"],

                "text": chunk["text"],

                "metadata": chunk["metadata"],

                "bm25_score": float(
                    scores[index]
                ),

                "bm25_rank": rank
            })

            if len(results) == top_k:
                break

        return results


if __name__ == "__main__":

    retriever = BM25Retriever()

    query = input(
        "Enter your question: "
    )

    results = retriever.search(
        query,
        top_k=5
    )

    print(
        "\n" + "=" * 70
    )

    print("BM25 RESULTS")

    print("=" * 70)

    for result in results:

        print(
            f"\nRank: "
            f"{result['bm25_rank']}"
        )

        print(
            f"Chunk: "
            f"{result['chunk_id']}"
        )

        print(
            f"Score: "
            f"{result['bm25_score']:.4f}"
        )

        print(
            f"Section: "
            f"{result['metadata'].get('section')}"
        )

        print(
            f"Page: "
            f"{result['metadata'].get('page')}"
        )

        print(
            f"Text: "
            f"{result['text'][:500]}"
        )