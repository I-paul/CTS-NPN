from app.retrieval.hybrid_retriever import HybridRetriever
from app.retrieval.reranker import Reranker
from app.retrieval.retrieval_validator import RetrievalValidator
from app.retrieval.context_expander import ContextExpander
from app.generation.llm_generator import LLMGenerator




class RAGPipeline:


    def __init__(self):


        print("\nInitializing RAG pipeline...")


        # 1. Hybrid retrieval
        self.hybrid_retriever = HybridRetriever(
            dense_top_k=10,
            bm25_top_k=10,
            final_top_k=10
        )


        # 2. Cross-encoder reranker
        self.reranker = Reranker(
            top_k=5
        )


        # 3. Retrieval validation
        #
        # Keep the existing threshold for now.
        # We do NOT lower the threshold just to force an answer.
        self.validator = RetrievalValidator(
            min_top_score=0.30,
            min_supporting_chunks=1
        )


        # 4. Parent-child expansion
        self.context_expander = ContextExpander()


        # 5. LLM
        self.llm = LLMGenerator()


        print("RAG pipeline ready.\n")


    # =========================================================
    # QUERY NORMALIZATION
    # =========================================================


    @staticmethod
    def normalize_retrieval_query(query):
        """
        Converts conversational questions into a cleaner
        retrieval query.


        Example:


            "What is Reclassification?"
                ->
            "Reclassification"


        The original user query is NOT changed for the LLM.
        This is only used for retrieval/reranking.
        """


        if not query:
            return query


        q = query.strip()


        prefixes = [
            "what is ",
            "what are ",
            "what does ",
            "what do ",
            "define ",
            "explain ",
            "tell me about ",
            "can you explain ",
            "please explain ",
            "could you explain ",
            "can you tell me about ",
            "could you tell me about ",
        ]


        lower_q = q.lower()


        for prefix in prefixes:


            if lower_q.startswith(prefix):


                q = q[len(prefix):].strip()


                break


        # Remove trailing question marks
        q = q.rstrip(" ?.")


        return q.strip()


    # =========================================================
    # VALIDATION HELPER
    # =========================================================


    def validate_results(self, reranked):


        validation = self.validator.validate(
            reranked
        )


        print(
            f"   Top score: "
            f"{validation.get('top_score')}"
        )


        print(
            f"   Supporting chunks: "
            f"{validation.get('supporting_chunks')}"
        )


        return validation


    # =========================================================
    # ANSWER
    # =========================================================


    def answer(self, query , document_ids=None):


        # Keep the original question exactly as the user asked it.
        original_query = query.strip()


        # Create a retrieval-specific query.
        retrieval_query = self.normalize_retrieval_query(
            original_query
        )


        print(
            f"\nOriginal query: {original_query}"
        )


        print(
            f"Retrieval query: {retrieval_query}"
        )


        # =====================================================
        # STEP 1: HYBRID RETRIEVAL
        # =====================================================


        print("1. Hybrid retrieval...")


        candidates = self.hybrid_retriever.search(
            retrieval_query,
            document_ids=document_ids
        )


        if not candidates:


            # -------------------------------------------------
            # FALLBACK:
            # If normalized query finds nothing, try original
            # user query.
            # -------------------------------------------------


            if retrieval_query != original_query:


                print(
                    "   No candidates with normalized query."
                )


                print(
                    "   Retrying with original query..."
                )


                candidates = self.hybrid_retriever.search(
                    original_query,
                    document_ids=document_ids
                )


            if not candidates:


                return {
                    "answer": (
                        "I couldn't find sufficient "
                        "evidence in the uploaded document "
                        "to answer this question."
                    ),
                    "sources": [],
                    "status": "fallback"
                }


        print(
            f"   Retrieved {len(candidates)} candidates"
        )


        # =====================================================
        # STEP 2: RERANKING
        # =====================================================


        print("2. Reranking...")


        # IMPORTANT:
        #
        # Use the normalized retrieval query for reranking.
        #
        # Example:
        #
        # "What is Reclassification?"
        #
        # becomes:
        #
        # "Reclassification"
        #
        # This matches the query that already produced
        # a strong reranking score in your testing.


        reranked = self.reranker.rerank(
            retrieval_query,
            candidates
        )


        print(
            f"   Reranked {len(reranked)} candidates"
        )
        
        # Write top chunks to a text file for user understanding
        try:
            with open("top_chunks.txt", "w", encoding="utf-8") as f:
                f.write(f"Query: {retrieval_query}\n\n")
                for i, r in enumerate(reranked):
                    f.write(f"--- Chunk {i+1} ---\n")
                    f.write(f"Score: {r.get('reranker_score')}\n")
                    f.write(f"Text: {r.get('text', '')}\n\n")
        except Exception as e:
            print(f"Failed to write to top_chunks.txt: {e}")


        # =====================================================
        # STEP 3: RETRIEVAL VALIDATION
        # =====================================================


        print("3. Validating evidence...")


        validation = self.validate_results(
            reranked
        )


        # -----------------------------------------------------
        # FALLBACK:
        #
        # If normalized retrieval still fails, and the
        # normalized query is different from the original,
        # retry the entire retrieval + reranking process
        # using the original question.
        # -----------------------------------------------------


        if not validation["sufficient"]:


            if retrieval_query != original_query:


                print(
                    "   Normalized query evidence insufficient."
                )


                print(
                    "   Retrying with original query..."
                )


                original_candidates = (
                    self.hybrid_retriever.search(
                        original_query,
                        document_ids=document_ids
                    )
                )


                if original_candidates:


                    print(
                        f"   Retrieved "
                        f"{len(original_candidates)} "
                        f"candidates using original query"
                    )


                    original_reranked = (
                        self.reranker.rerank(
                            original_query,
                            original_candidates
                        )
                    )


                    print(
                        f"   Reranked "
                        f"{len(original_reranked)} "
                        f"candidates"
                    )


                    original_validation = (
                        self.validate_results(
                            original_reranked
                        )
                    )


                    if original_validation["sufficient"]:


                        print(
                            "   Original query evidence sufficient."
                        )


                        # Use the successful result set.
                        reranked = original_reranked
                        validation = original_validation


                    else:


                        print(
                            "   Original query evidence also insufficient."
                        )


            # -------------------------------------------------
            # Final evidence check
            # -------------------------------------------------


            if not validation["sufficient"]:


                print(
                    "   Evidence insufficient."
                )


                return {
                    "answer": (
                        "I couldn't find sufficient "
                        "evidence in the uploaded document "
                        "to answer this question."
                    ),
                    "sources": [],
                    "status": "fallback"
                }


        print(
            "   Evidence sufficient."
        )


        # =====================================================
        # STEP 4: PARENT EXPANSION
        # =====================================================


        print("4. Expanding parent context...")


        parent_contexts = (
            self.context_expander.expand(
                reranked
            )
        )


        print(
            f"   Loaded {len(parent_contexts)} "
            f"unique parent contexts"
        )


        if not parent_contexts:


            return {
                "answer": (
                    "I couldn't find sufficient "
                    "context in the uploaded document "
                    "to answer this question."
                ),
                "sources": [],
                "status": "fallback"
            }


        # =====================================================
        # STEP 5: LLM GENERATION
        # =====================================================


        print(
            "5. Generating answer with Gemma..."
        )


        # IMPORTANT:
        #
        # Send the ORIGINAL question to Gemma.
        #
        # Do not send the normalized retrieval query.
        #
        # Gemma should see:
        #
        # "What is Reclassification?"
        #
        # and not just:
        #
        # "Reclassification"


        answer = self.llm.generate(
            original_query,
            parent_contexts
        )


        # =====================================================
        # STEP 6: SOURCE INFORMATION
        # =====================================================


        sources = []


        seen = set()


        for context in parent_contexts:


            parent_id = context.get(
                "parent_id"
            )


            metadata = context.get(
                "metadata",
                {}
            )


            source = (
                parent_id,
                metadata.get("page"),
                metadata.get("section")
            )


            if source in seen:
                continue


            seen.add(source)


            import os
            doc_path = metadata.get("source", "")
            doc_name = os.path.basename(doc_path) if doc_path else "Unknown Document"
            doc_id = metadata.get("document_id", "unknown")

            sources.append({
                "source_id": parent_id or "unknown",
                "document_id": doc_id,
                "document_name": doc_name,
                "location": {
                    "page": metadata.get("page"),
                    "section": metadata.get("section")
                },
                "excerpt": context.get("parent_text", ""),
                "parent_id": parent_id,
                "page": metadata.get("page"),
                "section": metadata.get("section")
            })


        return {
            "answer": answer,
            "sources": sources,
            "status": "success"
        }




def main():


    pipeline = RAGPipeline()


    print("=" * 70)
    print("CTS DOCUMENT QA SYSTEM")
    print("=" * 70)


    while True:


        query = input(
            "\nAsk a question "
            "(type 'exit' to quit): "
        ).strip()


        if query.lower() == "exit":
            break


        if not query:
            continue


        print(
            "\n" + "-" * 70
        )


        result = pipeline.answer(
            query
        )


        print(
            "\n" + "=" * 70
        )


        print("FINAL ANSWER")
        print("=" * 70)


        print(
            "\n" + result["answer"]
        )


        print(
            "\nSTATUS:",
            result["status"]
        )


        if result["sources"]:


            print(
                "\nSOURCES:"
            )


            for source in result["sources"]:


                print(
                    f"- Page {source['page']} | "
                    f"{source['section']} | "
                    f"{source['parent_id']}"
                )




if __name__ == "__main__":
    main()
