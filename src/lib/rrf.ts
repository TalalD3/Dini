// Reciprocal Rank Fusion: merge several ranked lists into one.
// Used to combine keyword (lexical) and semantic (vector) search results so we
// get lexical precision (exact words/references) AND semantic recall (paraphrase).

export type RankedEntry<T> = { id: string; item: T };

/**
 * Fuse ranked lists. An item's fused score is the weighted sum over lists of
 * weight / (k + rank). Items appearing high in multiple lists rise to the top.
 * Optional per-list weights let callers favor one signal (e.g. exact keyword
 * matches for verbatim quotes) over another.
 */
export function reciprocalRankFusion<T>(lists: Array<RankedEntry<T>[]>, k = 60, weights?: number[]): T[] {
  const scores = new Map<string, { item: T; score: number }>();

  lists.forEach((list, listIndex) => {
    const weight = weights?.[listIndex] ?? 1;
    list.forEach((entry, rank) => {
      const existing = scores.get(entry.id);
      const contribution = weight / (k + rank + 1);
      if (existing) {
        existing.score += contribution;
      } else {
        scores.set(entry.id, { item: entry.item, score: contribution });
      }
    });
  });

  return [...scores.values()].sort((a, b) => b.score - a.score).map((entry) => entry.item);
}
