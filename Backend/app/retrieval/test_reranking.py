from app.retrieval.hybrid_retriever import HybridRetriever
from app.retrieval.reranker import Reranker


def main():

    # -----------------------------------------
    # Hybrid retrieval
    # -----------------------------------------

    hybrid = HybridRetriever(
        dense_top_k=10,
        bm25_top_k=10,
        final_top_k=10
    )

    query = input(
        "\nEnter your question: "
    )

    candidates = hybrid.search(
        query
    )

    print(
        "\nHybrid candidates:"
    )

    for result in candidates:

        print(
            result["chunk_id"],
            "| RRF:",
            round(
                result["rrf_score"],
                5
            )
        )

    # -----------------------------------------
    # Reranking
    # -----------------------------------------

    reranker = Reranker(
        top_k=5
    )

    results = reranker.rerank(
        query,
        candidates
    )

    print(
        "\n" + "=" * 70
    )

    print(
        "RERANKED RESULTS"
    )

    print(
        "=" * 70
    )

    for rank, result in enumerate(
        results,
        start=1
    ):

        print(
            f"\n--- Rank {rank} ---"
        )

        print(
            "Chunk ID:",
            result["chunk_id"]
        )

        print(
            "RRF score:",
            result["rrf_score"]
        )

        print(
            "Reranker score:",
            result["reranker_score"]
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
            "Text:",
            result["text"]
        )


if __name__ == "__main__":

    main()