import type { Book, BookRelation, RelationLevel } from "@/types/book";

export function cosineSimilarity(left: number[], right: number[]): number {
  const length = Math.min(left.length, right.length);
  let dot = 0;
  let leftNorm = 0;
  let rightNorm = 0;

  for (let i = 0; i < length; i += 1) {
    dot += left[i] * right[i];
    leftNorm += left[i] * left[i];
    rightNorm += right[i] * right[i];
  }

  if (!leftNorm || !rightNorm) {
    return 0;
  }

  return Math.max(0, Math.min(1, dot / (Math.sqrt(leftNorm) * Math.sqrt(rightNorm))));
}

export function getRelationLevel(similarity: number): RelationLevel | null {
  if (similarity >= 0.8) return "strong";
  if (similarity >= 0.65) return "medium";
  if (similarity >= 0.5) return "weak";
  return null;
}

export function buildRelations(books: Book[]): BookRelation[] {
  const relations: BookRelation[] = [];

  for (let i = 0; i < books.length; i += 1) {
    for (let j = i + 1; j < books.length; j += 1) {
      const similarity = Number(cosineSimilarity(books[i].embedding, books[j].embedding).toFixed(3));
      const relationLevel = getRelationLevel(similarity);

      if (relationLevel) {
        relations.push({
          id: `${books[i].id}-${books[j].id}`,
          sourceBookId: books[i].id,
          targetBookId: books[j].id,
          similarity,
          relationLevel
        });
      }
    }
  }

  return relations;
}

export function getRelationsForBook(bookId: string, relations: BookRelation[]) {
  return relations.filter(
    (relation) => relation.sourceBookId === bookId || relation.targetBookId === bookId
  );
}
