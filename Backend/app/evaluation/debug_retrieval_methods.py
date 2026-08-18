from app.retrieval.retriever import Retriever
from app.retrieval.bm25_retriever import BM25Retriever


QUERY = "What was PDF Solutions' net loss in 2022?"


def print_result(rank, result):

    metadata = result.get("metadata", {})

    print(f"\nRank {rank}")
    print("-" * 60)

    print("Chunk ID:", result.get("chunk_id"))

    print(
        "Parent ID:",
        metadata.get("parent_id")
    )

    print(
        "Section:",
        metadata.get("section")
    )

    print(
        "Page:",
        metadata.get("page")
    )

    # Dense retriever may use a similarity score
    # BM25 retriever may use a BM25 score
    if "score" in result:
        print(
            "Score:",
            result["score"]
        )

    if "bm25_score" in result:
        print(
            "BM25 Score:",
            result["bm25_score"]
        )

    print(
        "Text:",
        result.get("text", "")[:500]
    )


def main():

    print("=" * 70)
    print("RETRIEVAL METHOD DIAGNOSTIC")
    print("=" * 70)

    print("\nQuery:")
    print(QUERY)

    # =====================================================
    # 1. DENSE RETRIEVAL
    # =====================================================

    print("\n" + "=" * 70)
    print("DENSE RETRIEVAL")
    print("=" * 70)

    dense_retriever = Retriever(
        top_k=20
    )

    dense_results = dense_retriever.search(
        QUERY
    )

    print(
        f"\nDense results: {len(dense_results)}"
    )

    dense_found = False

    for rank, result in enumerate(
        dense_results,
        start=1
    ):

        print_result(
            rank,
            result
        )

        parent_id = (
            result
            .get("metadata", {})
            .get("parent_id")
        )

        if parent_id == "P0136":

            dense_found = True

            print(
                "\n>>> P0136 FOUND IN DENSE RETRIEVAL <<<"
            )

    print(
        "\nP0136 found by Dense:",
        dense_found
    )

    # =====================================================
    # 2. BM25 RETRIEVAL
    # =====================================================

    print("\n" + "=" * 70)
    print("BM25 RETRIEVAL")
    print("=" * 70)

    bm25_retriever = BM25Retriever()

    bm25_results = bm25_retriever.search(
        QUERY,
        top_k=20
    )

    print(
        f"\nBM25 results: {len(bm25_results)}"
    )

    bm25_found = False

    for rank, result in enumerate(
        bm25_results,
        start=1
    ):

        print_result(
            rank,
            result
        )

        parent_id = (
            result
            .get("metadata", {})
            .get("parent_id")
        )

        if parent_id == "P0136":

            bm25_found = True

            print(
                "\n>>> P0136 FOUND IN BM25 RETRIEVAL <<<"
            )

    print(
        "\nP0136 found by BM25:",
        bm25_found
    )

    # =====================================================
    # 3. FINAL DIAGNOSIS
    # =====================================================

    print("\n" + "=" * 70)
    print("DIAGNOSIS")
    print("=" * 70)

    if dense_found and bm25_found:

        print(
            "\nP0136 is found by BOTH Dense and BM25."
        )

        print(
            "The problem is likely the RRF/final-top-K stage."
        )

    elif dense_found:

        print(
            "\nP0136 is found by Dense retrieval"
        )

        print(
            "but NOT by BM25."
        )

        print(
            "The BM25 side needs investigation."
        )

    elif bm25_found:

        print(
            "\nP0136 is found by BM25"
        )

        print(
            "but NOT by Dense retrieval."
        )

        print(
            "The dense retrieval side needs investigation."
        )

    else:

        print(
            "\nP0136 is NOT found by either Dense or BM25."
        )

        print(
            "The chunk representation/table-aware retrieval"
        )

        print(
            "needs investigation."
        )


if __name__ == "__main__":
    main()