import type { Book } from "@/types/book";

// x is the horizontal position; y is the walkable platform top where the book rests.
export const bookSlots = [
  { x: 260, y: 556 },
  { x: 560, y: 492 },
  { x: 900, y: 428 },
  { x: 1240, y: 364 },
  { x: 1540, y: 492 },
  { x: 1900, y: 428 },
  { x: 2260, y: 492 },
  { x: 2660, y: 428 },
  { x: 2920, y: 556 }
];

export const clusterColors = ["#67e8f9", "#c084fc", "#fbbf24", "#34d399", "#fb7185"];

export const initialBooks: Book[] = [
  {
    id: "book-architecture",
    title: "地下结构之美",
    pdfUrl: "#",
    personalNote: "阅读时最受触动的是秩序感：好的结构不是束缚，而是让复杂事物被稳定地看见。",
    aiSummary:
      "这本书以建筑与系统结构为线索，讨论空间、秩序和使用者体验之间的关系。它把抽象设计原则落到具体案例中，强调结构不是外在形式，而是帮助人理解复杂世界的骨架。",
    reflectionSummary:
      "你的感悟集中在“结构让复杂变得可居住”。你更关注秩序带来的行动感，而不是静态美学。",
    semanticProfile:
      "建筑、结构、秩序、系统设计、空间体验。阅读者关注复杂事物如何通过结构被理解，并把这种秩序感迁移到个人知识整理中。",
    tags: ["结构", "建筑", "系统"],
    embedding: [0.42, 0.3, 0.11, 0.67, 0.2, 0.18, 0.44, 0.09],
    clusterId: "structure",
    glowColor: "#67e8f9",
    x: 260,
    y: 556,
    createdAt: new Date().toISOString()
  },
  {
    id: "book-memory",
    title: "记忆火把",
    pdfUrl: "#",
    personalNote: "记忆不是仓库，更像火把。它照亮某段路，也制造阴影。",
    aiSummary:
      "本书围绕记忆、叙事和自我认同展开，说明人如何通过反复讲述来组织过去，并在当下重新理解自身。",
    reflectionSummary:
      "你的观点提炼为：记忆具有选择性，阅读真正留下的是可被重新点燃的问题。",
    semanticProfile:
      "记忆、叙事、自我认同、心理经验。阅读者关注过去如何被组织成当下行动的意义来源。",
    tags: ["记忆", "叙事"],
    embedding: [0.18, 0.63, 0.37, 0.21, 0.5, 0.12, 0.24, 0.31],
    clusterId: "mind",
    glowColor: "#c084fc",
    x: 560,
    y: 492,
    createdAt: new Date().toISOString()
  },
  {
    id: "book-craft",
    title: "手艺人的算法",
    pdfUrl: "#",
    personalNote: "技术如果离开手感，就只剩流程。真正有效的工具会让人更敏锐。",
    aiSummary:
      "本书讨论技术实践中的经验、反馈和判断力，认为工具不仅提高效率，也改变使用者理解问题的方式。",
    reflectionSummary:
      "你的提炼强调工具与人的互相塑造：好工具不是替代判断，而是放大判断。",
    semanticProfile:
      "技术、手艺、工具、反馈、判断力。阅读者关注人在系统中如何保持敏锐，并让工具服务于理解。",
    tags: ["技术", "工具", "实践"],
    embedding: [0.39, 0.24, 0.18, 0.61, 0.26, 0.21, 0.41, 0.14],
    clusterId: "structure",
    glowColor: "#67e8f9",
    x: 900,
    y: 428,
    createdAt: new Date().toISOString()
  },
  {
    id: "book-night",
    title: "夜读植物志",
    pdfUrl: "#",
    personalNote: "那些缓慢生长的东西让我安心。阅读也是一种不催促的生长。",
    aiSummary:
      "本书以植物观察为入口，描写缓慢、季节、耐心与环境之间的关系，带有自然写作和个人随笔气质。",
    reflectionSummary:
      "你的观点集中在慢节奏的价值：阅读像栽培，需要等待意义自己长出来。",
    semanticProfile:
      "自然写作、植物、时间、耐心、个人修养。阅读者关注缓慢成长与内在秩序。",
    tags: ["自然", "时间"],
    embedding: [0.2, 0.52, 0.41, 0.18, 0.59, 0.16, 0.2, 0.29],
    clusterId: "mind",
    glowColor: "#c084fc",
    x: 1240,
    y: 364,
    createdAt: new Date().toISOString()
  }
];
