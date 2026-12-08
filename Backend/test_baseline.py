import sys
import os
import json
from app.rag_pipeline import RAGPipeline

#running test files
def run_test():
    pipeline = RAGPipeline()
    query = "What is Reclassification?"
    
    # Standalone query test
    res1 = pipeline.answer(query, document_ids=None, conversation_context={"recent_messages": []})
    print("\n--- STANDALONE RESULT ---")
    print(json.dumps(res1, indent=2))
    
    # Follow-up query test
    query2 = "Does it apply to contractors?"
    recent_messages = [
        {"role": "user", "content": "What is Reclassification?"},
        {"role": "assistant", "content": "Reclassification is the process of changing the employment status of a worker."}
    ]
    res2 = pipeline.answer(query2, document_ids=None, conversation_context={"recent_messages": recent_messages})
    print("\n--- FOLLOW-UP RESULT ---")
    print(json.dumps(res2, indent=2))

if __name__ == "__main__":
    run_test()
