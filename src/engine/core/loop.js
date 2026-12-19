// Fixed-step game loop with an accumulator and render interpolation.
// update() always runs at 60 Hz whatever the display rate; render() gets alpha in [0,1)
// for blending the last two states.

import { STEP } from './time.js';

const MAX_FRAME = 0.25; // seconds; clamp long stalls (tab switch) so we don't spiral

export class Loop {
  /**
   * @param {{time: ReturnType<import('./time.js').createTime>, update: (dt: number) => void, render: (alpha: number) => void, whilePaused?: () => void, onFrameStats?: (s: {updateMs: number, renderMs: number, steps: number}) => void}} opts
   */
  constructor({ time, update, render, whilePaused, onFrameStats }) {
    this.time = time;
    this.update = update;
    this.render = render;
    this.whilePaused = whilePaused; // runs once per display frame while paused (unpause, frame step)
    this.onFrameStats = onFrameStats;
    this.acc = 0;
    this.last = 0;
    this.running = false;
    this._tick = this._tick.bind(this);
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.last = performance.now();
    requestAnimationFrame(this._tick);
  }

  stop() { this.running = false; }

  /** Run n steps immediately (tests, deterministic capture). */
  stepN(n) { for (let i = 0; i < n; i++) this._step(); }

  _step() {
    this.update(STEP);
    this.time.frame++;
    this.time.t += STEP;
  }

  _tick(now) {
    if (!this.running) return;
    const time = this.time;
    const real = Math.min((now - this.last) / 1000, MAX_FRAME);
    this.last = now;
    const t0 = performance.now();
    let steps = 0;
    if (!time.paused) {
      this.acc += real * time.scale;
      while (this.acc >= STEP) { this._step(); this.acc -= STEP; steps++; }
    } else {
      this.whilePaused?.();
    }
    if (time.paused && time.stepOnce) {
      this._step(); steps = 1; time.stepOnce = false;
    }
    const t1 = performance.now();
    this.render(time.paused ? 0 : this.acc / STEP);
    const t2 = performance.now();
    this.onFrameStats?.({ updateMs: t1 - t0, renderMs: t2 - t1, steps });
    requestAnimationFrame(this._tick);
  }
}
