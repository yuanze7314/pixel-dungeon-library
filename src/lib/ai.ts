export type AnalyzeBookResult = {
  aiSummary: string;
  reflectionSummary: string;
  semanticProfile: string;
  tags: string[];
  embedding: number[];
};

export async function extractPdfText(file: File): Promise<string> {
  // MVP fallback: keep this boundary ready for pdfjs-dist or a server-side parser.
  return `${file.name} ${file.size} bytes`;
}

export async function analyzeBook(params: {
  title: string;
  pdfText: string;
  personalNote: string;
}): Promise<AnalyzeBookResult> {
  const response = await fetch("/api/books/analyze", {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify(params)
  });

  if (!response.ok) {
    throw new Error("书籍分析接口暂时不可用");
  }

  return response.json();
}

export async function generateBookSummary(title: string, pdfText: string): Promise<string> {
  const seed = `${title} ${pdfText}`.trim();
  return `《${title}》像一卷从地牢深处取出的旧书。它围绕核心主题展开，将经验、结构与细节串联成一条可追踪的阅读路径。当前版本使用 mock 摘要：真实接入时，BookSummaryAgent 会读取 PDF 正文，生成约 250 到 300 字的内容简介，帮助读者快速回想书籍的问题意识、主要论证和可继续探索的线索。片段线索：${seed.slice(0, 40)}。`;
}

export async function generateReflectionSummary(personalNote: string): Promise<string> {
  return `你的感悟被整理为一段可回看的观点线索：它关注阅读后留下的个人位置，哪些观点被吸收，哪些问题仍在发光，哪些经验可以继续迁移到生活或工作里。真实接入时，ReflectionAgent 会把原始感悟整理成 150 到 200 字的观点摘要。摘录线索：${personalNote.slice(0, 60) || "暂无感悟，等待下一次补写。"}`;
}

export async function generateSemanticProfile(
  aiSummary: string,
  reflectionSummary: string
): Promise<string> {
  return `${aiSummary}\n\n${reflectionSummary}`.slice(0, 500);
}

export async function generateMockEmbedding(text: string, size = 24): Promise<number[]> {
  const vector = Array.from({ length: size }, () => 0);
  for (let i = 0; i < text.length; i += 1) {
    const code = text.charCodeAt(i);
    vector[i % size] += Math.sin(code * (i + 1)) + Math.cos(code + i);
  }
  const length = Math.hypot(...vector) || 1;
  return vector.map((value) => Number((value / length).toFixed(6)));
}

export function inferTags(text: string): string[] {
  const hints = ["结构", "记忆", "技术", "自然", "心理", "历史", "设计", "哲学", "写作", "工具"];
  const matched = hints.filter((hint) => text.includes(hint));
  return matched.length ? matched.slice(0, 3) : ["阅读", "个人档案"];
}
