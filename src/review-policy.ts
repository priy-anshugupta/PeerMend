// Only application evidence can unlock a review. An AI response cannot create a candidate.
export function mayReview(candidates: readonly string[]) {
  return candidates.length === 1 && (candidates[0] === 'R1' || candidates[0] === 'binding')
}
