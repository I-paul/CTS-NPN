import chromadb


CHROMA_PATH = "data/chroma"
COLLECTION_NAME = "cts_documents"


client = chromadb.PersistentClient(
    path=CHROMA_PATH
)

collection = client.get_collection(
    name=COLLECTION_NAME
)

print("Collection:", collection.name)
print("Total records:", collection.count())

# Get first 3 records
results = collection.get(
    limit=3,
    include=["documents", "metadatas", "embeddings"]
)

for i, record_id in enumerate(results["ids"]):

    print("\n" + "=" * 60)

    print("ID:", record_id)

    print(
        "Text:",
        results["documents"][i][:500]
    )

    print(
        "Metadata:",
        results["metadatas"][i]
    )

    embedding = results["embeddings"][i]

    print(
        "Vector dimension:",
        len(embedding)
    )