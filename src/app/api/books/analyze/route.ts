import { NextResponse } from "next/server";
import {
  generateBookSummary,
  generateMockEmbedding,
  generateReflectionSummary,
  generateSemanticProfile,
  inferTags
} from "@/lib/ai";

type AnalyzeRequest = {
  title?: string;
  pdfText?: string;
  personalNote?: string;
};

export async function POST(request: Request) {
  const body = (await request.json()) as AnalyzeRequest;
  const title = body.title?.trim();

  if (!title) {
    return NextResponse.json({ message: "缺少书籍名称" }, { status: 400 });
  }

  const pdfText = body.pdfText ?? "";
  const personalNote = body.personalNote ?? "";

  // Real API integration point:
  // 1. Parse or receive PDF text.
  // 2. Call BookSummaryAgent with title + pdfText.
  // 3. Call ReflectionAgent with personalNote.
  // 4. Call SemanticProfileAgent.
  // 5. Call embedding model and return the vector.
  const aiSummary = await generateBookSummary(title, pdfText);
  const reflectionSummary = await generateReflectionSummary(personalNote);
  const semanticProfile = await generateSemanticProfile(aiSummary, reflectionSummary);
  const embedding = await generateMockEmbedding(semanticProfile, 24);

  return NextResponse.json({
    aiSummary,
    reflectionSummary,
    semanticProfile,
    tags: inferTags(semanticProfile),
    embedding
  });
}
