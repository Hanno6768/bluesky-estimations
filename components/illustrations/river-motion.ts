type Point = { x: number; y: number };
const clamp = (v: number, low: number, high: number) => Math.max(low, Math.min(high, v));
const wrap = (v: number, total: number) => ((v % total) + total) % total;
const translate = (x: number, y: number) => `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0)`;

// The drawing and its moving layers share one coordinate system. Only the visible
// flock is updated. No pointer event causes a React render.
export function animateRiver(scene: HTMLDivElement, direction: -1 | 1) {
  const surface = scene.closest<HTMLElement>(".skyline") ?? scene;
  const sun = scene.querySelector<HTMLElement>(".setting-sun")!;
  const flock = Array.from(scene.querySelectorAll<SVGSVGElement>(".river-bird"), (node, i) => ({
    node,
    wing: node.querySelector("path")!,
    x: Number(node.dataset.position) / 100,
    y: Number(node.dataset.altitude) / 100,
    phase: 1.84 * i,
    speed: 10 + ((i * 17) % 11),
    dx: 0,
    dy: 0,
    vx: 0,
    vy: 0,
  }));
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  let pointer: Point | null = null;
  let paused = false;
  let visible = false,
    frame = 0,
    last = 0,
    time = 0;
  let width = scene.clientWidth,
    height = scene.clientHeight;
  let sx = 0,
    sy = 0;
  let touchTimer: number | undefined;
  function move(e: PointerEvent) {
    if (paused || reduced.matches || !visible) return;
    const rect = scene.getBoundingClientRect();
    pointer = { x: e.clientX - rect.x, y: e.clientY - rect.y };
    if (e.pointerType === "touch") {
      clearTimeout(touchTimer);
      touchTimer = window.setTimeout(() => {
        pointer = null;
      }, 950);
    }
  }
  function leave(e: PointerEvent) {
    if (e.pointerType !== "touch") pointer = null;
  }
  function render(now: number) {
    frame = requestAnimationFrame(render);
    if (now - last < 1000 / 45 && now > last) return;
    const dt = Math.min((now - last) / 1000, 0.045);
    if (dt <= 0 || !width || !height) return;
    last = now;
    time += dt;
    const compact = width <= 720;
    const radius = width * (compact ? 0.145 : 0.106);
    const centerX = width * (compact ? 0.247 : 0.273);
    const centerY = height * (compact ? 0.59 : 0.728);
    const proximity = pointer
      ? clamp(1.35 - Math.hypot(pointer.x - centerX, pointer.y - centerY) / radius, 0, 1)
      : 0;
    const overX = pointer ? clamp(pointer.x / width - 0.5, -0.5, 0.5) : 0;
    const overY = pointer ? clamp(pointer.y / height - 0.5, -0.75, 0.5) : 0;
    const ease = 1 - Math.exp(-dt * 6.5);
    const aimX = overX * width * 0.054 + (pointer ? (pointer.x - centerX) * 0.16 * proximity : 0);
    const aimY = overY * height * 0.085 - proximity * radius * 0.18;
    sx += (aimX - sx) * ease;
    sy += (aimY - sy) * ease;
    sun.style.transform = translate(sx, sy);
    const reach = clamp(width * 0.09, 64, 135);
    for (let i = 0; i < flock.length; i++) {
      const f = flock[i];
      if (compact && i % 2 === 1) continue;
      const x =
        wrap(width * f.x + time * f.speed * direction * (compact ? 0.52 : 1) + 24, width + 48) - 24;
      const y = f.y * height + Math.sin(time * 0.84 + f.phase) * height * 0.024;
      const rx = x - (pointer?.x ?? -2 * reach),
        ry = y - (pointer?.y ?? -2 * reach);
      const distance = Math.max(1, Math.hypot(rx, ry));
      const weight = Math.max(0, 1 - distance / reach);
      const lift = reach * weight * weight;
      // Repulsion gives way to the bird's original flight line with damped acceleration.
      const tx = (rx / distance + 0.23 * direction) * lift * 0.86;
      const ty = ((ry / distance) * 0.43 - 0.84) * lift;
      f.vx += ((tx - f.dx) * 65 - f.vx * 12) * dt;
      f.vy += ((ty - f.dy) * 65 - f.vy * 12) * dt;
      f.dx += f.vx * dt;
      f.dy += f.vy * dt;
      const currentY = Math.max(-height * 0.12, y + f.dy);
      f.node.style.transform =
        translate(x - width * f.x, currentY - height * f.y) + " translate(-50%,-50%)";
      const beat = Math.sin(time * (4.7 + (i % 5) * 0.41) + f.phase);
      const tip = (beat * (3.8 + weight * 2.7) - 2.4).toFixed(2);
      const bend = (beat * 2.1 - 3.4).toFixed(2);
      f.wing.setAttribute("d", `M-10 ${tip}Q-4.8 ${bend} 0 1 Q4.8 ${bend} 10 ${tip}`);
      f.node.style.color =
        Math.hypot(x + f.dx - centerX - sx, currentY - centerY - sy) < radius ? "var(--night)" : "";
    }
  }
  function sync() {
    cancelAnimationFrame(frame);
    if (visible && !paused && !document.hidden && !reduced.matches) {
      last = performance.now();
      frame = requestAnimationFrame(render);
    } else {
      pointer = null;
      if (reduced.matches) {
        sun.style.removeProperty("transform");
        for (const bird of flock) {
          bird.node.style.removeProperty("transform");
          bird.node.style.removeProperty("color");
        }
      }
    }
  }
  const viewport = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  });
  const resize = new ResizeObserver(() => {
    width = scene.clientWidth;
    height = scene.clientHeight;
  });
  viewport.observe(scene);
  resize.observe(scene);
  reduced.addEventListener("change", sync);
  document.addEventListener("visibilitychange", sync);
  surface.addEventListener("pointermove", move, { passive: true });
  surface.addEventListener("pointerdown", move, { passive: true });
  surface.addEventListener("pointerleave", leave);
  surface.addEventListener("pointercancel", leave);
  function dispose() {
    cancelAnimationFrame(frame);
    clearTimeout(touchTimer);
    viewport.disconnect();
    resize.disconnect();
    reduced.removeEventListener("change", sync);
    document.removeEventListener("visibilitychange", sync);
    surface.removeEventListener("pointermove", move);
    surface.removeEventListener("pointerdown", move);
    surface.removeEventListener("pointerleave", leave);
    surface.removeEventListener("pointercancel", leave);
  }
  return {
    dispose,
    setPaused(value: boolean) {
      paused = value;
      sync();
    },
  };
}
