export type RelationLevel = "strong" | "medium" | "weak";

export type Book = {
  id: string;
  title: string;
  pdfUrl: string;
  personalNote: string;
  aiSummary: string;
  reflectionSummary: string;
  semanticProfile: string;
  tags: string[];
  embedding: number[];
  clusterId: string;
  glowColor: string;
  x: number;
  y: number;
  createdAt: string;
};

export type BookRelation = {
  id: string;
  sourceBookId: string;
  targetBookId: string;
  similarity: number;
  relationLevel: RelationLevel;
};

export type StoredLibrary = {
  books: Book[];
  relations: BookRelation[];
};
