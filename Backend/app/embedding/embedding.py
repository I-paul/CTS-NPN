import json
from pathlib import Path
from sentence_transformers import SentenceTransformer


INPUT_FILE = Path("data/structured/sample_pdf_chunks.json")
OUTPUT_FILE = Path("data/embeddings/sample_pdf_embeddings.json")

MODEL_NAME = "BAAI/bge-small-en-v1.5"


class EmbeddingGenerator:

    def __init__(self):
        print(f"Loading embedding model: {MODEL_NAME}")
        self.model = SentenceTransformer(MODEL_NAME)

    def generate(self, chunks_data=None, output_path=None):

        # Load chunks
        if chunks_data is None:
            with open(INPUT_FILE, "r", encoding="utf-8") as f:
                data = json.load(f)
        else:
            data = chunks_data

        children = data["children"]

        print(f"Generating embeddings for {len(children)} child chunks...")

        texts = [
            child["text"]
            for child in children
        ]

        # Generate vectors
        embeddings = self.model.encode(
            texts,
            normalize_embeddings=True,
            show_progress_bar=True
        )

        output = []

        for child, vector in zip(children, embeddings):

            record = {
                "chunk_id": child["chunk_id"],
                "text": child["text"],
                "embedding": vector.tolist(),
                "metadata": child["metadata"],
                "parent_id": child.get("parent_id")
            }

            output.append(record)

        if output_path is None:
            output_path = OUTPUT_FILE

        output_path = Path(output_path)
        # Create output directory
        output_path.parent.mkdir(
            parents=True,
            exist_ok=True
        )

        # Save embeddings
        with open(output_path, "w", encoding="utf-8") as f:
            json.dump(output, f, indent=2)

        print(f"Embeddings saved to: {output_path}")
        print(f"Total embeddings: {len(output)}")
        print(f"Vector dimension: {len(output[0]['embedding'])}")

        return output


if __name__ == "__main__":
    generator = EmbeddingGenerator()
    generator.generate()