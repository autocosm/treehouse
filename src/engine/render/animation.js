// Animation player: advances by frame durations in ms, loop or hold-last, and reports frame events
// (for example footsteps) for audio and particles. DOM-free. Milestone: M7.

/**
 * @param {{anim(name: string): {loop: boolean, frames: {ms: number, event?: string|null}[]}}} atlas
 * @param {string} initial
 * @returns {{play(name: string, restart?: boolean): void, update(dt: number): string[], frame(): object,
 *   readonly name: string, readonly index: number, readonly done: boolean, speed: number}}
 */
export function createAnimator(atlas, initial) {
  let name = initial, clip = atlas.anim(initial), index = 0, t = 0, done = false;
  const api = {
    speed: 1,
    /** Switch clip; a no-op if it is already playing unless `restart`. */
    play(next, restart = false) {
      if (next === name && !restart) return;
      name = next; clip = atlas.anim(next); index = 0; t = 0; done = false;
    },
    /** Advance by dt seconds. Returns the events of every frame entered. */
    update(dt) {
      const events = [];
      if (done) return events;
      t += dt * 1000 * api.speed;
      for (let guard = 0; guard < 64 && t >= clip.frames[index].ms; guard++) {
        t -= clip.frames[index].ms;
        if (index + 1 < clip.frames.length) index++;
        else if (clip.loop) index = 0;
        else { done = true; t = 0; break; }
        if (clip.frames[index].event) events.push(clip.frames[index].event);
      }
      return events;
    },
    frame: () => clip.frames[index],
    get name() { return name; },
    get index() { return index; },
    get done() { return done; },
  };
  return api;
}
