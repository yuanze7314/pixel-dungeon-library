"use client";

import { useEffect, useRef } from "react";
import * as Phaser from "phaser";
import type { Book, BookRelation } from "@/types/book";

type DungeonLibraryProps = {
  books: Book[];
  relations: BookRelation[];
  activeBookId: string | null;
  paused: boolean;
  onOpenBook: (bookId: string) => void;
};

type PhaserBook = Book & {
  sprite?: Phaser.GameObjects.Rectangle;
  glow?: Phaser.GameObjects.Arc;
};

export default function DungeonLibrary({
  books,
  relations,
  activeBookId,
  paused,
  onOpenBook
}: DungeonLibraryProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const gameRef = useRef<Phaser.Game | null>(null);
  const sceneRef = useRef<DungeonScene | null>(null);
  const openRef = useRef(onOpenBook);

  useEffect(() => {
    openRef.current = onOpenBook;
  }, [onOpenBook]);

  useEffect(() => {
    let disposed = false;

    async function boot() {
      if (!hostRef.current || disposed) return;

      class RuntimeDungeonScene extends DungeonScene {
        constructor() {
          super(Phaser, () => openRef.current);
        }
      }

      const game = new Phaser.Game({
        type: Phaser.AUTO,
        parent: hostRef.current,
        width: 1100,
        height: 620,
        backgroundColor: "#040713",
        pixelArt: true,
        physics: {
          default: "arcade",
          arcade: {
            gravity: { x: 0, y: 1120 },
            debug: false
          }
        },
        scale: {
          mode: Phaser.Scale.RESIZE,
          autoCenter: Phaser.Scale.CENTER_BOTH
        },
        scene: RuntimeDungeonScene
      });

      gameRef.current = game;
      game.events.once("ready", () => {
        const scene = game.scene.getScene("DungeonScene") as DungeonScene;
        sceneRef.current = scene;
        scene.setLibrary(books, relations, activeBookId);
        scene.setMovementPaused(paused);
      });
    }

    boot();

    return () => {
      disposed = true;
      sceneRef.current = null;
      gameRef.current?.destroy(true);
      gameRef.current = null;
    };
  }, []);

  useEffect(() => {
    sceneRef.current?.setLibrary(books, relations, activeBookId);
  }, [books, relations, activeBookId]);

  useEffect(() => {
    sceneRef.current?.setMovementPaused(paused);
  }, [paused]);

  return <div ref={hostRef} className="h-full min-h-[720px] w-full overflow-hidden bg-[#040713]" />;
}

class DungeonScene extends Phaser.Scene {
  private PhaserLib: typeof Phaser;
  private getOpenBook: () => (bookId: string) => void;
  private player?: Phaser.Physics.Arcade.Sprite;
  private cursors?: Phaser.Types.Input.Keyboard.CursorKeys;
  private keyA?: Phaser.Input.Keyboard.Key;
  private keyD?: Phaser.Input.Keyboard.Key;
  private keyW?: Phaser.Input.Keyboard.Key;
  private keyE?: Phaser.Input.Keyboard.Key;
  private platforms?: Phaser.Physics.Arcade.StaticGroup;
  private bookGroup?: Phaser.GameObjects.Group;
  private books: PhaserBook[] = [];
  private relations: BookRelation[] = [];
  private activeBookId: string | null = null;
  private prompt?: Phaser.GameObjects.Text;
  private relationGraphics?: Phaser.GameObjects.Graphics;
  private pausedMovement = false;
  private nearestBookId: string | null = null;
  private lastJumpAt = 0;

  constructor(PhaserLib: typeof Phaser, getOpenBook: () => (bookId: string) => void) {
    super("DungeonScene");
    this.PhaserLib = PhaserLib;
    this.getOpenBook = getOpenBook;
  }

