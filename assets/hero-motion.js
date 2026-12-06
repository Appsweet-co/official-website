(() => {
  const hero = document.querySelector(".hero");
  const canvas = hero.querySelector(".hero-art");
  const control = hero.querySelector(".hero-motion-control");
  const context = canvas.getContext("2d", { alpha: false });
  if (!context || !window.ResizeObserver || !window.IntersectionObserver) return;

  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const image = new Image();
  let visible = false;
  let paused = false;
  let frame = 0;
  let lastTime;
  let elapsed = 0;
  let view;

  function resize() {
    const density = Math.min(window.devicePixelRatio || 1, 1.5);
    const width = Math.round(hero.clientWidth * density);
    const height = Math.round(hero.clientHeight * density);
    if (!width || !height) return;

    canvas.width = width;
    canvas.height = height;
    const amplitude = Math.min(26 * density, height * .055);
    const scale = Math.max(width / image.width, (height + 4 * amplitude) / image.height);
    const left = (width - image.width * scale) * .72;
    const imageHeight = image.height * scale;

    // Cache the image crop for each strip. Only its vertical displacement changes.
    const strips = [];
    const stripWidth = Math.max(2, Math.round(3 * density));
    for (let x = 0; x < width; x += stripWidth) {
      const span = Math.min(stripWidth, width - x);
      strips.push({
        x, span,
        sourceX: (x - left) / scale,
        sourceWidth: span / scale,
        depth: (x + span / 2) / width
      });
    }
    view = { strips, amplitude, imageHeight, top: (height - imageHeight) * .60 };
    if (!reducedMotion.matches) draw();
  }

  function draw() {
    const { strips, amplitude, imageHeight, top } = view;
    for (const { x, span, sourceX, sourceWidth, depth } of strips) {
      const wave = Math.sin(depth * 10 - elapsed * 1.45)
        + .23 * Math.sin(depth * 22 - elapsed * 2);
      const offset = amplitude * wave * (.20 + .80 * depth);
      context.drawImage(image, sourceX, 0, sourceWidth, image.height,
        x, top + offset, span, imageHeight);
    }
  }

  function tick(time) {
    if (lastTime !== undefined) elapsed += Math.min(time - lastTime, 50) / 1000;
    lastTime = time;
    draw();
    frame = requestAnimationFrame(tick);
  }

  function syncPlayback() {
    const enabled = Boolean(view) && !reducedMotion.matches;
    canvas.hidden = !enabled;
    control.hidden = !enabled;
    hero.toggleAttribute("data-motion-ready", enabled);
    if (enabled && visible && !paused && !document.hidden) {
      if (!frame) {
        lastTime = undefined;
        frame = requestAnimationFrame(tick);
      }
    } else {
      cancelAnimationFrame(frame);
      frame = 0;
    }
  }

  control.addEventListener("click", () => {
    paused = !paused;
    control.textContent = paused ? "Play animation" : "Pause animation";
    syncPlayback();
  });

  image.addEventListener("load", () => {
    const resizeObserver = new ResizeObserver(() => {
      resize();
      syncPlayback();
    });
    resizeObserver.observe(hero);

    const visibilityObserver = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      syncPlayback();
    });
    visibilityObserver.observe(hero);

    document.addEventListener("visibilitychange", syncPlayback);
    reducedMotion.addEventListener("change", () => {
      if (!reducedMotion.matches && view) draw();
      syncPlayback();
    });
  }, { once: true });
  image.src = new URL("hero-data-flow.jpg", document.currentScript.src).href;
})();
