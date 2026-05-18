"use client";

import { analyzeBook, extractPdfText } from "@/lib/ai";
import { bookSlots, clusterColors, initialBooks } from "@/lib/mockData";
import { buildRelations, cosineSimilarity } from "@/lib/similarity";
import type { Book, StoredLibrary } from "@/types/book";

const STORAGE_KEY = "pixel-dungeon-library-v2";

export function loadLibrary(): StoredLibrary {
  if (typeof window === "undefined") {
    return { books: initialBooks, relations: buildRelations(initialBooks) };
  }

  const saved = window.localStorage.getItem(STORAGE_KEY);
  if (!saved) {
    const fresh = { books: initialBooks, relations: buildRelations(initialBooks) };
    saveLibrary(fresh);
    return fresh;
  }

  try {
    const parsed = JSON.parse(saved) as StoredLibrary;
    const books = parsed.books?.length ? parsed.books : initialBooks;
    if (books.some((book) => isCorruptedText(book.title))) {
      return resetLibrary();
    }
    return {
      books,
      relations: buildRelations(books)
    };
  } catch {
    return { books: initialBooks, relations: buildRelations(initialBooks) };
  }
}

export function resetLibrary(): StoredLibrary {
  const fresh = { books: initialBooks, relations: buildRelations(initialBooks) };
  saveLibrary(fresh);
  return fresh;
}

export function saveLibrary(library: StoredLibrary) {
  if (typeof window !== "undefined") {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(library));
  }
}

export async function addBookFromUpload(params: {
  title: string;
  file: File;
  personalNote: string;
}): Promise<StoredLibrary> {
  const current = loadLibrary();
  const pdfText = await extractPdfText(params.file);
  const analysis = await analyzeBook({
    title: params.title,
    pdfText,
    personalNote: params.personalNote
  });
  const slot = bookSlots[current.books.length % bookSlots.length];
  const closest = current.books
    .map((book) => ({
      book,
      similarity: cosineSimilarity(analysis.embedding, book.embedding)
    }))
    .sort((left, right) => right.similarity - left.similarity)[0];
  const glowColor =
    closest && closest.similarity >= 0.5
      ? closest.book.glowColor
      : clusterColors[current.books.length % clusterColors.length];

  const book: Book = {
    id: `book-${Date.now()}`,
    title: params.title,
    pdfUrl: URL.createObjectURL(params.file),
    personalNote: params.personalNote,
    aiSummary: analysis.aiSummary,
    reflectionSummary: analysis.reflectionSummary,
    semanticProfile: analysis.semanticProfile,
    tags: analysis.tags,
    embedding: analysis.embedding,
    clusterId: closest && closest.similarity >= 0.5 ? closest.book.clusterId : `cluster-${current.books.length}`,
    glowColor,
    x: slot.x,
    y: slot.y,
    createdAt: new Date().toISOString()
  };

  const books = [...current.books, book];
  const library = { books, relations: buildRelations(books) };
  saveLibrary(library);
    return library;
}

function isCorruptedText(text: string) {
  return /[锟�鍦扮墷涔︾睄鎰熸偀]/.test(text);
}
