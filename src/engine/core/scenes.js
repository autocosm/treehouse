// Scene stack: title, play, pause, level complete... Each scene is a plain object with
// optional enter(ctx, params), exit(), update(dt), render(alpha). The top scene updates;
// scenes below it still render when the top one sets `overlay: true` (pause menu).

export function createScenes(ctx) {
  const registry = new Map();
  const stack = [];
  return {
    register(name, scene) { registry.set(name, scene); },
    /** Replace the whole stack with one scene. */
    go(name, params) { while (stack.length) stack.pop().exit?.(); push(name, params); },
    push: (name, params) => push(name, params),
    pop() { stack.pop()?.exit?.(); },
    top: () => stack[stack.length - 1],
    update(dt) { stack[stack.length - 1]?.update?.(dt); },
    render(alpha) {
      let i = stack.length - 1;
      while (i > 0 && stack[i].overlay) i--;
      for (; i < stack.length; i++) stack[i].render?.(alpha);
    },
  };
  function push(name, params) {
    const s = registry.get(name);
    if (!s) throw new Error(`Unknown scene: ${name}`);
    stack.push(s);
    s.enter?.(ctx, params);
  }
}
