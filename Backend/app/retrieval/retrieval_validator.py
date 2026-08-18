class RetrievalValidator:

    def __init__(
        self,
        min_top_score=0.30,
        min_supporting_chunks=1
    ):
        self.min_top_score = min_top_score
        self.min_supporting_chunks = min_supporting_chunks

    def validate(self, results):

        if not results:
            return {
                "sufficient": False,
                "reason": "No retrieval results found."
            }

        # Results should already be sorted
        # by reranker score.
        top_score = results[0].get(
            "reranker_score",
            0.0
        )

        # Count chunks that have a reasonably
        # strong reranker score.
        supporting_chunks = sum(
            1
            for result in results
            if result.get(
                "reranker_score",
                0.0
            ) >= self.min_top_score
        )

        # -----------------------------------------
        # Evidence decision
        # -----------------------------------------

        if (
            top_score >= self.min_top_score
            and
            supporting_chunks >= self.min_supporting_chunks
        ):

            return {
                "sufficient": True,
                "reason": "Sufficient evidence found.",
                "top_score": top_score,
                "supporting_chunks": supporting_chunks
            }

        return {
            "sufficient": False,
            "reason": "Insufficient evidence in the retrieved document.",
            "top_score": top_score,
            "supporting_chunks": supporting_chunks
        }


if __name__ == "__main__":

    validator = RetrievalValidator()

    # Simple test
    test_results = [
        {
            "chunk_id": "C0003",
            "reranker_score": 0.99
        },
        {
            "chunk_id": "C0010",
            "reranker_score": 0.20
        }
    ]

    result = validator.validate(
        test_results
    )

    print(result)