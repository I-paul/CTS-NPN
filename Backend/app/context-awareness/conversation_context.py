# ============================================================
# DYNAMIC ADAPTIVE CONVERSATION CONTEXT MANAGER
# ============================================================

import re
import numpy as np

from datetime import datetime, timedelta
from sentence_transformers import SentenceTransformer
from rank_bm25 import BM25Okapi


# ============================================================
# 1. EMBEDDING MODEL
# ============================================================

embedding_model = SentenceTransformer("BAAI/bge-small-en-v1.5")


# ============================================================
# 2. DATABASE
# ============================================================

# ============================================================
# 3. STORE A NEW CONVERSATION TURN
# ============================================================

# ============================================================
# 4. GET USER'S CONVERSATION HISTORY
# ============================================================

# ============================================================
# 5. EXTRACT SIMPLE ENTITIES
# ============================================================

def extract_entities(text):

    stop_words = {
        "what", "who", "where", "when",
        "why", "how", "does", "do",
        "is", "are", "was", "were",
        "the", "a", "an", "for",
        "to", "of", "in", "on",
        "with", "about", "this",
        "that", "it", "they", "them"
    }

    words = re.findall(
        r"\b[a-zA-Z0-9]+\b",
        text.lower()
    )

    return {
        word
        for word in words
        if word not in stop_words
        and len(word) > 2
    }


# ============================================================
# 6. DETECT FOLLOW-UP QUESTION
# ============================================================

def detect_follow_up(
    query,
    history
):

    if not history:
        return False

    query_lower = query.lower()

    follow_up_patterns = [

        "what about",
        "how about",
        "does it apply",
        "does this apply",
        "what about them",
        "what about this",
        "what about that",
        "who else",
        "what else",
        "and for",
        "what if",
        "does this include",
        "is it applicable",
        "can they",
        "can i",
        "can we"
    ]

    for pattern in follow_up_patterns:

        if pattern in query_lower:
            return True

    # Short queries often depend on previous context

    if len(query.split()) <= 5:
        return True

    # Pronoun-based references

    pronouns = {
        "it",
        "this",
        "that",
        "they",
        "them",
        "these",
        "those"
    }

    query_words = set(
        query_lower.split()
    )

    if query_words.intersection(
        pronouns
    ):

        return True

    return False


# ============================================================
# 7. SEMANTIC SEARCH
# ============================================================

def semantic_scores(
    query,
    history
):

    if not history:
        return np.array([])

    query_embedding = embedding_model.encode(
        query,
        normalize_embeddings=True
    )

    embeddings = np.array(
        [
            item["embedding"]
            for item in history
        ]
    )

    scores = np.dot(
        embeddings,
        query_embedding
    )

    return scores


# ============================================================
# 8. BM25 SEARCH
# ============================================================

def bm25_scores(
    query,
    history
):

    if not history:
        return np.array([])

    documents = []

    for item in history:

        text = (
            item["user"]
            + " "
            + item["assistant"]
        )

        documents.append(
            text.lower().split()
        )

    bm25 = BM25Okapi(
        documents
    )

    query_tokens = query.lower().split()

    scores = bm25.get_scores(
        query_tokens
    )

    max_score = max(scores)

    if max_score == 0:

        return np.zeros(
            len(scores)
        )

    return np.array(scores) / max_score


# ============================================================
# 9. ENTITY MATCHING
# ============================================================

def entity_scores(
    query,
    history
):

    query_entities = extract_entities(
        query
    )

    scores = []

    for item in history:

        memory_text = (
            item["user"]
            + " "
            + item["assistant"]
        )

        memory_entities = extract_entities(
            memory_text
        )

        if not query_entities:

            scores.append(0)
            continue

        matching_entities = (
            query_entities
            &
            memory_entities
        )

        score = (
            len(matching_entities)
            /
            len(query_entities)
        )

        scores.append(score)

    return np.array(scores)


