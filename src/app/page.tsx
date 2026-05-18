"use client";

import dynamic from "next/dynamic";
import { FormEvent, useEffect, useMemo, useState } from "react";
import { addBookFromUpload, loadLibrary, resetLibrary } from "@/lib/storage";
import { getRelationsForBook } from "@/lib/similarity";
import type { Book, BookRelation, StoredLibrary } from "@/types/book";

const DungeonLibrary = dynamic(() => import("@/components/DungeonLibrary"), {
  ssr: false,
  loading: () => (
    <div className="grid h-full min-h-[620px] place-items-center bg-[#040713] text-slate-300">
      地下书库载入中...
    </div>
  )
});

export default function Home() {
  const [library, setLibrary] = useState<StoredLibrary>({ books: [], relations: [] });
  const [selectedBookId, setSelectedBookId] = useState<string | null>(null);
  const [focusedRelationBookId, setFocusedRelationBookId] = useState<string | null>(null);
  const [relationModeEnabled, setRelationModeEnabled] = useState(false);
  const [title, setTitle] = useState("");
  const [personalNote, setPersonalNote] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [showIntro, setShowIntro] = useState(true);

  useEffect(() => {
    setLibrary(loadLibrary());
    const timer = window.setTimeout(() => setShowIntro(false), 2300);
    return () => window.clearTimeout(timer);
  }, []);

  const selectedBook = useMemo(
    () => library.books.find((book) => book.id === selectedBookId) ?? null,
    [library.books, selectedBookId]
  );
  const activeRelationBookId = relationModeEnabled ? focusedRelationBookId : null;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!title.trim() || !file) return;

    setIsProcessing(true);
    try {
      const next = await addBookFromUpload({
        title: title.trim(),
        file,
        personalNote: personalNote.trim()
      });
      const newBookId = next.books[next.books.length - 1]?.id ?? null;
      setLibrary(next);
      setTitle("");
      setPersonalNote("");
      setFile(null);
      setFocusedRelationBookId(newBookId);
      setRelationModeEnabled(true);
    } finally {
      setIsProcessing(false);
    }
  }

  function openBook(bookId: string) {
    setSelectedBookId(bookId);
    setFocusedRelationBookId(bookId);
  }

  function closeDetail() {
    if (selectedBookId) {
      setFocusedRelationBookId(selectedBookId);
      setRelationModeEnabled(true);
    }
    setSelectedBookId(null);
  }

  function handleReset() {
    setLibrary(resetLibrary());
    setFocusedRelationBookId(null);
    setRelationModeEnabled(false);
  }

  return (
    <main className="min-h-screen bg-[#040713] text-slate-100">
      <section className="grid min-h-screen grid-cols-1 lg:grid-cols-[380px_1fr]">
        <aside className="library-sidebar border-b border-slate-700/70 p-5 lg:border-b-0 lg:border-r">
          <header className="mb-6">
            <p className="text-xs uppercase tracking-[0.24em] text-cyan-200">Pixel Dungeon Library</p>
            <h1 className="mt-2 text-3xl font-bold text-white">像素地牢图书馆</h1>
            <p className="mt-3 text-sm leading-6 text-slate-400">
              上传一本书，点亮一处地下书库。平台已固定成可连续跳跃的路线，书架只是背景装饰。
            </p>
          </header>

          <form onSubmit={handleSubmit} className="panel space-y-4 p-4">
            <label className="block">
              <span className="mb-2 block text-sm text-slate-300">书籍名称</span>
              <input
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                className="field"
                placeholder="例如：阅读的地下回声"
              />
            </label>

            <label className="block">
              <span className="mb-2 block text-sm text-slate-300">PDF 文件</span>
              <input
                key={file?.name ?? "empty"}
                type="file"
                accept="application/pdf"
                onChange={(event) => setFile(event.target.files?.[0] ?? null)}
                className="file-field"
              />
            </label>

            <label className="block">
              <span className="mb-2 block text-sm text-slate-300">个人感悟</span>
              <textarea
                value={personalNote}
                onChange={(event) => setPersonalNote(event.target.value)}
                className="field min-h-28 resize-none leading-6"
                placeholder="写下这本书留给你的想法、问题或一句发光的句子。"
              />
            </label>

            <button type="submit" disabled={isProcessing || !title.trim() || !file} className="primary-button">
              {isProcessing ? "AI 档案生成中..." : "放入地牢书架"}
            </button>
          </form>

          <section className="panel mt-5 p-4">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-bold text-slate-100">关系模式</h2>
              <button
                type="button"
                onClick={() => setRelationModeEnabled((value) => !value)}
                disabled={!focusedRelationBookId}
                className="toggle-button"
              >
                {relationModeEnabled ? "关闭" : "开启"}
              </button>
            </div>
            <p className="mt-3 text-sm leading-6 text-slate-400">
              选择一本书后开启连线。强相关更亮更粗，弱相关会保持低亮度。
            </p>
          </section>

          <section className="panel mt-5 p-4">
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-slate-100">藏书</h2>
              <span className="text-sm text-cyan-200">{library.books.length} 本</span>
            </div>
            <div className="mt-3 max-h-64 space-y-2 overflow-auto pr-1">
              {library.books.map((book) => (
                <button key={book.id} onClick={() => openBook(book.id)} className="book-row">
                  <span
                    className="h-4 w-4 shrink-0"
                    style={{ backgroundColor: book.glowColor, boxShadow: `0 0 14px ${book.glowColor}` }}
                  />
                  <span className="truncate">{book.title}</span>
                </button>
              ))}
            </div>
            <button type="button" onClick={handleReset} className="secondary-button mt-4">
              重置示例藏书
            </button>
          </section>

          <footer className="mt-5 border-t border-slate-800 pt-4 text-xs leading-6 text-slate-400">
            A / ← 左移，D / → 右移，W / ↑ / Space 跳跃，E 阅读，也可以直接点击发光书籍。
          </footer>
        </aside>

        <section className="relative min-h-[720px] overflow-hidden lg:h-screen">
          <div className="scanlines absolute inset-0">
            <DungeonLibrary
              books={library.books}
              relations={library.relations}
              activeBookId={activeRelationBookId}
              paused={Boolean(selectedBookId)}
              onOpenBook={openBook}
            />
          </div>

          <div className="hud-badge absolute left-4 top-4">
            关系模式：{relationModeEnabled && focusedRelationBookId ? "开启" : "关闭"}
          </div>
          <div className="hud-badge absolute bottom-4 left-4 hidden md:block">
            固定路线：地面 → 低台 → 中台 → 高台 → 下行书库
          </div>

          {showIntro ? <IntroOverlay /> : null}
        </section>
      </section>

      {selectedBook ? (
        <BookDetail
          book={selectedBook}
          relations={getRelationsForBook(selectedBook.id, library.relations)}
          books={library.books}
          onClose={closeDetail}
        />
      ) : null}
    </main>
  );
}

