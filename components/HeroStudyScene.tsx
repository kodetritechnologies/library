"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

interface AnimatedItem {
  obj: THREE.Object3D;
  targetPos: THREE.Vector3;
  startPos: THREE.Vector3;
  targetRot: THREE.Euler;
  startRot: THREE.Euler;
  delay: number;
  duration: number;
  arcHeight?: number;
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

function createWoodTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d")!;

  const grad = ctx.createLinearGradient(0, 0, 512, 0);
  grad.addColorStop(0, "#6d462b");
  grad.addColorStop(0.5, "#7c5233");
  grad.addColorStop(1, "#633e25");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Realistic organic wood grain streaks
  for (let i = 0; i < 240; i++) {
    const y = Math.random() * 512;
    const h = 1 + Math.random() * 3.5;
    const alpha = 0.04 + Math.random() * 0.1;
    ctx.fillStyle =
      Math.random() > 0.35
        ? `rgba(42, 22, 10, ${alpha})`
        : `rgba(165, 118, 76, ${alpha * 0.8})`;
    ctx.beginPath();
    ctx.moveTo(0, y);
    const wave = 4 + Math.random() * 10;
    for (let x = 0; x <= 512; x += 64) {
      ctx.lineTo(x, y + Math.sin(x * 0.012 + i) * wave * 0.35);
    }
    ctx.lineTo(512, y + h);
    ctx.lineTo(0, y + h);
    ctx.closePath();
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1.2, 1);
  return tex;
}

