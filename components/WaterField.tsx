/**
 * Shared water surface.
 *
 * - WaterCursor (WebGL) feeds it pointer input, steps it, and uploads it as a texture.
 * - WaterReflectionText samples it per word so the text warps with the same ripples.
 *
 * Coordinates for all public methods are viewport pixels (clientX / clientY).
 */

export const GRID_H = 96; // wave grid rows; columns follow screen aspect
export const BRUSH = 6; // brush radius in grid cells
export const GRAD_SCALE = 1.6; // slope scale when encoding into the texture

const DAMPING = 0.988;
const STEP = 1 / 60;
const SLEEP_BELOW = 0.002;

/* ---------- JS port of the shader's ambient noise ---------- */
const fract = (x: number) => x - Math.floor(x);

function hash21(px: number, py: number) {
  let x = fract(px * 123.34);
  let y = fract(py * 456.21);
  const d = x * (x + 45.32) + y * (y + 45.32);
  x += d;
  y += d;
  return fract(x * y);
}

function noise(px: number, py: number) {
  const ix = Math.floor(px);
  const iy = Math.floor(py);
  const fx = px - ix;
  const fy = py - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const a = hash21(ix, iy);
  const b = hash21(ix + 1, iy);
  const c = hash21(ix, iy + 1);
  const d = hash21(ix + 1, iy + 1);
  const m1 = a + (b - a) * ux;
  const m2 = c + (d - c) * ux;
  return m1 + (m2 - m1) * uy;
}

// Mirrors waterSurface() in the fragment shader (without the wake offset)
function surface(ax: number, ay: number, t: number) {
  const px = ax * 4.8;
  const py = ay * 4.8;
  const n1 = noise(px + t * 0.12, py - t * 0.08);
  const n2 = noise(px * 1.85 - t * 0.09 + n1 * 1.15, py * 1.85 - t * 0.13 + n1 * 1.15);
  const n3 = noise(px * 3.2 - t * 0.14 - n2 * 0.65, py * 3.2 - t * 0.06 - n2 * 0.65);
  return n1 * 0.45 + n2 * 0.35 + n3 * 0.2;
}

export interface WaterSample {
  h: number; // height
  sx: number; // slope toward screen-right
  sy: number; // slope toward screen-down
}

class WaterField {
  gridW = 0;
  cur = new Float32Array(0);
  prev = new Float32Array(0);
  viewW = 0;
  viewH = 0;

  private settled = true;
  private dirty = true;
  private acc = 0;
  private t0 = -1;

  /** True while the cursor ripples are still moving. */
  get active() {
    return !this.settled;
  }

  /** Shared clock so the shader and the text stay in phase. */
  time() {
    if (this.t0 < 0) this.t0 = performance.now();
    return (performance.now() - this.t0) * 0.001;
  }

  /** Returns true if the grid was rebuilt (texture must be recreated). */
  resize(viewW: number, viewH: number) {
    this.viewW = viewW;
    this.viewH = viewH;
    const w = Math.max(16, Math.round(GRID_H * (viewW / Math.max(viewH, 1))));
    if (w === this.gridW) return false;
    this.gridW = w;
    this.cur = new Float32Array(w * GRID_H);
    this.prev = new Float32Array(w * GRID_H);
    this.settled = true;
    this.dirty = true;
    return true;
  }

  reset() {
    this.gridW = 0;
    this.cur = new Float32Array(0);
    this.prev = new Float32Array(0);
    this.settled = true;
    this.dirty = true;
    this.acc = 0;
  }

  markDirty() {
    this.dirty = true;
  }

  /** True once after any change that needs a texture upload. */
  consumeDirty() {
    const d = this.dirty || !this.settled;
    this.dirty = false;
    return d;
  }

  toGrid(clientX: number, clientY: number) {
    return {
      gx: (clientX / (this.viewW || 1)) * this.gridW,
      gy: ((this.viewH - clientY) / (this.viewH || 1)) * GRID_H,
    };
  }

