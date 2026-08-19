import sys
import os
import json
from app.rag_pipeline import RAGPipeline

def run_test():
    pipeline = RAGPipeline()
    
    # Standalone query test with irrelevant history
    query3 = "abracadabra alakazam foo bar baz qux"
    recent_messages = [
        {"role": "user", "content": "What is Reclassification?"},
        {"role": "assistant", "content": "It is a process."}
    ]
    res3 = pipeline.answer(query3, document_ids=None, conversation_context={"recent_messages": recent_messages})
    print("\n--- STANDALONE RESULT ---")
    print(json.dumps(res3, indent=2))

if __name__ == "__main__":
    run_test()
