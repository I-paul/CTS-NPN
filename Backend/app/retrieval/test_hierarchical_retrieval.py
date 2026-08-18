from app.retrieval.hybrid_retriever import HybridRetriever
from app.retrieval.context_expander import ContextExpander


def main():

    # -----------------------------
    # Hybrid retrieval
    # -----------------------------

    retriever = HybridRetriever(
        dense_top_k=10,
        bm25_top_k=10,
        final_top_k=5
    )

    query = input(
        "\nEnter your question: "
    )

    child_results = retriever.search(
        query
    )

    print(
        "\nHybrid results:"
    )

    for result in child_results:

        print(
            result["chunk_id"],
            "->",
            result["metadata"].get(
                "parent_id"
            )
        )

    # -----------------------------
    # Parent expansion
    # -----------------------------

    expander = ContextExpander()

    parent_results = expander.expand(
        child_results
    )

    print(
        "\n" + "=" * 70
    )

    print(
        "HIERARCHICAL RESULTS"
    )

    print(
        "=" * 70
    )

    for i, result in enumerate(
        parent_results,
        start=1
    ):

        print(
            f"\n--- Parent {i} ---"
        )

        print(
            "Parent ID:",
            result["parent_id"]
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
            "Parent tokens:",
            result["parent_token_count"]
        )

        print(
            "\nMatched child:",
            result["matched_child"]["chunk_id"]
        )

        print(
            "\nParent context:"
        )

        print(
            result["parent_text"]
        )


if __name__ == "__main__":
    main()