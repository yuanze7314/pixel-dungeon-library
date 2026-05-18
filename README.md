# 像素地牢图书馆

一个本地运行的二维像素平台跳跃式个人阅读空间。用户可以上传 PDF 书籍、填写书名和个人感悟，系统会生成书籍简介、观点提炼和语义档案，并把书籍放置在一座可探索的像素地牢图书馆中。

当前版本是 MVP，重点放在像素地牢氛围、角色移动、书籍交互、详情面板和语义关系展示。AI 摘要、PDF 解析和 embedding 已预留真实接口位置，现阶段使用 mock 实现。

## 功能概览

- 上传 PDF、填写书籍名称和个人感悟
- mock AI 生成书籍简介、感悟提炼和语义档案
- mock embedding 生成语义向量
- 使用余弦相似度计算书籍关系
- Phaser.js 实现二维像素地牢图书馆
- 角色支持左右移动、跳跃和平台碰撞
- 靠近书籍按 E 或点击书籍打开详情
- 关闭详情后可开启关系模式，显示发光知识连线
- localStorage 保存本地藏书数据

## 技术栈

- Next.js
- React
- TypeScript
- Tailwind CSS
- Phaser.js
- localStorage

## 本地运行

```bash
npm install
npm run dev -- --hostname 127.0.0.1 --port 3000
```

打开：

```text
http://localhost:3000
```

## 生产构建

```bash
npm run build
npm run start -- -H 127.0.0.1 -p 3000
```

## 真实 AI 接入位置

核心接口位于：

```text
src/app/api/books/analyze/route.ts
```

后续可以在这里接入：

- PDF 正文解析
- BookSummaryAgent
- ReflectionAgent
- SemanticProfileAgent
- embedding 模型
- 向量数据库或本地 JSON 持久化

## 项目状态

这是一个可本地运行的原型版本，适合继续扩展为个人阅读知识库、书籍关系地图或游戏化阅读空间。
