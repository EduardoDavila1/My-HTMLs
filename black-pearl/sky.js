(() => {
    const header = document.querySelector('header');
    const sky = header.querySelector('canvas');
    const ctx = sky.getContext('2d');
    if (!ctx) return;

    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const stars = [];
    let width = 0, height = 0, elapsed = 0, last = 0, frame = 0;
    let visible = false;

    function resize() {
        width = sky.clientWidth;
        height = sky.clientHeight;
        const scale = Math.min(2, devicePixelRatio);
        sky.width = width * scale;
        sky.height = height * scale;
        ctx.scale(scale, scale);
        ctx.fillStyle = '#ceefff';
        // Keep the same points when the viewport or logo changes size.
        while (stars.length < width * 1.4) {
            stars.push({
                size: .4 + Math.random() ** 6 * 1.5,
                alpha: Math.random() * .85,
                x: Math.random(), y: Math.random()
            });
        }
        draw();
    }

    function draw() {
        ctx.clearRect(0, 0, width, height);
        for (let i = 0; i < width * 1.4; i++) {
            const star = stars[i];
            const speed = star.size * 2.3;
            const x = (star.x * width + elapsed * speed) % width;
            const y = (star.y * height + height - (elapsed * speed * .18) % height) % height;
            const shimmer = Math.sin(elapsed * (1 + star.y * 1.6) + i);
            ctx.globalAlpha = Math.min(1, star.alpha * (reduced.matches ? 1 : 1 + shimmer * .28));
            ctx.fillRect(x, y, star.size, star.size);
        }
    }

    function tick(now) {
        if (now - last >= 1000 / 30) {
            elapsed += Math.min(now - last, 80) / 1000;
            last = now;
            draw();
        }
        frame = requestAnimationFrame(tick);
    }

    function sync() {
        const moving = visible && !document.hidden && !reduced.matches;
        header.classList.toggle('moving', moving);
        cancelAnimationFrame(frame);
        if (moving) {
            last = performance.now();
            frame = requestAnimationFrame(tick);
        } else if (reduced.matches) {
            elapsed = 0;
            draw();
        }
    }

    new ResizeObserver(resize).observe(sky);
    new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        sync();
    }).observe(header);
    reduced.addEventListener('change', sync);
    document.addEventListener('visibilitychange', sync);
})();