# ============================================================
# 10. RECENCY SCORE
# ============================================================

def recency_scores(
    history
):

    if not history:
        return np.array([])

    now = datetime.now()

    scores = []

    for item in history:

        timestamp = datetime.fromisoformat(
            item["timestamp"]
        )

        age_seconds = (
            now - timestamp
        ).total_seconds()

        # Recency decay
        score = np.exp(
            -age_seconds / 86400
        )

        scores.append(score)

    return np.array(scores)


# ============================================================
# 11. QUERY COMPLEXITY
# ============================================================

def query_complexity(
    query
):

    words = query.split()

    complexity = min(
        len(words) / 20,
        1.0
    )

    comparison_words = {
        "compare",
        "difference",
        "between",
        "versus",
        "advantages",
        "disadvantages"
    }

    reasoning_words = {
        "why",
        "explain",
        "analyze",
        "evaluate",
        "recommend"
    }

    query_words = set(
        query.lower().split()
    )

    if query_words.intersection(
        comparison_words
    ):

        complexity += 0.3

    if query_words.intersection(
        reasoning_words
    ):

        complexity += 0.3

    return min(
        complexity,
        1.0
    )


# ============================================================
# 12. ADAPTIVE RETRIEVAL STRATEGY
# ============================================================

def select_strategy(
    query,
    history
):

    follow_up = detect_follow_up(
        query,
        history
    )

    complexity = query_complexity(
        query
    )

    entities = extract_entities(
        query
    )

    # Exact identifiers
    if re.search(
        r"\b[A-Z]{2,}[-_]?\d+\b",
        query
    ):

        return "BM25"

    # Entity-heavy query
    if len(entities) >= 3:

        return "HYBRID_ENTITY"

    # Follow-up query
    if follow_up:

        return "HYBRID"

    # Complex query
    if complexity > 0.6:

        return "HYBRID"

    return "SEMANTIC"


# ============================================================
# 13. ADAPTIVE CONTEXT SCORING
# ============================================================

def calculate_final_scores(
    query,
    history,
    strategy
):

    semantic = semantic_scores(
        query,
        history
    )

    bm25 = bm25_scores(
        query,
        history
    )

    entities = entity_scores(
        query,
        history
    )

    recency = recency_scores(
        history
    )

    # Adaptive weighting

    if strategy == "SEMANTIC":

        final = (
            0.70 * semantic
            +
            0.15 * entities
            +
            0.15 * recency
        )

    elif strategy == "BM25":

        final = (
            0.60 * bm25
            +
            0.25 * semantic
            +
            0.15 * recency
        )

    elif strategy == "HYBRID_ENTITY":

        final = (
            0.35 * semantic
            +
            0.25 * bm25
            +
            0.30 * entities
            +
            0.10 * recency
        )

    else:

        final = (
            0.45 * semantic
            +
            0.25 * bm25
            +
            0.20 * entities
            +
            0.10 * recency
        )

    return final


# ============================================================
# 14. ADAPTIVE NUMBER OF CONTEXT TURNS
# ============================================================

def determine_context_size(
    query
):

    complexity = query_complexity(
        query
    )

    if complexity < 0.3:

        return 2

    elif complexity < 0.6:

        return 4

    else:

        return 6


# ============================================================
# 15. SELECT RELEVANT CONTEXT
# ============================================================

def select_context(
    query,
    history,
    scores
):

    if not history:
        return []

    top_k = determine_context_size(
        query
    )

    ranked_indices = np.argsort(
        scores
    )[::-1]

    selected = []

    for index in ranked_indices:

        score = float(
            scores[index]
        )

        # Relevance threshold
        if score < 0.30:
            continue

        item = history[index]

        selected.append(
            {
                "turn_id":
                    item["turn_id"],

                "user":
                    item["user"],

                "assistant":
                    item["assistant"],

                "timestamp":
                    item["timestamp"],

                "relevance_score":
                    round(
                        score,
                        4
                    )
            }
        )

        if len(selected) >= top_k:
            break

    return selected


