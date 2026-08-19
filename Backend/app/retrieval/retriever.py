from pathlib import Path

import chromadb
from sentence_transformers import SentenceTransformer


from app.config import settings

CHROMA_PATH = settings.CHROMA_PATH

COLLECTION_NAME = "cts_documents"

MODEL_NAME = "BAAI/bge-small-en-v1.5"


class Retriever:

    def __init__(self, top_k=5):

        self.top_k = top_k

        # Load the same embedding model used for
        # document chunks.
        self.model = SentenceTransformer(
            MODEL_NAME
        )

        # Connect to persistent ChromaDB.
        self.client = chromadb.PersistentClient(
            path=CHROMA_PATH
        )

        self.collection = self.client.get_or_create_collection(
            name=COLLECTION_NAME
        )

        print(
            f"Connected to collection: "
            f"{COLLECTION_NAME}"
        )

        print(
            f"Available chunks: "
            f"{self.collection.count()}"
        )

    def search(self, query, document_ids=None):

        print(
            f"\nQuery: {query}"
        )

        # For BAAI/bge-* models, queries need a specific instruction prefix
        # to properly map queries to document passage space.
        instruction = "Represent this sentence for searching relevant passages: "
        query_with_instruction = f"{instruction}{query}"

        # Convert user query into the same
        # vector space as document chunks.
        query_embedding = self.model.encode(
            query_with_instruction,
            normalize_embeddings=True
        ).tolist()

        query_kwargs = {
            "query_embeddings": [query_embedding],
            "n_results": self.top_k
        }
        
        if document_ids:
            if len(document_ids) == 1:
                query_kwargs["where"] = {"document_id": document_ids[0]}
            else:
                query_kwargs["where"] = {"document_id": {"$in": document_ids}}

        # Search ChromaDB.
        results = self.collection.query(**query_kwargs)

        retrieved = []

        ids = results["ids"][0]
        documents = results["documents"][0]
        metadatas = results["metadatas"][0]
        distances = results["distances"][0]

        for i in range(len(ids)):

            retrieved.append({

                "chunk_id": ids[i],

                "text": documents[i],

                "metadata": metadatas[i],

                "distance": distances[i]
            })

        return retrieved


if __name__ == "__main__":

    retriever = Retriever(
        top_k=5
    )

    query = input(
        "\nEnter your question: "
    )

    results = retriever.search(
        query
    )

    print(
        "\n" + "=" * 70
    )

    print(
        "RETRIEVED CHUNKS"
    )

    print(
        "=" * 70
    )

    for i, result in enumerate(
        results,
        start=1
    ):

        print(
            f"\n--- Result {i} ---"
        )

        print(
            "Chunk ID:",
            result["chunk_id"]
        )

        print(
            "Parent ID:",
            result["metadata"].get(
                "parent_id"
            )
        )

        print(
            "Section:",
            result["metadata"].get(
                "section"
            )
        )

        print(
            "Page:",
            result["metadata"].get(
                "page"
            )
        )

        print(
            "Distance:",
            result["distance"]
        )

        print(
            "Text:",
            result["text"]
        )