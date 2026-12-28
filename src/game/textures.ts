import * as THREE from 'three';

export interface ProceduralTextureSet {
  mudWallMap: THREE.CanvasTexture;
  mudWallBump: THREE.CanvasTexture;
  khaprailRoofMap: THREE.CanvasTexture;
  khaprailRoofBump: THREE.CanvasTexture;
  sirpurBrickMap: THREE.CanvasTexture;
  sirpurBrickBump: THREE.CanvasTexture;
  paddySoilMap: THREE.CanvasTexture;
  asphaltMap: THREE.CanvasTexture;
  dirtRoadMap: THREE.CanvasTexture;
  waterfallMap: THREE.CanvasTexture;
  contactShadowMap: THREE.CanvasTexture;
  terrainMap: THREE.CanvasTexture;
  barkMap: THREE.CanvasTexture;
  dispose: () => void;
}

function seededRand(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  isColor: boolean,
  anisotropy: number,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

function makeMudWall(): { color: HTMLCanvasElement; bump: HTMLCanvasElement } {
  const size = 256;
  const rand = seededRand(101);
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d')!;
  const b = document.createElement('canvas');
  b.width = b.height = size;
  const bctx = b.getContext('2d')!;

  // Traditional Chhattisgarh warm chuna lime & ochre mud base
  const grad = ctx.createLinearGradient(0, 0, 0, size);
  grad.addColorStop(0, '#e3d5bd');
  grad.addColorStop(0.68, '#d4bf9d');
  grad.addColorStop(0.7, '#9e472b'); // Red terracotta dado band
  grad.addColorStop(1, '#78341f');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, size, size);

  // Subtle organic plaster trowel noise
  for (let i = 0; i < 1600; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 1 + rand() * 5;
    const alpha = 0.04 + rand() * 0.08;
    ctx.fillStyle = rand() > 0.5 ? `rgba(255,248,232,${alpha})` : `rgba(110,75,45,${alpha})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();

    const bv = Math.floor(110 + rand() * 40);
    bctx.fillStyle = `rgb(${bv},${bv},${bv})`;
    bctx.fillRect(x, y, r, r * 0.6);
  }

  // Subtle traditional white geometric border line above the terracotta plinth
  ctx.strokeStyle = 'rgba(248, 242, 228, 0.72)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let x = 0; x <= size; x += 16) {
    ctx.lineTo(x, size * 0.69 - 5);
    ctx.lineTo(x + 8, size * 0.69 - 11);
  }
  ctx.stroke();

  return { color: c, bump: b };
}

function makeKhaprailRoof(): { color: HTMLCanvasElement; bump: HTMLCanvasElement } {
  const size = 256;
  const rand = seededRand(202);
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d')!;
  const b = document.createElement('canvas');
  b.width = b.height = size;
  const bctx = b.getContext('2d')!;

  ctx.fillStyle = '#73311e';
  ctx.fillRect(0, 0, size, size);
  bctx.fillStyle = '#404040';
  bctx.fillRect(0, 0, size, size);

  const cols = 10;
  const rows = 10;
  const cw = size / cols;
  const rh = size / rows;
  for (let r = 0; r < rows; r++) {
    for (let col = 0; col < cols; col++) {
      const x = col * cw;
      const y = r * rh;
      const shift = Math.floor((rand() - 0.5) * 26);
      const R = Math.min(200, Math.max(100, 148 + shift));
      const G = Math.min(120, Math.max(45, 68 + Math.floor(shift * 0.5)));
      const B = Math.min(90, Math.max(28, 42 + Math.floor(shift * 0.3)));

      const tg = ctx.createLinearGradient(x, y, x + cw, y);
      tg.addColorStop(0, `rgb(${R - 30},${G - 18},${B - 12})`);
      tg.addColorStop(0.45, `rgb(${R + 18},${G + 12},${B + 6})`);
      tg.addColorStop(1, `rgb(${R - 25},${G - 16},${B - 10})`);
      ctx.fillStyle = tg;
      ctx.fillRect(x + 1, y + 1, cw - 2, rh - 1.5);

      // Weathering dark moss streak on some tiles
      if (rand() > 0.72) {
        ctx.fillStyle = 'rgba(42,36,24,0.28)';
        ctx.fillRect(x + 2, y + 1, cw - 4, rh * 0.45);
      }

      const bg = bctx.createLinearGradient(x, y, x + cw, y);
      bg.addColorStop(0, '#2a2a2a');
      bg.addColorStop(0.5, '#eaeaea');
      bg.addColorStop(1, '#262626');
      bctx.fillStyle = bg;
      bctx.fillRect(x + 1, y + 1, cw - 2, rh - 1);
    }
  }
  return { color: c, bump: b };
}

function makeSirpurBrick(): { color: HTMLCanvasElement; bump: HTMLCanvasElement } {
  const size = 256;
  const rand = seededRand(303);
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d')!;
  const b = document.createElement('canvas');
  b.width = b.height = size;
  const bctx = b.getContext('2d')!;

  ctx.fillStyle = '#5c3424';
  ctx.fillRect(0, 0, size, size);
  bctx.fillStyle = '#333333';
  bctx.fillRect(0, 0, size, size);

  const rows = 14;
  const rh = size / rows;
  const cols = 6;
  const cw = size / cols;
  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (cw * 0.5);
    for (let col = -1; col <= cols; col++) {
      const x = col * cw + offset;
      const y = r * rh;
      const d = Math.floor((rand() - 0.5) * 32);
      ctx.fillStyle = `rgb(${156 + d},${78 + Math.floor(d * 0.5)},${50 + Math.floor(d * 0.35)})`;
      ctx.fillRect(x + 1.5, y + 1.5, cw - 3, rh - 3);
      const bv = Math.floor(165 + rand() * 50);
      bctx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bctx.fillRect(x + 1.5, y + 1.5, cw - 3, rh - 3);
    }
  }
  // Carved horizontal temple molding
  ctx.fillStyle = 'rgba(42,20,12,0.4)';
  ctx.fillRect(0, size * 0.48, size, 6);
  ctx.fillRect(0, size * 0.82, size, 8);
  return { color: c, bump: b };
}

function makePaddySoil(): HTMLCanvasElement {
  const size = 256;
  const rand = seededRand(404);
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#4e3b24';
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 1800; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const s = 1 + rand() * 4;
    ctx.fillStyle = rand() > 0.45 ? 'rgba(92,70,42,0.35)' : 'rgba(42,58,34,0.28)';
    ctx.fillRect(x, y, s, s);
  }
  return c;
}

function makeAsphalt(): HTMLCanvasElement {
  const size = 256;
  const rand = seededRand(505);
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#3b3d3e';
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 3600; i++) {
    const v = 42 + Math.floor(rand() * 40);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(rand() * size, rand() * size, 2, 2);
  }
  return c;
}

function makeDirtRoad(): HTMLCanvasElement {
  const size = 256;
  const rand = seededRand(606);
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d')!;
  // Authentic red-laterite Chhattisgarh village dirt track
  ctx.fillStyle = '#8b583c';
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 2600; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const s = 1 + rand() * 5;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(164,108,74,0.28)' : 'rgba(92,54,32,0.32)';
    ctx.fillRect(x, y, s, s);
  }
  return c;
}

function makeWaterfallTex(): HTMLCanvasElement {
  const size = 256;
  const rand = seededRand(707);
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 0, size);
  grad.addColorStop(0, 'rgba(235,248,255,0.92)');
  grad.addColorStop(0.5, 'rgba(165,218,236,0.78)');
  grad.addColorStop(1, 'rgba(240,250,255,0.95)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 160; i++) {
    const x = rand() * size;
    const w = 1 + rand() * 5;
    const alpha = 0.25 + rand() * 0.55;
    ctx.fillStyle = `rgba(255,255,255,${alpha})`;
    ctx.fillRect(x, 0, w, size);
  }
  return c;
}

function makeContactShadow(): HTMLCanvasElement {
  const size = 128;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, size * 0.08, size / 2, size / 2, size * 0.48);
  grad.addColorStop(0, 'rgba(18,16,12,0.58)');
  grad.addColorStop(0.55, 'rgba(18,16,12,0.22)');
  grad.addColorStop(1, 'rgba(18,16,12,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  return c;
}

function makeTerrainDetail(): HTMLCanvasElement {
  const size = 256;
  const rand = seededRand(808);
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#cfcfcf';
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 4200; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const s = 1 + rand() * 3.5;
    const v = 165 + Math.floor((rand() - 0.5) * 68);
    ctx.fillStyle = `rgb(${v},${v},${Math.max(120, v - 8)})`;
    ctx.fillRect(x, y, s, s * 0.8);
  }
  return c;
}

function makeBark(): HTMLCanvasElement {
  const size = 128;
  const rand = seededRand(909);
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#4e3b2b';
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 400; i++) {
    const x = rand() * size;
    const y = rand() * size;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(40,28,18,0.45)' : 'rgba(110,85,58,0.3)';
    ctx.fillRect(x, y, 2 + rand() * 2, 8 + rand() * 14);
  }
  return c;
}

export function createProceduralTextures(renderer: THREE.WebGLRenderer): ProceduralTextureSet {
  const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const mud = makeMudWall();
  const roof = makeKhaprailRoof();
  const brick = makeSirpurBrick();

  const mudWallMap = finalizeTexture(mud.color, true, maxAniso, 2, 1);
  const mudWallBump = finalizeTexture(mud.bump, false, maxAniso, 2, 1);
  const khaprailRoofMap = finalizeTexture(roof.color, true, maxAniso, 3, 2);
  const khaprailRoofBump = finalizeTexture(roof.bump, false, maxAniso, 3, 2);
  const sirpurBrickMap = finalizeTexture(brick.color, true, maxAniso, 2, 3);
  const sirpurBrickBump = finalizeTexture(brick.bump, false, maxAniso, 2, 3);
  const paddySoilMap = finalizeTexture(makePaddySoil(), true, maxAniso, 2, 2);
  const asphaltMap = finalizeTexture(makeAsphalt(), true, maxAniso, 1, 4);
  const dirtRoadMap = finalizeTexture(makeDirtRoad(), true, maxAniso, 2, 4);
  const waterfallMap = finalizeTexture(makeWaterfallTex(), true, maxAniso, 3, 1);
  const terrainMap = finalizeTexture(makeTerrainDetail(), true, maxAniso, 28, 28);
  const barkMap = finalizeTexture(makeBark(), true, maxAniso, 1, 2);

  const contactShadowMap = new THREE.CanvasTexture(makeContactShadow());
  contactShadowMap.colorSpace = THREE.SRGBColorSpace;

  return {
    mudWallMap,
    mudWallBump,
    khaprailRoofMap,
    khaprailRoofBump,
    sirpurBrickMap,
    sirpurBrickBump,
    paddySoilMap,
    asphaltMap,
    dirtRoadMap,
    waterfallMap,
    contactShadowMap,
    terrainMap,
    barkMap,
    dispose: () => {
      mudWallMap.dispose();
      mudWallBump.dispose();
      khaprailRoofMap.dispose();
      khaprailRoofBump.dispose();
      sirpurBrickMap.dispose();
      sirpurBrickBump.dispose();
      paddySoilMap.dispose();
      asphaltMap.dispose();
      dirtRoadMap.dispose();
      waterfallMap.dispose();
      contactShadowMap.dispose();
      terrainMap.dispose();
      barkMap.dispose();
    },
  };
}
