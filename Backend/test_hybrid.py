import sys
import os
sys.path.append(os.path.abspath("."))
from app.retrieval.hybrid_retriever import HybridRetriever

def test_hybrid():
    hybrid = HybridRetriever(dense_top_k=5, bm25_top_k=5, final_top_k=5)
    query = "What is reclassification?"
    results = hybrid.search(query)
    
    print("\n--- HYBRID SEARCH RESULTS ---")
    for rank, result in enumerate(results, start=1):
        print(f"Rank: {rank}")
        print(f"Chunk ID: {result['chunk_id']}")
        print(f"Dense Rank: {result.get('dense_rank')}")
        print(f"BM25 Rank: {result.get('bm25_rank')}")
        print(f"RRF Score: {result.get('rrf_score')}")
        print("-" * 30)

test_hybrid()
