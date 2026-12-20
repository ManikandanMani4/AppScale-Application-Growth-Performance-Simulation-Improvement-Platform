import math
import re
from collections import Counter

import numpy as np

_TOKEN_RE = re.compile(r"[a-z0-9]+")
_STOPWORDS = {
    "a", "an", "and", "are", "as", "at", "be", "by", "for", "from", "in",
    "is", "it", "of", "on", "or", "that", "the", "to", "with", "app", "application",
}


def _tokenize(text: str) -> list[str]:
    return [
        t for t in _TOKEN_RE.findall(text.lower())
        if len(t) > 1 and t not in _STOPWORDS
    ]


def compute_similarity_matrix(query_text: str, candidate_texts: list[str]) -> list[float]:
    """
    Compute cosine similarity between query_text and each candidate.
    Uses sentence-transformers + numpy when installed; otherwise uses a
    deterministic TF-IDF cosine similarity built purely on NumPy so discovery
    works offline with zero extra installs.
    """
    if not candidate_texts:
        return []

    try:
        from sentence_transformers import SentenceTransformer  # type: ignore

        model = SentenceTransformer("all-MiniLM-L6-v2")
        vectors = model.encode([query_text] + candidate_texts, normalize_embeddings=True)
        q_vec = vectors[0]
        return [float(np.clip(np.dot(q_vec, vec), 0.0, 1.0)) for vec in vectors[1:]]
    except Exception:
        pass

    docs = [_tokenize(query_text)] + [_tokenize(t) for t in candidate_texts]
    vocab: dict[str, int] = {}
    df: Counter[str] = Counter()
    for doc in docs:
        for token in set(doc):
            if token not in vocab:
                vocab[token] = len(vocab)
            df[token] += 1

    if not vocab:
        return [0.0 for _ in candidate_texts]

    n_docs = len(docs)
    idf = np.array([math.log((n_docs + 1) / (df[tok] + 1)) + 1.0 for tok in vocab], dtype=np.float64)

    matrix = np.zeros((n_docs, len(vocab)), dtype=np.float64)
    for row_idx, doc in enumerate(docs):
        counts = Counter(doc)
        total = max(1, len(doc))
        for tok, cnt in counts.items():
            matrix[row_idx, vocab[tok]] = (cnt / total) * idf[vocab[tok]]

    norms = np.linalg.norm(matrix, axis=1, keepdims=True)
    norms[norms == 0] = 1.0
    matrix = matrix / norms

    q_vec = matrix[0]
    scores = matrix[1:] @ q_vec
    return [float(np.clip(s, 0.0, 1.0)) for s in scores]


def get_embedding_backend() -> str:
    try:
        import sentence_transformers  # type: ignore  # noqa: F401
        return "sentence-transformers"
    except Exception:
        return "tfidf-numpy"
