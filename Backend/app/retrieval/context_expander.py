import json
from pathlib import Path

APP_ROOT = Path(__file__).resolve().parents[1]

CHUNK_FILE = (
    APP_ROOT
    / "data"
    / "structured"
    / "sample_pdf_chunks.json"
)

class ContextExpander:

    def __init__(self):
        self.parents_cache = {}

    def expand(self, retrieved_chunks):

        expanded = []
        seen_parents = set()

        for child in retrieved_chunks:

            parent_id = child["metadata"].get(
                "parent_id"
            )
            
            document_id = child["metadata"].get(
                "document_id"
            )

            if not parent_id or not document_id:
                continue

            # Avoid returning the same parent twice
            if parent_id in seen_parents:
                continue

            # Load parents for this document if not cached
            if document_id not in self.parents_cache:
                chunk_file = APP_ROOT.parent / "data" / "structured" / f"{document_id}_chunks.json"
                try:
                    with open(chunk_file, "r", encoding="utf-8") as f:
                        data = json.load(f)
                    self.parents_cache[document_id] = {
                        parent["parent_id"]: parent
                        for parent in data.get("parents", [])
                    }
                except FileNotFoundError:
                    self.parents_cache[document_id] = {}
                    print(f"Warning: chunks file for {document_id} not found")

            parent = self.parents_cache[document_id].get(
                parent_id
            )

            if not parent:
                print(
                    f"Warning: parent {parent_id} "
                    f"not found in document {document_id}"
                )
                continue

            seen_parents.add(parent_id)

            expanded.append({

                "parent_id": parent_id,

                "parent_text": parent["text"],

                "parent_token_count": parent[
                    "token_count"
                ],

                "metadata": parent[
                    "metadata"
                ],

                # Keep the child that caused
                # this parent to be retrieved.
                "matched_child": {

                    "chunk_id": child[
                        "chunk_id"
                    ],

                    "text": child[
                        "text"
                    ],

                    "rrf_score": child.get(
                        "rrf_score"
                    ),

                    "dense_rank": child.get(
                        "dense_rank"
                    ),

                    "bm25_rank": child.get(
                        "bm25_rank"
                    )
                }
            })

        return expanded


if __name__ == "__main__":

    print(
        "ContextExpander ready."
    )