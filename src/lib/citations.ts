// Step 6 of the pipeline: citation validation (code, not AI).
// Verify that every [S#] citation the model produced maps to a source that was
// actually in the context block. Hallucinated citations => invalid.

import { GroundingSource } from "@/lib/ai-provider";

// Matches source ids like [S1] (verses/hadith) and [T1] (tafsir).
const CITATION_PATTERN = /\[([A-Za-z]+\d+)\]/g;

export type CitationCheck = {
  valid: boolean;
  citedIds: string[];
  invalidIds: string[];
  hasAnyCitation: boolean;
};

// Sentences that legitimately carry no citation (the "no source" escape hatch).
const NO_SOURCE_MARKERS = [
  "don't have a source",
  "do not have a source",
  "no source",
  "لا يوجد مصدر",
  "لا أملك مصدر",
  "ليس لدي مصدر",
  "pas de source",
  "aucune source",
];

export function validateCitations(answer: string, sources: GroundingSource[]): CitationCheck {
  const validIds = new Set(sources.map((source) => source.id.toUpperCase()));
  const cited = new Set<string>();

  for (const match of answer.matchAll(CITATION_PATTERN)) {
    cited.add(match[1].toUpperCase());
  }

  const citedIds = [...cited];
  const invalidIds = citedIds.filter((id) => !validIds.has(id));
  const lowered = answer.toLowerCase();
  const declaresNoSource = NO_SOURCE_MARKERS.some((marker) => lowered.includes(marker));

  return {
    valid: invalidIds.length === 0 && (citedIds.length > 0 || declaresNoSource),
    citedIds,
    invalidIds,
    hasAnyCitation: citedIds.length > 0,
  };
}

export function buildRegenerationInstruction(check: CitationCheck): string {
  if (check.invalidIds.length > 0) {
    return `Your previous answer cited ${check.invalidIds.join(", ")}, which do not exist in the SOURCE EXCERPTS. Only cite ids that appear in the sources, and cite every factual claim.`;
  }
  return "Your previous answer contained no valid citation. Cite the source id (e.g. [S1]) after every factual claim, or state that no source addresses the question.";
}