  create() {
    this.physics.world.setBounds(0, 0, 3200, 1120);
    this.cameras.main.setBounds(0, 0, 3200, 1120);
    this.createTextures();
    this.createDungeon();
    this.createPlayer();

    this.cursors = this.input.keyboard?.createCursorKeys();
    this.keyA = this.input.keyboard?.addKey(this.PhaserLib.Input.Keyboard.KeyCodes.A);
    this.keyD = this.input.keyboard?.addKey(this.PhaserLib.Input.Keyboard.KeyCodes.D);
    this.keyW = this.input.keyboard?.addKey(this.PhaserLib.Input.Keyboard.KeyCodes.W);
    this.keyE = this.input.keyboard?.addKey(this.PhaserLib.Input.Keyboard.KeyCodes.E);
    this.prompt = this.add
      .text(0, 0, "按 E 阅读", {
        fontFamily: "Courier New",
        fontSize: "18px",
        color: "#fef3c7",
        backgroundColor: "#111827",
        padding: { x: 8, y: 5 }
      })
      .setDepth(90)
      .setVisible(false);

    this.relationGraphics = this.add.graphics().setDepth(18);
    this.events.emit("ready");
  }

  update(time: number) {
    if (!this.player || !this.cursors) return;

    const left = this.cursors.left.isDown || Boolean(this.keyA?.isDown);
    const right = this.cursors.right.isDown || Boolean(this.keyD?.isDown);
    const jump = this.cursors.up.isDown || Boolean(this.keyW?.isDown) || this.cursors.space.isDown;
    const body = this.player.body as Phaser.Physics.Arcade.Body;

    if (this.pausedMovement) {
      this.player.setVelocityX(0);
    } else if (left) {
      this.player.setVelocityX(-300);
      this.player.setFlipX(true);
    } else if (right) {
      this.player.setVelocityX(300);
      this.player.setFlipX(false);
    } else {
      this.player.setVelocityX(body.blocked.down ? 0 : body.velocity.x * 0.9);
    }

    if (!this.pausedMovement && jump && body.blocked.down && time - this.lastJumpAt > 150) {
      this.player.setVelocityY(-640);
      this.lastJumpAt = time;
    }

    this.updateNearestBook();
    if (
      this.nearestBookId &&
      this.PhaserLib.Input.Keyboard.JustDown(this.keyE as Phaser.Input.Keyboard.Key)
    ) {
      this.getOpenBook()(this.nearestBookId);
    }
  }

  setMovementPaused(paused: boolean) {
    this.pausedMovement = paused;
  }

  setLibrary(books: Book[], relations: BookRelation[], activeBookId: string | null) {
    this.books = books.map((book) => ({ ...book }));
    this.relations = relations;
    this.activeBookId = activeBookId;
    if (!this.scene.isActive()) return;
    this.renderBooks();
    this.drawRelations();
  }

  private createTextures() {
    const g = this.make.graphics({ x: 0, y: 0 }, false);
    g.fillStyle(0xbdeaff);
    g.fillRect(8, 0, 10, 8);
    g.fillStyle(0x0f172a);
    g.fillRect(5, 8, 18, 24);
    g.fillStyle(0x8b5cf6);
    g.fillRect(8, 10, 12, 18);
    g.fillStyle(0x67e8f9);
    g.fillRect(2, 13, 5, 13);
    g.fillRect(22, 13, 5, 13);
    g.fillStyle(0x020617);
    g.fillRect(7, 32, 6, 16);
    g.fillRect(16, 32, 6, 16);
    g.fillStyle(0xf8fafc);
    g.fillRect(10, 3, 2, 2);
    g.fillRect(15, 3, 2, 2);
    g.generateTexture("player", 29, 48);
    g.destroy();
  }

