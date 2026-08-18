from app.retrieval.hybrid_retriever import HybridRetriever
from app.retrieval.reranker import Reranker
from app.retrieval.retrieval_validator import RetrievalValidator


def main():

    hybrid = HybridRetriever(
        dense_top_k=10,
        bm25_top_k=10,
        final_top_k=10
    )

    reranker = Reranker(
        top_k=5
    )

    validator = RetrievalValidator(
        min_top_score=0.30,
        min_supporting_chunks=1
    )

    query = input(
        "\nEnter your question: "
    )

    # 1. Hybrid retrieval
    candidates = hybrid.search(query)

    # 2. Reranking
    reranked = reranker.rerank(
        query,
        candidates
    )

    # 3. Validation
    validation = validator.validate(
        reranked
    )

    print("\n" + "=" * 70)
    print("RETRIEVAL VALIDATION")
    print("=" * 70)

    print(
        "\nTop reranker score:",
        validation.get("top_score")
    )

    print(
        "Supporting chunks:",
        validation.get(
            "supporting_chunks"
        )
    )

    print(
        "Reason:",
        validation["reason"]
    )

    if validation["sufficient"]:

        print(
            "\nRESULT: ✅ SUFFICIENT EVIDENCE"
        )

        print(
            "The query can proceed to the LLM."
        )

        print(
            "\nTop results:"
        )

        for rank, result in enumerate(
            reranked,
            start=1
        ):

            print(
                f"\nRank {rank}: "
                f"{result['chunk_id']}"
            )

            print(
                "Reranker score:",
                result["reranker_score"]
            )

            print(
                "Text:",
                result["text"][:300]
            )

    else:

        print(
            "\nRESULT: ❌ INSUFFICIENT EVIDENCE"
        )

        print(
            "Fallback response:"
        )

        print(
            "I couldn't find sufficient evidence "
            "in the uploaded document to answer "
            "this question."
        )


if __name__ == "__main__":
    main()