  stampGrid(gx: number, gy: number, amount: number) {
    const W = this.gridW;
    const H = GRID_H;
    if (!W) return;
    const cx = Math.round(gx);
    const cy = Math.round(gy);
    for (let y = -BRUSH; y <= BRUSH; y++) {
      for (let x = -BRUSH; x <= BRUSH; x++) {
        const px = cx + x;
        const py = cy + y;
        if (px < 1 || px >= W - 1 || py < 1 || py >= H - 1) continue;
        const dist = Math.hypot(x, y);
        if (dist > BRUSH) continue;
        const falloff = 0.5 * (1 + Math.cos((Math.PI * dist) / BRUSH));
        const idx = py * W + px;
        this.cur[idx] = Math.max(-1, Math.min(1, this.cur[idx] + amount * falloff));
      }
    }
    this.settled = false;
    this.dirty = true;
  }

  /** Advance the simulation on a fixed 60Hz step. */
  update(dt: number) {
    this.acc += dt;
    let steps = 0;
    while (this.acc >= STEP && steps < 4) {
      if (!this.settled) this.step();
      this.acc -= STEP;
      steps++;
    }
    if (this.acc >= STEP) this.acc = 0;
  }

  private step() {
    const W = this.gridW;
    const H = GRID_H;
    const cur = this.cur;
    const prev = this.prev;
    let maxAbs = 0;
    for (let y = 1; y < H - 1; y++) {
      for (let x = 1; x < W - 1; x++) {
        const i = y * W + x;
        const n =
          ((cur[i - 1] + cur[i + 1] + cur[i - W] + cur[i + W]) * 0.5 - prev[i]) *
          DAMPING;
        prev[i] = n;
        const a = n < 0 ? -n : n;
        if (a > maxAbs) maxAbs = a;
      }
    }
    this.cur = prev;
    this.prev = cur;

    if (maxAbs < SLEEP_BELOW) {
      this.cur.fill(0);
      this.prev.fill(0);
      this.settled = true;
      this.dirty = true;
    }
  }

  private heightAt(gx: number, gy: number) {
    const W = this.gridW;
    const x = Math.max(0, Math.min(W - 1.001, gx));
    const y = Math.max(0, Math.min(GRID_H - 1.001, gy));
    const x0 = x | 0;
    const y0 = y | 0;
    const fx = x - x0;
    const fy = y - y0;
    const i = y0 * W + x0;
    const c = this.cur;
    const a = c[i] + (c[i + 1] - c[i]) * fx;
    const b = c[i + W] + (c[i + W + 1] - c[i + W]) * fx;
    return a + (b - a) * fy;
  }

  /** Height + slope of the cursor-made ripples at a screen position. Slope is per grid cell. */
  sampleWake(x: number, y: number, out: WaterSample) {
    if (!this.gridW || this.settled || !this.viewW) {
      out.h = 0;
      out.sx = 0;
      out.sy = 0;
      return;
    }
    const { gx, gy } = this.toGrid(x, y);
    out.h = this.heightAt(gx, gy);
    out.sx = (this.heightAt(gx + 1, gy) - this.heightAt(gx - 1, gy)) * 0.5;
    // grid y points up the screen, so flip for screen-space "down"
    out.sy = -(this.heightAt(gx, gy + 1) - this.heightAt(gx, gy - 1)) * 0.5;
  }

  /** Height + slope of the ambient water pattern (same noise as the shader). */
  sampleAmbient(x: number, y: number, t: number, out: WaterSample) {
    if (!this.viewW) {
      out.h = 0.5;
      out.sx = 0;
      out.sy = 0;
      return;
    }
    const aspect = this.viewW / this.viewH;
    const ax = (x / this.viewW) * aspect;
    const ay = 1 - y / this.viewH;
    const e = 3 / this.viewH; // 3px, same as the shader's finite difference

    const h = surface(ax, ay, t);
    out.h = h;
    out.sx = surface(ax + e, ay, t) - h;
    out.sy = -(surface(ax, ay + e, t) - h);
  }
}

export const waterField = new WaterField();