function IntroOverlay() {
  return (
    <div className="pointer-events-none absolute inset-0 z-40 grid place-items-center bg-[#020617] intro-fade">
      <div className="relative grid place-items-center">
        <div className="portal-ring" />
        <div className="portal-core" />
        <div className="intro-figure" />
        <p className="mt-40 text-sm tracking-[0.28em] text-cyan-100">穿越到地下书库</p>
      </div>
    </div>
  );
}

function BookDetail({
  book,
  relations,
  books,
  onClose
}: {
  book: Book;
  relations: BookRelation[];
  books: Book[];
  onClose: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/70 p-4">
      <article className="pixel-border max-h-[88vh] w-full max-w-3xl overflow-auto bg-[#0d1224] p-5">
        <div className="flex items-start justify-between gap-4 border-b border-slate-700 pb-4">
          <div>
            <div className="mb-2 flex items-center gap-2">
              <span
                className="h-4 w-4"
                style={{ backgroundColor: book.glowColor, boxShadow: `0 0 16px ${book.glowColor}` }}
              />
              <span className="text-xs uppercase tracking-[0.2em] text-slate-400">{book.clusterId}</span>
            </div>
            <h2 className="text-2xl font-bold text-white">{book.title}</h2>
          </div>
          <button onClick={onClose} className="secondary-button w-auto px-3 py-1">
            关闭
          </button>
        </div>

        <div className="mt-5 grid gap-4 md:grid-cols-[1fr_220px]">
          <div className="space-y-4">
            <Panel title="AI 简介">{book.aiSummary}</Panel>
            <Panel title="个人感悟汇总">{book.reflectionSummary}</Panel>
            <Panel title="语义档案">{book.semanticProfile}</Panel>
          </div>

          <aside className="space-y-4">
            <a href={book.pdfUrl} target="_blank" rel="noreferrer" className="primary-button block text-center">
              访问 PDF
            </a>

            <div className="panel p-3">
              <h3 className="mb-3 font-bold text-slate-100">相关书籍</h3>
              <div className="space-y-2">
                {relations.length ? (
                  relations.map((relation) => {
                    const otherId = relation.sourceBookId === book.id ? relation.targetBookId : relation.sourceBookId;
                    const other = books.find((item) => item.id === otherId);
                    return (
                      <div key={relation.id} className="border border-slate-800 bg-slate-900/70 p-2 text-sm">
                        <div className="truncate text-slate-100">{other?.title ?? "未知书籍"}</div>
                        <div className="mt-1 text-xs text-cyan-200">
                          {relation.relationLevel} · {Math.round(relation.similarity * 100)}%
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <p className="text-sm text-slate-500">暂无达到显示阈值的连接。</p>
                )}
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {book.tags.map((tag) => (
                <span key={tag} className="border border-slate-700 bg-slate-900 px-2 py-1 text-xs text-slate-300">
                  {tag}
                </span>
              ))}
            </div>
          </aside>
        </div>
      </article>
    </div>
  );
}

function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="panel p-4">
      <h3 className="mb-2 text-sm font-bold text-cyan-200">{title}</h3>
      <p className="text-sm leading-7 text-slate-300">{children}</p>
    </section>
  );
}
