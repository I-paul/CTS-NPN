import json
from pathlib import Path

import chromadb


EMBEDDING_FILE = Path(
    "data/embeddings/sample_pdf_embeddings.json"
)

CHROMA_PATH = "data/chroma"

COLLECTION_NAME = "cts_documents"


class ChromaStore:

    def __init__(self):

        print("Initializing ChromaDB...")

        self.client = chromadb.PersistentClient(
            path=CHROMA_PATH
        )

        self.collection = self.client.get_or_create_collection(
            name=COLLECTION_NAME,
            metadata={
                "description": "CTS RAG document chunks"
            }
        )

        print(
            f"Collection: {COLLECTION_NAME}"
        )

    def load_embeddings(self):

        with open(
            EMBEDDING_FILE,
            "r",
            encoding="utf-8"
        ) as f:

            return json.load(f)

    def store(self, records=None, document_id=None):

        if records is None:
            records = self.load_embeddings()

        print(
            f"Records loaded: {len(records)}"
        )

        ids = []
        documents = []
        embeddings = []
        metadatas = []

        for record in records:

            ids.append(
                record["chunk_id"]
            )

            documents.append(
                record["text"]
            )

            embeddings.append(
                record["embedding"]
            )

            metadata = record.get(
                "metadata",
                {}
            ).copy()

            # Chroma metadata values should be
            # simple scalar values.
            metadata["parent_id"] = record.get(
                "parent_id",
                ""
            )
            
            # Ensure document_id is present in metadata
            if document_id:
                metadata["document_id"] = document_id

            metadatas.append(
                metadata
            )

        print("Storing records in ChromaDB...")

        self.collection.upsert(
            ids=ids,
            documents=documents,
            embeddings=embeddings,
            metadatas=metadatas
        )

        print(
            f"Stored {len(ids)} chunks successfully."
        )

        print(
            f"Total records in collection: "
            f"{self.collection.count()}"
        )


if __name__ == "__main__":

    store = ChromaStore()

    store.store()