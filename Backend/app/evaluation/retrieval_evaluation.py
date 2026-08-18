import json

from app.retrieval.hybrid_retriever import HybridRetriever
from app.retrieval.reranker import Reranker


EVAL_FILE = "data/evaluation/eval_questions.json"


def recall_at_k(retrieved_ids, relevant_ids, k):
    """
    Recall@K for a question with known relevant parents.

    Returns:
        1.0 -> at least one relevant parent was retrieved
        0.0 -> no relevant parent was retrieved
        None -> no relevant ground-truth parents
    """

    if not relevant_ids:
        return None

    retrieved_top_k = retrieved_ids[:k]

    return float(
        any(
            parent_id in relevant_ids
            for parent_id in retrieved_top_k
        )
    )


def reciprocal_rank(retrieved_ids, relevant_ids):
    """
    Mean Reciprocal Rank for one query.

    Returns:
        1/rank of first relevant result
        0.0 if no relevant result is found
        None if there is no relevant ground truth
    """

    if not relevant_ids:
        return None

    for rank, parent_id in enumerate(
        retrieved_ids,
        start=1
    ):
        if parent_id in relevant_ids:
            return 1.0 / rank

    return 0.0


def main():

    # =====================================================
    # LOAD EVALUATION DATASET
    # =====================================================

    with open(
        EVAL_FILE,
        "r",
        encoding="utf-8"
    ) as f:

        questions = json.load(f)

    # =====================================================
    # INITIALIZE RETRIEVAL SYSTEM
    # =====================================================

    print("Initializing retrieval system...\n")

    hybrid = HybridRetriever(
        dense_top_k=10,
        bm25_top_k=10,
        final_top_k=10
    )

    reranker = Reranker(
        top_k=5
    )

    # =====================================================
    # STORAGE FOR METRICS
    # =====================================================

    recall_values = []
    mrr_values = []

    # =====================================================
    # START EVALUATION
    # =====================================================

    print("=" * 70)
    print("RETRIEVAL EVALUATION")
    print("=" * 70)

    for item in questions:

        question_id = item["id"]

        question = item["question"]

        relevant_ids = set(
            item["relevant_parent_ids"]
        )

        print("\n" + "-" * 70)

        print(
            f"{question_id}: {question}"
        )

        # =================================================
        # STEP 1: HYBRID RETRIEVAL
        # =================================================

        candidates = hybrid.search(
            question
        )

        # =================================================
        # STEP 2: RERANKING
        # =================================================

        reranked = reranker.rerank(
            question,
            candidates
        )

        # =================================================
        # STEP 3: CHILD → PARENT MAPPING
        # =================================================

        retrieved_parent_ids = []

        for result in reranked:

            # Parent ID is stored inside metadata
            metadata = result.get(
                "metadata",
                {}
            )

            parent_id = metadata.get(
                "parent_id"
            )

            if (
                parent_id
                and
                parent_id not in retrieved_parent_ids
            ):

                retrieved_parent_ids.append(
                    parent_id
                )

        # =================================================
        # DISPLAY RETRIEVAL RESULTS
        # =================================================

        print(
            "\nRetrieved parents:"
        )

        print(
            retrieved_parent_ids
        )

        print(
            "Relevant parents:"
        )

        print(
            list(relevant_ids)
        )

        # =================================================
        # STEP 4: RECALL@5
        # =================================================

        recall = recall_at_k(
            retrieved_parent_ids,
            relevant_ids,
            5
        )

        # =================================================
        # STEP 5: MRR
        # =================================================

        mrr = reciprocal_rank(
            retrieved_parent_ids,
            relevant_ids
        )

        print(
            "\nRecall@5:",
            recall
        )

        print(
            "MRR:",
            mrr
        )

        # =================================================
        # STORE METRICS
        # =================================================

        if recall is not None:

            recall_values.append(
                recall
            )

        if mrr is not None:

            mrr_values.append(
                mrr
            )

    # =====================================================
    # OVERALL RESULTS
    # =====================================================

    print(
        "\n" + "=" * 70
    )

    print(
        "OVERALL RESULTS"
    )

    print(
        "=" * 70
    )

    # -----------------------------------------------------
    # Average Recall@5
    # -----------------------------------------------------

    if recall_values:

        average_recall = (
            sum(recall_values)
            /
            len(recall_values)
        )

        print(
            f"Average Recall@5: "
            f"{average_recall:.4f}"
        )

    else:

        print(
            "Average Recall@5: N/A"
        )

    # -----------------------------------------------------
    # Average MRR
    # -----------------------------------------------------

    if mrr_values:

        average_mrr = (
            sum(mrr_values)
            /
            len(mrr_values)
        )

        print(
            f"Average MRR: "
            f"{average_mrr:.4f}"
        )

    else:

        print(
            "Average MRR: N/A"
        )

    # =====================================================
    # ADDITIONAL SUMMARY
    # =====================================================

    print(
        "\nEvaluated questions:",
        len(questions)
    )

    print(
        "Questions with relevant documents:",
        len(recall_values)
    )

    print(
        "Questions without relevant documents:",
        len(questions) - len(recall_values)
    )


if __name__ == "__main__":

    main()