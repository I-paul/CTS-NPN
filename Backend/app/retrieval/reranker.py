from sentence_transformers import CrossEncoder


MODEL_NAME = "BAAI/bge-reranker-base"


class Reranker:

    def __init__(self, top_k=5):

        self.top_k = top_k

        print(
            f"Loading reranker: {MODEL_NAME}"
        )

        self.model = CrossEncoder(
            MODEL_NAME
        )

    def rerank(
        self,
        query,
        candidates
    ):

        if not candidates:
            return []

        # -----------------------------------------
        # Create query-document pairs
        # -----------------------------------------

        pairs = []

        for candidate in candidates:

            pairs.append(
                [
                    query,
                    candidate["text"]
                ]
            )

        # -----------------------------------------
        # Score candidates
        # -----------------------------------------

        scores = self.model.predict(
            pairs
        )

        # -----------------------------------------
        # Attach scores
        # -----------------------------------------

        reranked = []

        for candidate, score in zip(
            candidates,
            scores
        ):

            result = candidate.copy()

            result["reranker_score"] = float(
                score
            )

            reranked.append(
                result
            )

        # -----------------------------------------
        # Sort by reranker score
        # -----------------------------------------

        reranked.sort(
            key=lambda x: x[
                "reranker_score"
            ],
            reverse=True
        )

        return reranked[
            :self.top_k
        ]


if __name__ == "__main__":

    reranker = Reranker(
        top_k=5
    )

    print(
        "Reranker initialized successfully."
    )