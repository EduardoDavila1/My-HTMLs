document.querySelectorAll('.hub-brand, #hub-return').forEach(link => link.addEventListener('click', flyThroughPortal));

function flyThroughPortal(event) {
    const portalLink = event.currentTarget;
    if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey ||
        matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    event.preventDefault();
    if (document.querySelector('#warp')) return;
    canvas.id = 'warp';
    canvas.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:100';
    document.body.append(canvas);
    const width = canvas.width = innerWidth, height = canvas.height = innerHeight;
    const returning = portalLink.id === 'hub-return';
    const origin = returning ? document.querySelector('header h1 img') : portalLink;
    const rect = origin.getBoundingClientRect();
    const radius = Math.hypot(width, height);
    const rays = Array.from({length: Math.min(550, Math.round(width * .8))}, () => {
        const a = Math.random() * 2 * Math.PI;
        return [Math.cos(a), Math.sin(a), Math.random()];
    });
    const start = performance.now();
    let frame;
    function fly(now) {
        const t = Math.max(0, Math.min(1, (now - start) / 1050));
        const pan = 1 - (1 - t) ** 3;
        const x = (rect.left + rect.width / 2) * (1 - pan) + width / 2 * pan;
        const y = (rect.top + rect.height * (returning ? .435 : .37)) * (1 - pan) + height / 2 * pan;
        ctx.clearRect(0, 0, width, height);
        ctx.fillStyle = 'rgba(0,5,12,' + Math.min(1,t*2.4) + ')';
        ctx.fillRect(0, 0, width, height);
        ctx.strokeStyle = '#a6faff';
        for (const [dx,dy,seed] of rays) {
            const depth = (seed + (returning ? -1.6 : 1.6) * t*t + 2) % 1;
            const r = radius * depth ** 3;
            const tail = r * (1 - .65*t);
            ctx.globalAlpha = depth * t;
            ctx.beginPath();
            ctx.moveTo(x + dx*tail, y + dy*tail);
            ctx.lineTo(x + dx*r, y + dy*r);
            ctx.stroke();
        }
        ctx.globalAlpha = 1;
        const glow = ctx.createRadialGradient(x,y,0,x,y,rect.width*.3 + radius*t**5);
        if (returning) {
            glow.addColorStop(0,'#00050c');
            glow.addColorStop(.18,'#00050c');
            glow.addColorStop(.21,'#efffff');
        } else {
            glow.addColorStop(0,'#efffff');
        }
        glow.addColorStop(.24,'#30ddff');
        glow.addColorStop(1,'#007aff00');
        ctx.fillStyle = glow;
        ctx.fillRect(0,0,width,height);
        ctx.fillStyle = 'rgba(0,5,12,' + Math.max(0,(t-.76)/.24) + ')';
        ctx.fillRect(0,0,width,height);
        if (t < 1) frame = requestAnimationFrame(fly);
        else location.assign(portalLink.href);
    }
    frame = requestAnimationFrame(fly);
    window.addEventListener('pagehide', () => {
        cancelAnimationFrame(frame);
        canvas.remove();
    }, {once:true});
}