function createLeatherTexture(baseHex: string, grainStrength = 0.07): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 3500; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const r = 0.6 + Math.random() * 1.4;
    ctx.fillStyle =
      Math.random() > 0.5
        ? `rgba(255,255,255,${Math.random() * grainStrength * 0.6})`
        : `rgba(0,0,0,${Math.random() * grainStrength})`;
    ctx.fillRect(x, y, r, r);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSpineTexture(baseHex: string, title: string, accentHex = "#d8a848"): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 512, 128);

  // Leather grain
  for (let i = 0; i < 1200; i++) {
    ctx.fillStyle =
      Math.random() > 0.5 ? "rgba(255,255,255,0.035)" : "rgba(0,0,0,0.06)";
    ctx.fillRect(Math.random() * 512, Math.random() * 128, 2, 2);
  }

  // Embossed gold bands
  ctx.fillStyle = accentHex;
  ctx.fillRect(58, 0, 8, 128);
  ctx.fillRect(72, 0, 3, 128);
  ctx.fillRect(436, 0, 3, 128);
  ctx.fillRect(446, 0, 8, 128);

  // Gold title lettering
  ctx.fillStyle = accentHex;
  ctx.font = "700 32px Georgia, serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(title, 256, 66);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createPageEdgeTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#f2ead9";
  ctx.fillRect(0, 0, 256, 128);
  for (let y = 0; y < 128; y += 3) {
    ctx.fillStyle =
      y % 6 === 0 ? "rgba(120, 95, 65, 0.14)" : "rgba(255, 255, 255, 0.35)";
    ctx.fillRect(0, y, 256, 1);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createOpenPageTexture(isLeft: boolean): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 640;
  const ctx = canvas.getContext("2d")!;

  const grad = ctx.createLinearGradient(isLeft ? 512 : 0, 0, isLeft ? 0 : 512, 0);
  grad.addColorStop(0, "#e5dac5");
  grad.addColorStop(0.14, "#f9f3e7");
  grad.addColorStop(1, "#f3ebdc");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 640);

  // Subtle chapter header
  ctx.fillStyle = "#7a1626";
  ctx.fillRect(62, 74, isLeft ? 180 : 120, 8);
  ctx.fillStyle = "#c9bfb0";
  ctx.fillRect(62, 92, 260, 4);

  // Realistic printed lines
  ctx.fillStyle = "#9b9080";
  for (let i = 0; i < 16; i++) {
    const y = 138 + i * 24;
    if (i === 7) continue;
    const w = 310 + ((i * 53) % 72) - (i === 6 || i === 15 ? 110 : 0);
    ctx.fillRect(62, y, w, 6);
  }

  // Soft yellow highlighter mark
  ctx.fillStyle = "rgba(212, 155, 39, 0.24)";
  ctx.fillRect(60, 232, 270, 14);
  ctx.fillRect(60, 398, 220, 14);

  // Page number
  ctx.fillStyle = "#8a7e70";
  ctx.font = "600 18px Georgia, serif";
  ctx.textAlign = "center";
  ctx.fillText(isLeft ? "142" : "143", 256, 592);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createPlasterWallTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d")!;
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, "#f5efe5");
  grad.addColorStop(1, "#ebe2d3");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 4000; i++) {
    ctx.fillStyle =
      Math.random() > 0.5 ? "rgba(255,255,255,0.08)" : "rgba(120,95,70,0.04)";
    ctx.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createBook(
  width: number,
  height: number,
  depth: number,
  coverHex: string,
  title: string,
  pageEdgeTex: THREE.CanvasTexture,
  accentHex = "#d8a848"
): THREE.Group {
  const book = new THREE.Group();
  const coverTex = createLeatherTexture(coverHex, 0.085);
  const spineTex = createSpineTexture(coverHex, title, accentHex);

  const coverMat = new THREE.MeshStandardMaterial({
    map: coverTex,
    roughness: 0.62,
    metalness: 0.06,
  });
  const spineMat = new THREE.MeshStandardMaterial({
    map: spineTex,
    roughness: 0.55,
    metalness: 0.14,
  });
  const pagesMat = new THREE.MeshStandardMaterial({
    map: pageEdgeTex,
    roughness: 0.92,
    metalness: 0,
  });

  const coverT = Math.max(0.032, height * 0.15);

  const topCover = new THREE.Mesh(
    new RoundedBoxGeometry(width, coverT, depth, 2, 0.014),
    coverMat
  );
  topCover.position.y = height / 2 - coverT / 2;
  topCover.castShadow = true;
  topCover.receiveShadow = true;
  book.add(topCover);

  const bottomCover = new THREE.Mesh(
    new RoundedBoxGeometry(width, coverT, depth, 2, 0.014),
    coverMat
  );
  bottomCover.position.y = -height / 2 + coverT / 2;
  bottomCover.castShadow = true;
  bottomCover.receiveShadow = true;
  book.add(bottomCover);

  // Curved-feel spine with embossed title facing front-left
  const spine = new THREE.Mesh(
    new RoundedBoxGeometry(coverT * 1.25, height, depth, 3, 0.02),
    spineMat
  );
  spine.position.x = -width / 2 + coverT * 0.55;
  spine.castShadow = true;
  spine.receiveShadow = true;
  book.add(spine);

  // Inner realistic stacked page block
  const pages = new THREE.Mesh(
    new THREE.BoxGeometry(width - coverT * 1.5, height - coverT * 2, depth - 0.09),
    pagesMat
  );
  pages.position.x = coverT * 0.3;
  pages.castShadow = true;
  pages.receiveShadow = true;
  book.add(pages);

  return book;
}

function createOpenBook(pageEdgeTex: THREE.CanvasTexture): THREE.Group {
  const group = new THREE.Group();

  const coverTex = createLeatherTexture("#6c1321", 0.09);
  const coverMat = new THREE.MeshStandardMaterial({
    map: coverTex,
    roughness: 0.58,
    metalness: 0.08,
  });
  const leftPageTex = createOpenPageTexture(true);
  const rightPageTex = createOpenPageTexture(false);
  const pageSideMat = new THREE.MeshStandardMaterial({
    map: pageEdgeTex,
    roughness: 0.94,
  });

  const cover = new THREE.Mesh(
    new RoundedBoxGeometry(1.5, 0.04, 1.02, 2, 0.012),
    coverMat
  );
  cover.castShadow = true;
  cover.receiveShadow = true;
  group.add(cover);

  // Curved-arch left & right page blocks
  const leftGeo = new THREE.BoxGeometry(0.69, 0.06, 0.92);
  const leftMats = [
    pageSideMat,
    pageSideMat,
    new THREE.MeshStandardMaterial({ map: leftPageTex, roughness: 0.92 }),
    pageSideMat,
    pageSideMat,
    pageSideMat,
  ];
  const leftPage = new THREE.Mesh(leftGeo, leftMats);
  leftPage.position.set(-0.355, 0.05, 0);
  leftPage.rotation.z = -0.055;
  leftPage.castShadow = true;
  leftPage.receiveShadow = true;
  group.add(leftPage);

  const rightMats = [
    pageSideMat,
    pageSideMat,
    new THREE.MeshStandardMaterial({ map: rightPageTex, roughness: 0.92 }),
    pageSideMat,
    pageSideMat,
    pageSideMat,
  ];
  const rightPage = new THREE.Mesh(leftGeo, rightMats);
  rightPage.position.set(0.355, 0.05, 0);
  rightPage.rotation.z = 0.055;
  rightPage.castShadow = true;
  rightPage.receiveShadow = true;
  group.add(rightPage);

  // Silk ribbon bookmark
  const bookmark = new THREE.Mesh(
    new THREE.BoxGeometry(0.032, 0.012, 1.12),
    new THREE.MeshStandardMaterial({ color: 0x7a1626, roughness: 0.55 })
  );
  bookmark.position.set(0, 0.062, 0.08);
  group.add(bookmark);

  return group;
}

export default function HeroStudyScene({
  className = "",
}: {
  className?: string;
}) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const width = container.clientWidth || 560;
    const height = container.clientHeight || 420;

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(32, width / height, 0.1, 100);
    camera.position.set(0.45, 2.75, 6.9);
    camera.lookAt(0, 0.52, -0.15);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    container.appendChild(renderer.domElement);

    // Real PBR Studio Environment reflections (makes brass, ceramic, wood look REAL)
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;
    scene.environmentIntensity = 0.55;

    // Grounded lighting
    const hemiLight = new THREE.HemisphereLight(0xfffaf2, 0x826c59, 0.72);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff1db, 1.65);
    keyLight.position.set(4.2, 7.2, 5.4);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(2048, 2048);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 22;
    keyLight.shadow.camera.left = -4.8;
    keyLight.shadow.camera.right = 4.8;
    keyLight.shadow.camera.top = 4.8;
    keyLight.shadow.camera.bottom = -4.8;
    keyLight.shadow.bias = -0.0004;
    keyLight.shadow.radius = 5;
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xe6dfd3, 0.45);
    fillLight.position.set(-5, 2.5, 3);
    scene.add(fillLight);

    // Root rotating group for smooth mouse parallax
    const root = new THREE.Group();
    root.position.y = -0.18;
    scene.add(root);

    // Shared realistic textures
    const woodTex = createWoodTexture();
    const pageEdgeTex = createPageEdgeTexture();
    const wallTex = createPlasterWallTexture();

    // Grounded miniature study corner (floor + subtle plaster backdrop wall)
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(14, 14),
      new THREE.ShadowMaterial({ opacity: 0.16 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -1.04;
    floor.receiveShadow = true;
    root.add(floor);

    const backWall = new THREE.Mesh(
      new RoundedBoxGeometry(6.8, 3.8, 0.12, 2, 0.02),
      new THREE.MeshStandardMaterial({
        map: wallTex,
        roughness: 0.96,
        metalness: 0,
      })
    );
    backWall.position.set(0, 0.86, -2.05);
    backWall.receiveShadow = true;
    root.add(backWall);

    // Wooden baseboard on wall
    const baseboard = new THREE.Mesh(
      new THREE.BoxGeometry(6.8, 0.2, 0.16),
      new THREE.MeshStandardMaterial({ color: 0x5c3d28, roughness: 0.68 })
    );
    baseboard.position.set(0, -0.94, -2.02);
    baseboard.receiveShadow = true;
    root.add(baseboard);

    const animatedItems: AnimatedItem[] = [];
    const register = (
      obj: THREE.Object3D,
      startOffset: THREE.Vector3,
      startRotOffset: THREE.Euler,
      delay: number,
      duration: number,
      arcHeight = 0
    ) => {
      const targetPos = obj.position.clone();
      const targetRot = obj.rotation.clone();
      const startPos = targetPos.clone().add(startOffset);
      const startRot = new THREE.Euler(
        targetRot.x + startRotOffset.x,
        targetRot.y + startRotOffset.y,
        targetRot.z + startRotOffset.z
      );
      if (!prefersReduced) {
        obj.position.copy(startPos);
        obj.rotation.copy(startRot);
      }
      animatedItems.push({
        obj,
        targetPos,
        startPos,
        targetRot,
        startRot,
        delay,
        duration,
        arcHeight,
      });
    };

    // === 1. WALNUT STUDY DESK WITH BEVELED EDGES ===
    const desk = new THREE.Group();
    const walnutMat = new THREE.MeshStandardMaterial({
      map: woodTex,
      roughness: 0.46,
      metalness: 0.05,
    });
    const steelMat = new THREE.MeshStandardMaterial({
      color: 0x26201d,
      roughness: 0.38,
      metalness: 0.72,
    });
    const brassMat = new THREE.MeshStandardMaterial({
      color: 0xd49b27,
      roughness: 0.24,
      metalness: 0.92,
    });

    const tableTopY = 0.26;
    const tableTop = new THREE.Mesh(
      new RoundedBoxGeometry(4.1, 0.14, 2.08, 4, 0.03),
      walnutMat
    );
    tableTop.position.y = tableTopY;
    tableTop.castShadow = true;
    tableTop.receiveShadow = true;
    desk.add(tableTop);

    // Subtle leather desk mat
    const deskMat = new THREE.Mesh(
      new RoundedBoxGeometry(2.3, 0.018, 1.28, 2, 0.008),
      new THREE.MeshStandardMaterial({
        map: createLeatherTexture("#2c2420", 0.06),
        roughness: 0.72,
        metalness: 0.04,
      })
    );
    deskMat.position.set(0.15, tableTopY + 0.075, 0.18);
    deskMat.receiveShadow = true;
    desk.add(deskMat);

    // Front drawer rail with brass handles
    const apron = new THREE.Mesh(
      new RoundedBoxGeometry(3.65, 0.16, 1.62, 2, 0.02),
      new THREE.MeshStandardMaterial({ color: 0x4f321e, roughness: 0.58 })
    );
    apron.position.y = tableTopY - 0.14;
    apron.castShadow = true;
    desk.add(apron);

    for (const hx of [-0.9, 0.9]) {
      const handle = new THREE.Mesh(
        new THREE.CylinderGeometry(0.016, 0.016, 0.28, 12),
        brassMat
      );
      handle.rotation.z = Math.PI / 2;
      handle.position.set(hx, tableTopY - 0.14, 0.84);
      desk.add(handle);
    }

    // Tapered matte steel legs with brass foot caps
    const legGeo = new THREE.CylinderGeometry(0.045, 0.032, 1.28, 16);
    const capGeo = new THREE.CylinderGeometry(0.036, 0.032, 0.11, 16);
    const legCoords: [number, number][] = [
      [-1.78, -0.78],
      [1.78, -0.78],
      [-1.78, 0.78],
      [1.78, 0.78],
    ];
    for (const [lx, lz] of legCoords) {
      const leg = new THREE.Mesh(legGeo, steelMat);
      leg.position.set(lx, -0.4, lz);
      leg.castShadow = true;
      desk.add(leg);

      const cap = new THREE.Mesh(capGeo, brassMat);
      cap.position.set(lx, -0.985, lz);
      desk.add(cap);
    }

    root.add(desk);
    register(
      desk,
      new THREE.Vector3(0, -1.1, 0.5),
      new THREE.Euler(0, -0.14, 0),
      0.06,
      0.85
    );

    // === 2. ERGONOMIC BURGUNDY STUDY CHAIR ===
    const chair = new THREE.Group();
    const velvetMat = new THREE.MeshStandardMaterial({
      map: createLeatherTexture("#7a1626", 0.09),
      roughness: 0.86,
      metalness: 0.02,
    });
    const seat = new THREE.Mesh(
      new RoundedBoxGeometry(1.06, 0.13, 0.94, 4, 0.055),
      velvetMat
    );
    seat.position.y = -0.16;
    seat.castShadow = true;
    seat.receiveShadow = true;
    chair.add(seat);

    const backrest = new THREE.Mesh(
      new RoundedBoxGeometry(1.02, 0.64, 0.11, 4, 0.05),
      velvetMat
    );
    backrest.position.set(0, 0.36, -0.44);
    backrest.rotation.x = -0.09;
    backrest.castShadow = true;
    chair.add(backrest);

    const cLegGeo = new THREE.CylinderGeometry(0.032, 0.024, 0.88, 12);
    for (const [cx, cz] of [
      [-0.4, -0.36],
      [0.4, -0.36],
      [-0.4, 0.36],
      [0.4, 0.36],
    ] as [number, number][]) {
      const leg = new THREE.Mesh(cLegGeo, steelMat);
      leg.position.set(cx, -0.6, cz);
      leg.castShadow = true;
      chair.add(leg);
    }

    chair.position.set(-0.15, 0, -1.24);
    chair.rotation.y = 0.2;
    root.add(chair);
    register(
      chair,
      new THREE.Vector3(-1.3, 0, -1.0),
      new THREE.Euler(0, 0.45, 0),
      0.28,
      0.85
    );

    // === 3. REALISTIC BRASS ARCHITECT LAMP ===
    const lamp = new THREE.Group();
    const lampBase = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.33, 0.08, 36),
      brassMat
    );
    lampBase.position.y = 0.04;
    lampBase.castShadow = true;
    lampBase.receiveShadow = true;
    lamp.add(lampBase);

    const stem1 = new THREE.Mesh(
      new THREE.CylinderGeometry(0.028, 0.034, 0.88, 18),
      brassMat
    );
    stem1.position.set(0.09, 0.48, 0);
    stem1.rotation.z = -0.2;
    stem1.castShadow = true;
    lamp.add(stem1);

    const joint = new THREE.Mesh(new THREE.SphereGeometry(0.055, 20, 20), brassMat);
    joint.position.set(0.18, 0.88, 0);
    lamp.add(joint);

    const stem2 = new THREE.Mesh(
      new THREE.CylinderGeometry(0.024, 0.028, 0.72, 18),
      brassMat
    );
    stem2.position.set(-0.08, 1.04, 0);
    stem2.rotation.z = 1.05;
    stem2.castShadow = true;
    lamp.add(stem2);

    const shade = new THREE.Mesh(
      new THREE.ConeGeometry(0.32, 0.32, 36, 1, true),
      new THREE.MeshStandardMaterial({
        color: 0x1f1916,
        roughness: 0.28,
        metalness: 0.65,
        side: THREE.DoubleSide,
      })
    );
    shade.position.set(-0.38, 1.08, 0);
    shade.rotation.z = 0.28;
    shade.castShadow = true;
    lamp.add(shade);

    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.085, 24, 24),
      new THREE.MeshStandardMaterial({
        color: 0xfff0c8,
        emissive: 0xffc65c,
        emissiveIntensity: prefersReduced ? 2.2 : 0,
      })
    );
    bulb.position.set(-0.36, 0.99, 0);
    lamp.add(bulb);

    const lampLight = new THREE.PointLight(0xffcf78, prefersReduced ? 3.2 : 0, 5.2, 1.5);
    lampLight.position.set(-0.4, 0.86, 0.08);
    lamp.add(lampLight);

    lamp.position.set(1.42, tableTopY + 0.07, -0.35);
    lamp.rotation.y = -0.36;
    root.add(lamp);
    register(
      lamp,
      new THREE.Vector3(0.9, 2.0, -0.3),
      new THREE.Euler(0, 0.55, 0.1),
      0.48,
      0.8,
      0.18
    );

    // === 4. EMBOSSED HARDCOVER BOOKS WITH REAL TITLES ===
    const stackSpecs = [
      { w: 1.22, h: 0.22, d: 0.86, c: "#7a1626", t: "INDIAN POLITY", ry: 0.1, from: new THREE.Vector3(-2.9, 1.8, 0.7), delay: 0.68 },
      { w: 1.12, h: 0.2, d: 0.78, c: "#1d354d", t: "ECONOMY", ry: -0.07, from: new THREE.Vector3(2.6, 2.0, 0.9), delay: 0.84 },
      { w: 1.06, h: 0.21, d: 0.74, c: "#2b4a3e", t: "GEOGRAPHY", ry: 0.16, from: new THREE.Vector3(-2.4, 2.3, -0.8), delay: 1.0 },
      { w: 0.98, h: 0.18, d: 0.7, c: "#5a0e1b", t: "HISTORY", ry: -0.14, from: new THREE.Vector3(2.1, 2.5, -0.6), delay: 1.16 },
      { w: 0.92, h: 0.16, d: 0.66, c: "#d49b27", t: "NOTES", ry: 0.06, from: new THREE.Vector3(-1.7, 2.7, 1.2), delay: 1.32 },
    ];

    let stackY = tableTopY + 0.07;
    for (const spec of stackSpecs) {
      const book = createBook(
        spec.w,
        spec.h,
        spec.d,
        spec.c,
        spec.t,
        pageEdgeTex,
        spec.c === "#d49b27" ? "#2a1b0e" : "#e2b85c"
      );
      book.position.set(-1.26, stackY + spec.h / 2, -0.1);
      book.rotation.set(0, spec.ry, 0);
      root.add(book);
      register(
        book,
        spec.from,
        new THREE.Euler(0.6, 1.05, -0.35),
        spec.delay,
        0.72,
        0.42
      );
      stackY += spec.h;
    }

    // Open study book with real printed layout & highlighter marks
    const openBook = createOpenBook(pageEdgeTex);
    openBook.position.set(0.14, tableTopY + 0.095, 0.28);
    openBook.rotation.y = -0.12;
    root.add(openBook);
    register(
      openBook,
      new THREE.Vector3(0, 2.2, 2.0),
      new THREE.Euler(0.42, -0.75, 0.14),
      1.48,
      0.78,
      0.34
    );

    // === 5. GLOSSY CERAMIC MUG + PEN ===
    const mug = new THREE.Group();
    const mugMat = new THREE.MeshStandardMaterial({
      color: 0x7a1626,
      roughness: 0.18,
      metalness: 0.08,
    });
    const mugBody = new THREE.Mesh(
      new THREE.CylinderGeometry(0.135, 0.122, 0.26, 32),
      mugMat
    );
    mugBody.position.y = 0.13;
    mugBody.castShadow = true;
    mug.add(mugBody);

    const handle = new THREE.Mesh(
      new THREE.TorusGeometry(0.068, 0.019, 14, 24),
      mugMat
    );
    handle.position.set(0.135, 0.13, 0);
    handle.rotation.z = -Math.PI / 2;
    mug.add(handle);

    const coffee = new THREE.Mesh(
      new THREE.CircleGeometry(0.118, 24),
      new THREE.MeshStandardMaterial({ color: 0x2e190d, roughness: 0.12, metalness: 0.1 })
    );
    coffee.rotation.x = -Math.PI / 2;
    coffee.position.y = 0.254;
    mug.add(coffee);

    mug.position.set(1.38, tableTopY + 0.07, 0.56);
    root.add(mug);
    register(
      mug,
      new THREE.Vector3(1.6, 1.4, 1.1),
      new THREE.Euler(0.28, 0.5, 0),
      1.72,
      0.65,
      0.24
    );

    // Brass fountain pen resting beside open book
    const pen = new THREE.Mesh(
      new THREE.CylinderGeometry(0.018, 0.015, 0.62, 16),
      brassMat
    );
    pen.rotation.set(0, 0.42, Math.PI / 2);
    pen.position.set(0.95, tableTopY + 0.105, 0.18);
    pen.castShadow = true;
    root.add(pen);
    register(
      pen,
      new THREE.Vector3(1.2, 1.2, 0.6),
      new THREE.Euler(0.4, 0.8, 0.2),
      1.86,
      0.6,
      0.2
    );

    // Mouse parallax
    const pointer = { x: 0, y: 0 };
    const onPointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    };
    window.addEventListener("pointermove", onPointerMove, { passive: true });

    const ro = new ResizeObserver(() => {
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (!w || !h) return;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    ro.observe(container);

    const startTime = performance.now();
    let rafId = 0;
    const bulbMat = bulb.material as THREE.MeshStandardMaterial;

    const animate = (now: number) => {
      const elapsed = (now - startTime) / 1000;

      if (!prefersReduced) {
        for (const item of animatedItems) {
          const raw = (elapsed - item.delay) / item.duration;
          const clamped = Math.max(0, Math.min(1, raw));
          const eased = easeOutCubic(clamped);

          item.obj.position.lerpVectors(item.startPos, item.targetPos, eased);
          if (item.arcHeight) {
            item.obj.position.y += Math.sin(clamped * Math.PI) * item.arcHeight;
          }
          item.obj.rotation.set(
            THREE.MathUtils.lerp(item.startRot.x, item.targetRot.x, eased),
            THREE.MathUtils.lerp(item.startRot.y, item.targetRot.y, eased),
            THREE.MathUtils.lerp(item.startRot.z, item.targetRot.z, eased)
          );
          item.obj.visible = elapsed >= item.delay - 0.02;
        }

        const lampOnT = Math.max(0, Math.min(1, (elapsed - 1.1) / 0.6));
        const lampEased = easeOutCubic(lampOnT);
        lampLight.intensity = lampEased * 3.2;
        bulbMat.emissiveIntensity = lampEased * 2.2;

        const targetRotY = pointer.x * 0.16 + Math.sin(elapsed * 0.3) * 0.035;
        const targetRotX = pointer.y * 0.06;
        root.rotation.y = THREE.MathUtils.lerp(root.rotation.y, targetRotY, 0.05);
        root.rotation.x = THREE.MathUtils.lerp(root.rotation.x, targetRotX, 0.05);
      }

      renderer.render(scene, camera);
      rafId = requestAnimationFrame(animate);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      window.removeEventListener("pointermove", onPointerMove);
      envRT.dispose();
      pmrem.dispose();
      woodTex.dispose();
      pageEdgeTex.dispose();
      wallTex.dispose();
      scene.traverse((child) => {
        if (child instanceof THREE.Mesh) {
          child.geometry.dispose();
          const mat = child.material;
          if (Array.isArray(mat)) {
            mat.forEach((m) => m.dispose());
          } else {
            mat.dispose();
          }
        }
      });
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className={`hero-3d-canvas ${className}`.trim()}
      aria-label="Photorealistic 3D study desk with embossed hardcover books, walnut wood table, and brass architect lamp"
      role="img"
    />
  );
}