  private createDungeon() {
    this.add.rectangle(1600, 560, 3200, 1120, 0x040713).setDepth(-30);
    this.add.rectangle(1600, 470, 3200, 320, 0x0b1024, 0.92).setDepth(-29);
    this.add.rectangle(1600, 860, 3200, 520, 0x020617, 1).setDepth(-29);
    this.add.rectangle(1600, 130, 3200, 260, 0x11122b, 0.34).setDepth(-28);
    this.add.rectangle(1600, 632, 3200, 10, 0x334155, 0.62).setDepth(6);
    this.add.rectangle(1600, 650, 3200, 18, 0x0f172a, 0.95).setDepth(5);

    for (let y = 40; y < 1080; y += 42) {
      for (let x = 0; x < 3200; x += 72) {
        const offset = (y / 42) % 2 ? 36 : 0;
        const lower = y > 650;
        this.add.rectangle(x + offset, y, 66, 34, lower ? 0x060b16 : 0x111827, lower ? 0.48 : 0.42)
          .setStrokeStyle(1, lower ? 0x111827 : 0x263449, lower ? 0.42 : 0.38)
          .setDepth(-24);
      }
    }

    for (const x of [180, 650, 1120, 1590, 2060, 2530, 3000]) {
      this.addArchWindow(x, 84);
      this.addStonePillar(x + 190, 112);
    }

    this.platforms = this.physics.add.staticGroup();
    this.addPlatform(1600, 588, 3200, 64, "floor");
    this.addPlatform(540, 506, 520, 28, "walkway");
    this.addPlatform(900, 442, 440, 28, "walkway");
    this.addPlatform(1240, 378, 360, 28, "walkway");
    this.addPlatform(1540, 506, 520, 28, "walkway");
    this.addPlatform(1900, 442, 440, 28, "walkway");
    this.addPlatform(2260, 506, 520, 28, "walkway");
    this.addPlatform(2660, 442, 460, 28, "walkway");

    for (const x of [350, 720, 1080, 1390, 1740, 2100, 2470, 2860]) {
      this.addTorch(x, 338 + ((x / 30) % 54));
    }

    for (const x of [390, 760, 1320, 1700, 2140, 2860]) {
      this.addBookshelf(x, 526);
      this.addBookPile(x + 118, 560);
    }

    this.addCarpet(1600, 610, 3200);
    this.addDeepDungeonFill();
    this.addForegroundRails();
  }

  private addArchWindow(x: number, y: number) {
    this.add.rectangle(x, y + 106, 78, 236, 0x080b18, 0.92).setDepth(-20);
    this.add.circle(x, y, 39, 0x080b18, 0.92).setDepth(-20);
    this.add.rectangle(x, y + 112, 46, 204, 0x030712, 0.9).setDepth(-19);
    this.add.circle(x, y + 8, 23, 0x172040, 0.74).setDepth(-19);
    this.add.rectangle(x, y + 118, 5, 178, 0x334155, 0.28).setDepth(-18);
    this.add.rectangle(x - 32, y + 232, 92, 8, 0x1e293b, 0.72).setDepth(-18);
    this.add.rectangle(x + 28, y + 232, 20, 8, 0x64748b, 0.35).setDepth(-17);
  }

  private addStonePillar(x: number, y: number) {
    this.add.rectangle(x, y + 192, 34, 360, 0x0b1220, 0.8).setDepth(-17);
    this.add.rectangle(x, y + 192, 10, 346, 0x172033, 0.92).setDepth(-16);
    this.add.rectangle(x, y + 6, 60, 20, 0x182033, 0.9).setDepth(-16);
    this.add.rectangle(x, y + 378, 72, 18, 0x182033, 0.9).setDepth(-16);
  }

  private addPlatform(x: number, y: number, width: number, height: number, kind: "floor" | "walkway") {
    const baseColor = kind === "floor" ? 0x182033 : 0x202a3d;
    const edgeColor = kind === "floor" ? 0x64748b : 0x7c8aa3;
    const base = this.add.rectangle(x, y, width, height, baseColor).setDepth(8);
    base.setStrokeStyle(3, edgeColor, 0.92);
    this.platforms?.add(base);

    for (let tileX = x - width / 2 + 18; tileX < x + width / 2; tileX += 36) {
      this.add.rectangle(tileX, y - height / 2 + 4, 30, 6, 0x94a3b8, kind === "floor" ? 0.32 : 0.5).setDepth(9);
      this.add.rectangle(tileX + 5, y + height / 2 - 5, 22, 4, 0x0f172a, 0.78).setDepth(9);
    }

    if (kind === "walkway") {
      this.add.rectangle(x, y - height / 2 - 6, width + 16, 4, 0x67e8f9, 0.22).setDepth(7);
      this.add.rectangle(x, y + height / 2 + 8, width - 28, 7, 0x020617, 0.45).setDepth(7);
    }
  }

