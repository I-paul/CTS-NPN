from app.retrieval.bm25_retriever import BM25Retriever
from app.retrieval.retriever import Retriever


class HybridRetriever:

    def __init__(
        self,
        dense_top_k=10,
        bm25_top_k=10,
        final_top_k=5,
        rrf_k=60
    ):

        self.dense_retriever = Retriever(
            top_k=dense_top_k
        )

        self.bm25_retriever = BM25Retriever()

        self.final_top_k = final_top_k

        # RRF constant
        self.rrf_k = rrf_k

    def search(self, query, document_ids=None):

        # -----------------------------------------
        # 1. Dense retrieval
        # -----------------------------------------

        dense_results = (
            self.dense_retriever.search(
                query,
                document_ids=document_ids
            )
        )

        # -----------------------------------------
        # 2. BM25 retrieval
        # -----------------------------------------

        bm25_results = (
            self.bm25_retriever.search(
                query,
                top_k=10,
                document_ids=document_ids
            )
        )

        # -----------------------------------------
        # 3. RRF fusion
        # -----------------------------------------

        fused = {}

        # Dense ranking
        for rank, result in enumerate(
            dense_results,
            start=1
        ):

            chunk_id = result["chunk_id"]

            if chunk_id not in fused:

                fused[chunk_id] = {
                    "chunk_id": chunk_id,
                    "text": result["text"],
                    "metadata": result["metadata"],
                    "dense_rank": None,
                    "bm25_rank": None,
                    "rrf_score": 0.0
                }

            fused[chunk_id][
                "dense_rank"
            ] = rank

            fused[chunk_id][
                "rrf_score"
            ] += 1 / (
                self.rrf_k + rank
            )

        # BM25 ranking
        for rank, result in enumerate(
            bm25_results,
            start=1
        ):

            chunk_id = result["chunk_id"]

            if chunk_id not in fused:

                fused[chunk_id] = {
                    "chunk_id": chunk_id,
                    "text": result["text"],
                    "metadata": result["metadata"],
                    "dense_rank": None,
                    "bm25_rank": None,
                    "rrf_score": 0.0
                }

            fused[chunk_id][
                "bm25_rank"
            ] = rank

            fused[chunk_id][
                "rrf_score"
            ] += 1 / (
                self.rrf_k + rank
            )

        # -----------------------------------------
        # 4. Sort by RRF score
        # -----------------------------------------

        results = sorted(
            fused.values(),
            key=lambda x: x["rrf_score"],
            reverse=True
        )

        return results[
            :self.final_top_k
        ]


if __name__ == "__main__":

    retriever = HybridRetriever(
        dense_top_k=10,
        bm25_top_k=10,
        final_top_k=5
    )

    query = input(
        "\nEnter your question: "
    )

    results = retriever.search(
        query
    )

    print(
        "\n" + "=" * 70
    )

    print("HYBRID SEARCH RESULTS")

    print("=" * 70)

    for rank, result in enumerate(
        results,
        start=1
    ):

        print(
            f"\n--- Hybrid Rank {rank} ---"
        )

        print(
            "Chunk ID:",
            result["chunk_id"]
        )

        print(
            "RRF Score:",
            round(
                result["rrf_score"],
                6
            )
        )

        print(
            "Dense Rank:",
            result["dense_rank"]
        )

        print(
            "BM25 Rank:",
            result["bm25_rank"]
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
            result["text"][:500]
        )