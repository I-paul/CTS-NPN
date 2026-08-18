from app.retrieval.hybrid_retriever import HybridRetriever
from app.retrieval.reranker import Reranker


def main():

    query = "What was PDF Solutions' net loss in 2022?"

    hybrid = HybridRetriever(
        dense_top_k=20,
        bm25_top_k=20,
        final_top_k=20
    )

    reranker = Reranker(
        top_k=20
    )

    print("=" * 70)
    print("Q004 RETRIEVAL DIAGNOSTIC")
    print("=" * 70)

    # -----------------------------------------
    # Hybrid retrieval
    # -----------------------------------------

    candidates = hybrid.search(query)

    print(
        f"\nHybrid candidates: {len(candidates)}"
    )

    found = False

    for rank, result in enumerate(
        candidates,
        start=1
    ):

        metadata = result.get(
            "metadata",
            {}
        )

        parent_id = metadata.get(
            "parent_id"
        )

        print(
            f"{rank}. "
            f"{result.get('chunk_id')} "
            f"→ {parent_id} "
            f"| RRF: "
            f"{result.get('rrf_score')}"
        )

        if parent_id == "P0136":
            found = True

    print(
        "\nP0136 in hybrid candidates:",
        found
    )

    # -----------------------------------------
    # Reranking
    # -----------------------------------------

    reranked = reranker.rerank(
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

    found_after_reranking = False

    for rank, result in enumerate(
        reranked,
        start=1
    ):

        metadata = result.get(
            "metadata",
            {}
        )

        parent_id = metadata.get(
            "parent_id"
        )

        print(
            f"\nRank {rank}"
        )

        print(
            "Chunk:",
            result.get("chunk_id")
        )

        print(
            "Parent:",
            parent_id
        )

        print(
            "RRF:",
            result.get("rrf_score")
        )

        print(
            "Reranker:",
            result.get("reranker_score")
        )

        print(
            "Section:",
            metadata.get("section")
        )

        print(
            "Page:",
            metadata.get("page")
        )

        if parent_id == "P0136":
            found_after_reranking = True

    print(
        "\nP0136 after reranking:",
        found_after_reranking
    )


if __name__ == "__main__":
    main()