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



    def _emit_log(self, request_id, event, duration_ms, extra=None):
        import time, json
        from datetime import datetime, timezone
        log = {
            "timestamp": datetime.now(timezone.utc).isoformat(),
            "level": "INFO",
            "service": "ai",
            "request_id": request_id,
            "event": event,
        }
        if event != "qa_completed":
            log["duration_ms"] = int(duration_ms)
        if extra:
            log.update(extra)
        print(json.dumps(log))

    def answer(self, query, document_ids=None, request_id="unknown", conversation_context=None):
        import time
        from datetime import datetime, timezone
        
        stage_durations = {}
        total_start = time.perf_counter()

        def record_stage(stage_name, start_time):
            dur = (time.perf_counter() - start_time) * 1000
            stage_durations[stage_name] = int(dur)
            self._emit_log(request_id, f"{stage_name}_completed", dur)

        try:
            # QUERY PROCESSING
            qp_start = time.perf_counter()
            original_query = query.strip()
            
            import sys, os
            sys.path.append(os.path.join(os.path.dirname(__file__), "context-awareness"))
            import conversation_context as ctx
            
            recent_messages = conversation_context.get("recent_messages", []) if conversation_context else []
            history = ctx.transform_history(recent_messages)
            
            context_result = ctx.adaptive_context_manager(original_query, history)
            rewritten_query = context_result["rewritten_query"]
            
            # Log context_completed
            self._emit_log(request_id, "context_completed", (time.perf_counter() - qp_start) * 1000, {
                "query_type": context_result.get("query_type"),
                "strategy": context_result.get("strategy"),
                "rewritten_query": rewritten_query
            })
            
            # Use rewritten_query for retrieval query normalization
            retrieval_query = self.normalize_retrieval_query(rewritten_query)
            record_stage("query_processing", qp_start)

            print(f"\nOriginal query: {original_query}")
            print(f"Rewritten query: {rewritten_query}")
            print(f"Retrieval query: {retrieval_query}")

            # HYBRID RETRIEVAL
            print("1. Hybrid retrieval...")
            hr_start = time.perf_counter()
            candidates = self.hybrid_retriever.search(retrieval_query, document_ids=document_ids)
            if not candidates:
                if retrieval_query != original_query:
                    print("   No candidates with normalized query.")
                    print("   Retrying with original query...")
                    candidates = self.hybrid_retriever.search(original_query, document_ids=document_ids)
                if not candidates:
                    record_stage("hybrid_retrieval", hr_start)
                    self._emit_log(request_id, "qa_completed", (time.perf_counter() - total_start) * 1000, {"total_duration_ms": int((time.perf_counter() - total_start) * 1000), "stage_durations_ms": stage_durations})
                    return {"answer": "I couldn't find sufficient evidence in the uploaded document to answer this question.", "sources": [], "status": "fallback"}
            record_stage("hybrid_retrieval", hr_start)
            print(f"   Retrieved {len(candidates)} candidates")

            # RERANKING
            print("2. Reranking...")
            rr_start = time.perf_counter()
            reranked = self.reranker.rerank(retrieval_query, candidates)
            try:
                with open("top_chunks.txt", "w", encoding="utf-8") as f:
                    f.write(f"Query: {retrieval_query}\n\n")
                    for i, r in enumerate(reranked):
                        f.write(f"--- Chunk {i+1} ---\n")
                        f.write(f"Score: {r.get('reranker_score')}\n")
                        f.write(f"Text: {r.get('text', '')}\n\n")
            except Exception as e:
                print(f"Failed to write to top_chunks.txt: {e}")
            record_stage("reranking", rr_start)
            print(f"   Reranked {len(reranked)} candidates")

            # RETRIEVAL VALIDATION
            print("3. Validating evidence...")
            rv_start = time.perf_counter()
            validation = self.validate_results(reranked)
            if not validation["sufficient"]:
                if retrieval_query != original_query:
                    print("   Normalized query evidence insufficient.")
                    print("   Retrying with original query...")
                    original_candidates = self.hybrid_retriever.search(original_query, document_ids=document_ids)
                    if original_candidates:
                        print(f"   Retrieved {len(original_candidates)} candidates using original query")
                        original_reranked = self.reranker.rerank(original_query, original_candidates)
                        print(f"   Reranked {len(original_reranked)} candidates")
                        original_validation = self.validate_results(original_reranked)
                        if original_validation["sufficient"]:
                            print("   Original query evidence sufficient.")
                            reranked = original_reranked
                            validation = original_validation
                        else:
                            print("   Original query evidence also insufficient.")
                if not validation["sufficient"]:
                    print("   Evidence insufficient.")
                    record_stage("retrieval_validation", rv_start)
                    self._emit_log(request_id, "qa_completed", (time.perf_counter() - total_start) * 1000, {"total_duration_ms": int((time.perf_counter() - total_start) * 1000), "stage_durations_ms": stage_durations})
                    return {"answer": "I couldn't find sufficient evidence in the uploaded document to answer this question.", "sources": [], "status": "fallback"}
            record_stage("retrieval_validation", rv_start)
            print("   Evidence sufficient.")

            # CONTEXT EXPANSION
            print("4. Expanding parent context...")
            ce_start = time.perf_counter()
            parent_contexts = self.context_expander.expand(reranked)
            record_stage("context_expansion", ce_start)
            print(f"   Loaded {len(parent_contexts)} unique parent contexts")
            if not parent_contexts:
                self._emit_log(request_id, "qa_completed", (time.perf_counter() - total_start) * 1000, {"total_duration_ms": int((time.perf_counter() - total_start) * 1000), "stage_durations_ms": stage_durations})
                return {"answer": "I couldn't find sufficient context in the uploaded document to answer this question.", "sources": [], "status": "fallback"}

            # PROMPT CONSTRUCTION
            print("4.5 Constructing prompt...")
            pc_start = time.perf_counter()
            prompt = self.llm.build_prompt(original_query, parent_contexts)
            record_stage("prompt_construction", pc_start)

            # LLM GENERATION
            print("5. Generating answer with Gemma...")
            lg_start = time.perf_counter()
            answer = self.llm.generate_from_prompt(prompt)
            record_stage("llm_generation", lg_start)

            sources = []
            seen = set()
            for context in parent_contexts:
                parent_id = context.get("parent_id")
                metadata = context.get("metadata", {})
                source = (parent_id, metadata.get("page"), metadata.get("section"))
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
            
            total_dur = (time.perf_counter() - total_start) * 1000
            self._emit_log(request_id, "qa_completed", total_dur, {
                "total_duration_ms": int(total_dur),
                "stage_durations_ms": stage_durations
            })

            return {
                "answer": answer,
                "sources": sources,
                "status": "success"
            }

        except Exception as e:
            import json, time
            from datetime import datetime, timezone
            failed_stage = "unknown"
            if "qp_start" in locals() and "query_processing" not in stage_durations: failed_stage = "query_processing"
            elif "hr_start" in locals() and "hybrid_retrieval" not in stage_durations: failed_stage = "hybrid_retrieval"
            elif "rr_start" in locals() and "reranking" not in stage_durations: failed_stage = "reranking"
            elif "rv_start" in locals() and "retrieval_validation" not in stage_durations: failed_stage = "retrieval_validation"
            elif "ce_start" in locals() and "context_expansion" not in stage_durations: failed_stage = "context_expansion"
            elif "pc_start" in locals() and "prompt_construction" not in stage_durations: failed_stage = "prompt_construction"
            elif "lg_start" in locals() and "llm_generation" not in stage_durations: failed_stage = "llm_generation"
            
            dur = (time.perf_counter() - total_start) * 1000
            
            log = {
                "timestamp": datetime.now(timezone.utc).isoformat(),
                "level": "INFO",
                "service": "ai",
                "request_id": request_id,
                "event": "qa_failed",
                "failed_stage": failed_stage,
                "duration_ms": int(dur)
            }
            print(json.dumps(log))
            
            raise e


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
