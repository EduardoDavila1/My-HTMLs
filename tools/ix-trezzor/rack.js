(() => {
    // Coordinates and dial sweep match the 1180 × 360 panel in Rack.h.
    const width = 1180, height = 360, sweep = 5.25;
    const red = '#ff3524', amber = '#ffa025', green = '#bcff29';
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const clamp = (value, min, max) => Math.max(min, Math.min(value, max));
    const dialX = index => 372 + 167 * index;
    const initial = [5, 5, 5, 6.5, 100];

    function lamp(ctx, x, y, color) {
        const glow = ctx.createRadialGradient(x, y, 3, x, y, 20);
        glow.addColorStop(0, color);
        glow.addColorStop(.38, color + '88');
        glow.addColorStop(1, color + '00');
        ctx.fillStyle = glow;
        ctx.fillRect(x - 20, y - 20, 40, 40);
        const lens = ctx.createRadialGradient(x - 1, y - 2, 0, x, y, 6);
        lens.addColorStop(0, 'white');
        lens.addColorStop(1, color);
        ctx.fillStyle = lens;
        ctx.beginPath();
        ctx.arc(x, y, 5.5, 0, Math.PI * 2);
        ctx.fill();
    }

    function lights(ctx, img, x, y, level) {
        for (let i = 0; i < 16; i++) {
            ctx.globalAlpha = clamp(level - (15 - i), 0, 1);
            if (ctx.globalAlpha) lamp(ctx, 341 + 30 * i, 54, i < 6 ? red : i < 10 ? amber : green);
        }
        ctx.globalAlpha = 1;
        if (x < 282 && y >= 200 && y < 321 && x >= 64) {
            const row = Math.floor((y - 200) / 41);
            lamp(ctx, x < 170 ? 147 : 257, 219 + 41 * row, [green, amber, red][row]);
        }
        if (y < 78 && x > 823) {
            if (x < 965) lamp(ctx, 861, 49, amber);
            else lamp(ctx, 987, 49, red);
        }
        if (y < 78 || y > 130) return;
        if (x >= 380 && x < 812) {
            const i = Math.floor((x - 380) / 54);
            // Substitute an unlit lens for the fixed 6:1 light while another ratio is active.
            if (i !== 4) ctx.drawImage(img, 496, 94, 38, 35, 604, 94, 38, 35);
            lamp(ctx, 407 + 54 * i, 109, i === 5 ? amber : i === 7 ? '#76caff' : red);
        } else if (x >= 836 && x <= 924) lamp(ctx, 907, 102, amber);
        else if (x >= 1030 && x <= 1124) lamp(ctx, 1107, 102, red);
    }

    function dial(ctx, img, i, value) {
        const cx = dialX(i), mix = i === 4, max = mix ? 100 : 10.5;
        const home = (initial[i] / max - .5) * sweep;
        const angle = (value / max - .5) * sweep;
        ctx.save();
        ctx.translate(cx, 217);

        // Restore just the ticks beneath the printed marker from an identical scale.
        // MIX has a different scale, so use its mirrored zero mark.
        ctx.save();
        if (mix) ctx.scale(-1, 1);
        const sourceX = mix ? cx : dialX(i === 3 ? 0 : 3);
        for (const radius of [68, 42]) {
            const x = Math.round(Math.sin(home) * radius) * (mix ? -1 : 1);
            const y = Math.round(-Math.cos(home) * radius);
            const size = radius === 68 ? 9 : 4;
            ctx.drawImage(img, sourceX+x-size, 217+y-size, size*2, size*2,
                x-size, y-size, size*2, size*2);
        }
        ctx.restore();

        ctx.save();
        ctx.rotate(angle);
        ctx.shadowColor = red;
        ctx.shadowBlur = 7;
        ctx.fillStyle = red;
        ctx.fillRect(-3, -74, 6, 13);
        ctx.beginPath();
        ctx.arc(0, -42, 3, 0, Math.PI*2);
        ctx.fill();
        ctx.fillStyle = 'white';
        ctx.fillRect(-.75, -74, 1.5, 13);
        ctx.restore();

        // Turn the brushed center independently of the scale and metal bezel.
        ctx.save();
        ctx.rotate(angle - home);
        ctx.beginPath();
        ctx.arc(0, 0, 33, 0, 2*Math.PI);
        ctx.clip();
        ctx.drawImage(img, cx-34, 183, 68, 68, -34, -34, 68, 68);
        ctx.restore();

        ctx.fillStyle = '#100d0e';
        ctx.fillRect(-23, 53, 46, 15);
        ctx.fillStyle = '#fff0d8';
        ctx.font = 'bold 13px Arial';
        ctx.textAlign = 'center';
        ctx.fillText(mix ? Math.round(value) + '%' : value.toFixed(2), 0, 65);
        ctx.restore();
    }

    function attach(panel) {
        const img = panel.querySelector('img');
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        canvas.setAttribute('aria-hidden', 'true');
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        panel.append(canvas);

        let x = -1, y = -1, level = 0, frame = 0, lastTime = 0;
        const values = initial.slice();
        function render(now) {
            frame = 0;
            const dt = clamp(now - lastTime, 1, 40);
            lastTime = now;
            const ease = reduced.matches ? 1 : 1 - Math.exp(-dt / 75);
            ctx.clearRect(0, 0, width, height);
            const target = x < 0 ? 0 : y < 78 && x >= 320 && x < 823
                ? clamp(16 - Math.round((x - 341) / 30), 1, 16)
                : 2 + 14 * x / width;
            level += (target - level) * ease;
            let moving = Math.abs(target - level) > .025;
            if (!moving) level = target;
            lights(ctx, img, x, y, level);

            values.forEach((value, i) => {
                const dx = x - dialX(i), dy = y - 217;
                const max = i === 4 ? 100 : 10.5;
                let goal = initial[i];
                if (Math.hypot(dx, dy) < 79) {
                    // Leave a small dead zone below the spindle to avoid jumping between limits.
                    const angle = Math.atan2(dx, -dy);
                    if (dy > 20 && Math.abs(dx) < 8) goal = value;
                    else goal = clamp(.5 + angle / sweep, 0, 1) * max;
                }
                values[i] += (goal - value) * ease;
                if (Math.abs(values[i] - goal) < .004) values[i] = goal;
                else moving = true;
                if (values[i] !== initial[i]) dial(ctx, img, i, values[i]);
            });
            if (moving) schedule();
        }
        function schedule() {
            if (!frame) frame = requestAnimationFrame(render);
        }
        function follow(event) {
            if (!img.naturalWidth) return;
            const rect = img.getBoundingClientRect();
            x = (event.clientX - rect.left) * width / rect.width;
            y = (event.clientY - rect.top) * height / rect.height;
            schedule();
        }
        function reset() {
            x = y = -1;
            schedule();
        }
        panel.addEventListener('pointerenter', follow);
        panel.addEventListener('pointermove', follow);
        panel.addEventListener('pointerleave', reset);
        panel.addEventListener('pointercancel', reset);
        panel.closest('dialog')?.addEventListener('close', reset);
    }
    document.querySelectorAll('[data-rack]').forEach(attach);
})();