# ============================================================
# 16. CONTEXT COMPRESSION
# ============================================================

def compress_context(
    selected_context
):

    if not selected_context:
        return ""

    compressed = []

    for item in selected_context:

        compressed.append(
            (
                f"Previous User Question: "
                f"{item['user']}\n"
                f"Previous Assistant Answer: "
                f"{item['assistant']}"
            )
        )

    return "\n\n".join(
        compressed
    )


# ============================================================
# 17. DYNAMIC QUERY REWRITING
# ============================================================

def rewrite_query(
    query,
    selected_context
):

    if not selected_context:
        return query

    # Use the most relevant previous turn

    previous_question = (
        selected_context[0]["user"]
    )

    previous_answer = (
        selected_context[0]["assistant"]
    )

    # Context-enriched query
    # In production, this can be replaced
    # with an LLM-based query rewriting model.

    rewritten_query = (
        "Current Question: "
        + query
        + "\n\n"
        "Relevant Previous Conversation:\n"
        + previous_question
        + "\n"
        + previous_answer
        + "\n\n"
        "Resolve the current question using "
        "the relevant previous conversation."
    )

    return rewritten_query


# ============================================================
# 18. MAIN ADAPTIVE CONTEXT MANAGER
# ============================================================

def adaptive_context_manager(
    current_query,
    history
):

    # STEP 1: History is passed in directly

    # STEP 2: Determine query type

    is_follow_up = detect_follow_up(
        current_query,
        history
    )

    complexity = query_complexity(
        current_query
    )

    # STEP 3: No history

    if not history:

        return {
                        "query_type": "new_conversation",
            "strategy": "NONE",
            "relevant_context": [],
            "compressed_context": "",
            "rewritten_query": current_query
        }

    # STEP 4: Select adaptive strategy

    strategy = select_strategy(
        current_query,
        history
    )

    # STEP 5: Calculate relevance

    scores = calculate_final_scores(
        current_query,
        history,
        strategy
    )

    # STEP 6: Select relevant context

    selected_context = select_context(
        current_query,
        history,
        scores
    )

    # STEP 7: Compress context

    compressed = compress_context(
        selected_context
    )

    # STEP 8: Rewrite query

    rewritten = rewrite_query(
        current_query,
        selected_context
    )

    # FINAL OUTPUT

    return {

                "original_query":
            current_query,

        "query_type":
            "follow_up"
            if is_follow_up
            else "standalone",

        "strategy":
            strategy,

        "complexity":
            round(
                complexity,
                3
            ),

        "relevant_context":
            selected_context,

        "compressed_context":
            compressed,

        "rewritten_query":
            rewritten
    }



# ============================================================
# ADAPTER: TRANSFORM NODE HISTORY
# ============================================================

def transform_history(recent_messages: list) -> list:
    history = []
    if not recent_messages:
        return history
    
    # Node does not send timestamps, generate synthetic monotonic ones
    base_time = datetime.now() - timedelta(days=1)
    
    turn_id_counter = 1
    i = 0
    while i < len(recent_messages):
        msg = recent_messages[i]
        if msg.get("role") == "user":
            user_text = msg.get("content", "")
            assistant_text = ""
            
            if i + 1 < len(recent_messages) and recent_messages[i+1].get("role") == "assistant":
                assistant_text = recent_messages[i+1].get("content", "")
                i += 1
                
            if assistant_text:
                text = user_text + " " + assistant_text
                embedding = embedding_model.encode(text, normalize_embeddings=True)
                synthetic_time = base_time + timedelta(minutes=turn_id_counter)
                
                history.append({
                    "turn_id": str(turn_id_counter),
                    "user": user_text,
                    "assistant": assistant_text,
                    "timestamp": synthetic_time.isoformat(),
                    "embedding": embedding
                })
                turn_id_counter += 1
        i += 1
        
    return history
