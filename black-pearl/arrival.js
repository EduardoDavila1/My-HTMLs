(() => {
    const pearl = document.querySelector('#pearl');
    const title = pearl || document.querySelector('header h1');
    const videoURL = new URL(pearl ? 'pearl-hub.mp4' : 'entrada.mp4', document.currentScript.src);

    function playPearlArrival() {
        if (title.querySelector('video')) return;
        const reduced = matchMedia('(prefers-reduced-motion: reduce)');
        if (reduced.matches || navigator.connection?.saveData) {
            if (pearl) pearl.classList.add('revealed');
            return;
        }

        const clip = document.createElement('video');
        clip.muted = true;
        clip.playsInline = true;
        clip.setAttribute('aria-hidden', 'true');
        title.classList.remove('revealed');
        title.classList.add('arriving');
        title.append(clip);

        // Always return to the original logo, even if playback stalls or is blocked.
        let timeout = setTimeout(finish, 2500);
        function finish() {
            clearTimeout(timeout);
            clip.pause();
            clip.remove();
            title.classList.add('revealed');
            reduced.removeEventListener('change', finish);
            window.removeEventListener('pagehide', finish);
        }
        clip.onplaying = () => {
            clearTimeout(timeout);
            timeout = setTimeout(finish, 2800);
        };
        clip.ontimeupdate = () => {
            if (clip.currentTime >= 1.8) title.classList.add('revealed');
        };
        clip.onended = clip.onerror = finish;
        reduced.addEventListener('change', finish);
        window.addEventListener('pagehide', finish);
        clip.src = videoURL.href;
        clip.play().catch(finish);
    }

    function setupBrand(brand) {
        // On touchscreens, reveal once in view without consuming the first tap.
        const reveal = () => {
            if (brand.classList.contains('revealed') || document.querySelector('#warp')) return;
            if (brand === pearl) playPearlArrival();
            else brand.classList.add('revealed');
        };
        brand.addEventListener('pointerenter', event => {
            if (event.pointerType !== 'touch') reveal();
        });
        brand.addEventListener('focus', reveal);
        if (matchMedia('(hover: none), (pointer: coarse)').matches) {
            let timer;
            const observer = new IntersectionObserver(([entry]) => {
                clearTimeout(timer);
                if (entry.intersectionRatio < .6) return;
                timer = setTimeout(() => {
                    if (getComputedStyle(brand).visibility === 'hidden') return;
                    observer.disconnect();
                    reveal();
                }, 950);
            }, {threshold:.6});
            observer.observe(brand);
        }
    }

    if (pearl) {
        document.querySelectorAll('.hub-brand').forEach(setupBrand);
    } else {
        playPearlArrival();
        window.addEventListener('pageshow', event => {
            if (event.persisted) playPearlArrival();
        });
    }
})();