  private addTorch(x: number, y: number) {
    this.add.circle(x, y, 46, 0xf97316, 0.12).setDepth(-8);
    this.add.circle(x, y, 24, 0xfbbf24, 0.2).setDepth(-7);
    this.add.rectangle(x, y + 20, 32, 8, 0x3f1d14, 0.92).setDepth(12);
    this.add.rectangle(x, y + 15, 8, 30, 0x7c2d12).setDepth(12);
    this.add.rectangle(x, y + 2, 18, 6, 0x451a03).setDepth(13);
    this.add.rectangle(x - 2, y - 4, 8, 15, 0xf97316, 0.92).setDepth(14);
    this.add.rectangle(x + 4, y - 9, 8, 12, 0xfef3c7, 0.8).setDepth(15);
  }

  private addBookshelf(x: number, y: number) {
    this.add.rectangle(x, y, 174, 122, 0x130d19, 0.84).setStrokeStyle(3, 0x6b3f2b, 0.64).setDepth(1);
    this.add.rectangle(x, y + 57, 190, 10, 0x0f172a, 0.65).setDepth(1);
    for (let row = 0; row < 3; row += 1) {
      this.add.rectangle(x, y - 38 + row * 36, 142, 5, 0x7c4a2f, 0.68).setDepth(2);
      for (let col = 0; col < 9; col += 1) {
        const color = [0x67e8f9, 0xc084fc, 0xf59e0b, 0x34d399, 0xfb7185][(row + col) % 5];
        const height = 20 + ((row * 7 + col * 3) % 10);
        this.add.rectangle(x - 62 + col * 15, y - 53 + row * 36, 8, height, color, 0.46).setDepth(3);
      }
    }
  }

  private addBookPile(x: number, y: number) {
    const colors = [0x67e8f9, 0xc084fc, 0xfbbf24, 0xfb7185];
    for (let i = 0; i < 5; i += 1) {
      this.add.rectangle(x + i * 11, y - i * 4, 34, 7, colors[i % colors.length], 0.72).setDepth(10 + i);
      this.add.rectangle(x + i * 11 + 10, y - i * 4, 4, 7, 0xf8fafc, 0.36).setDepth(11 + i);
    }
  }

  private addCarpet(x: number, y: number, width: number) {
    this.add.rectangle(x, y, width, 18, 0x2d1028, 0.86).setDepth(10);
    this.add.rectangle(x, y - 7, width, 3, 0xc084fc, 0.42).setDepth(11);
    for (let tileX = x - width / 2 + 42; tileX < x + width / 2; tileX += 84) {
      this.add.rectangle(tileX, y, 28, 10, 0x7c2d12, 0.48).setDepth(11);
    }
  }

  private addDeepDungeonFill() {
    for (let y = 690; y < 1100; y += 58) {
      this.add.rectangle(1600, y, 3200, 2, 0x111827, 0.72).setDepth(-10);
    }
    for (const x of [250, 640, 1030, 1420, 1810, 2200, 2590, 2980]) {
      this.add.rectangle(x, 820, 170, 220, 0x070b14, 0.75).setDepth(-12);
      this.add.rectangle(x, 704, 190, 8, 0x1e293b, 0.55).setDepth(-11);
      this.add.rectangle(x - 62, 820, 7, 190, 0x1e293b, 0.44).setDepth(-11);
      this.add.rectangle(x + 62, 820, 7, 190, 0x1e293b, 0.44).setDepth(-11);
    }
  }

  private addForegroundRails() {
    for (const x of [112, 480, 848, 1216, 1584, 1952, 2320, 2688, 3056]) {
      this.add.rectangle(x, 565, 7, 42, 0x0f172a, 0.7).setDepth(32);
      this.add.rectangle(x, 545, 82, 5, 0x1e293b, 0.58).setDepth(31);
    }
  }

  private createPlayer() {
    this.player = this.physics.add.sprite(120, 500, "player");
    this.player.setCollideWorldBounds(true);
    this.player.setDragX(1400);
    this.player.setMaxVelocity(320, 720);
    this.player.setDepth(50);
    if (this.platforms) {
      this.physics.add.collider(this.player, this.platforms);
    }
    this.cameras.main.startFollow(this.player, true, 0.08, 0.08);
    this.cameras.main.setDeadzone(180, 80);
  }

  private renderBooks() {
    this.bookGroup?.clear(true, true);
    this.bookGroup = this.add.group();

    for (const book of this.books) {
      const isActive = book.id === this.activeBookId;
      const related = this.isRelatedToActive(book.id);
      const dim = Boolean(this.activeBookId && !isActive && !related);
      const color = this.PhaserLib.Display.Color.HexStringToColor(book.glowColor).color;
      const centerY = book.y - 20;
      const glow = this.add.circle(book.x, centerY - 4, isActive ? 44 : related ? 36 : 27, color, dim ? 0.11 : 0.3);
      const outer = this.add.rectangle(book.x, centerY, 30, 40, 0x020617, dim ? 0.5 : 0.95);
      const sprite = this.add.rectangle(book.x, centerY, 22, 34, color, dim ? 0.45 : 0.98);
      const page = this.add.rectangle(book.x + 5, centerY - 1, 4, 25, 0xffffff, dim ? 0.22 : 0.55);
      const gem = this.add.rectangle(book.x - 4, centerY - 11, 6, 6, 0xffffff, dim ? 0.2 : 0.65);
      outer.setStrokeStyle(2, color, dim ? 0.22 : 0.75);
      sprite.setInteractive({ useHandCursor: true });
      sprite.on("pointerdown", () => this.getOpenBook()(book.id));
      glow.setDepth(20);
      outer.setDepth(25);
      sprite.setDepth(26);
      page.setDepth(27);
      gem.setDepth(28);
      this.bookGroup.addMultiple([glow, outer, sprite, page, gem]);
      book.sprite = sprite;
      book.glow = glow;
    }
  }

  private drawRelations() {
    this.relationGraphics?.clear();
    if (!this.activeBookId || !this.relationGraphics) return;

    const active = this.books.find((book) => book.id === this.activeBookId);
    if (!active) return;

    for (const relation of this.relations) {
      if (relation.sourceBookId !== active.id && relation.targetBookId !== active.id) continue;
      const otherId = relation.sourceBookId === active.id ? relation.targetBookId : relation.sourceBookId;
      const other = this.books.find((book) => book.id === otherId);
      if (!other) continue;

      const color = this.PhaserLib.Display.Color.HexStringToColor(other.glowColor).color;
      const width = relation.relationLevel === "strong" ? 6 : relation.relationLevel === "medium" ? 4 : 2;
      const alpha = relation.relationLevel === "strong" ? 0.92 : relation.relationLevel === "medium" ? 0.7 : 0.45;
      this.relationGraphics.lineStyle(width + 12, color, alpha * 0.12);
      this.relationGraphics.beginPath();
      this.relationGraphics.moveTo(active.x, active.y - 24);
      this.relationGraphics.lineTo(other.x, other.y - 24);
      this.relationGraphics.strokePath();
      this.relationGraphics.lineStyle(width, color, alpha);
      this.relationGraphics.beginPath();
      this.relationGraphics.moveTo(active.x, active.y - 24);
      this.relationGraphics.lineTo(other.x, other.y - 24);
      this.relationGraphics.strokePath();
    }
  }

  private updateNearestBook() {
    if (!this.player || !this.prompt) return;

    let nearest: PhaserBook | null = null;
    let nearestDistance = Number.POSITIVE_INFINITY;
    for (const book of this.books) {
      const distance = this.PhaserLib.Math.Distance.Between(this.player.x, this.player.y, book.x, book.y - 20);
      if (distance < 96 && distance < nearestDistance) {
        nearest = book;
        nearestDistance = distance;
      }
    }

    this.nearestBookId = nearest?.id ?? null;
    if (nearest) {
      this.prompt.setPosition(nearest.x - 48, nearest.y - 92).setVisible(true);
    } else {
      this.prompt.setVisible(false);
    }
  }

  private isRelatedToActive(bookId: string) {
    if (!this.activeBookId) return false;
    return this.relations.some(
      (relation) =>
        (relation.sourceBookId === this.activeBookId && relation.targetBookId === bookId) ||
        (relation.targetBookId === this.activeBookId && relation.sourceBookId === bookId)
    );
  }
}
