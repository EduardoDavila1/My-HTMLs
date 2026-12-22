(() => {
    const demo = document.querySelector('.demo');
    const play = demo.querySelector('#play');
    const loop = demo.querySelector('#loop');
    const seek = demo.querySelector('#seek');
    const elapsed = demo.querySelector('#elapsed');
    const status = demo.querySelector('#demo-status');
    const help = status.textContent;
    const options = demo.querySelectorAll('.comparison button');
    const asset = new URL('demo-audio.js', document.currentScript.src);
    let context, buffers, session, frame;
    let selected = 0, offset = 0, repeat = false, loading = false;

    function decodeBase64(track) {
        if (Uint8Array.fromBase64) return Uint8Array.fromBase64(track);
        const data = atob(track);
        const bytes = new Uint8Array(data.length);
        for (let i = 0; i < data.length; i++) bytes[i] = data.charCodeAt(i);
        return bytes;
    }

    // Classic scripts also work when the site is opened directly from disk.
    async function loadTracks() {
        const script = document.createElement('script');
        script.src = asset;
        try {
            await new Promise((resolve, reject) => {
                script.onload = resolve;
                script.onerror = reject;
                document.head.append(script);
            });
            return await Promise.all(window.ixDemoAudio.map(async track => {
                const bytes = decodeBase64(track);
                const buffer = await context.decodeAudioData(bytes.buffer);
                // Very short envelopes avoid a click at the cut when looping.
                const fade = Math.round(buffer.sampleRate * .004);
                for (let i = 0; i < buffer.numberOfChannels; i++) {
                    const samples = buffer.getChannelData(i);
                    for (let j = 0; j < fade; j++) {
                        samples[j] *= j / fade;
                        samples[samples.length - 1 - j] *= j / fade;
                    }
                }
                return buffer;
            }));
        } finally {
            delete window.ixDemoAudio;
            script.remove();
        }
    }

    function position() {
        if (!session) return offset;
        const t = offset + Math.max(0, context.currentTime - session.start);
        return repeat ? t % buffers[0].duration : Math.min(t, buffers[0].duration);
    }

    function update() {
        const t = position();
        seek.value = t;
        seek.parentElement.style.setProperty('--progress', 100 * t / seek.max + '%');
        const label = '0:' + String(Math.floor(t)).padStart(2, '0');
        if (elapsed.textContent !== label) {
            elapsed.textContent = label;
            seek.setAttribute('aria-valuetext', label + ' de 0:26');
        }
        if (session) frame = requestAnimationFrame(update);
    }

    function setPlaying(playing) {
        play.setAttribute('aria-label', playing ? 'Pausar prueba' : 'Reproducir prueba');
        play.querySelector('path').setAttribute('d', playing ? 'M6 5h4v14H6zM14 5h4v14h-4z' : 'M7 4L20 12L7 20Z');
    }

    function pause() {
        if (!session) return;
        offset = position();
        const now = context.currentTime;
        session.output.gain.setTargetAtTime(0, now, .003);
        for (const source of session.sources) source.stop(now + .018);
        session = null;
        cancelAnimationFrame(frame);
        setPlaying(false);
        update();
    }

    function start() {
        if (offset >= buffers[0].duration - .01) offset = 0;
        const output = context.createGain();
        output.connect(context.destination);
        // Equal gain on both takes (+8 dB), retaining over 3 dB of peak headroom.
        output.gain.value = 0;
        const gains = [];
        const sources = buffers.map((buffer, index) => {
            const source = context.createBufferSource();
            source.buffer = buffer;
            source.loop = repeat;
            const gain = context.createGain();
            gain.gain.value = Number(index === selected);
            gains.push(gain);
            source.connect(gain).connect(output);
            return source;
        });
        const when = context.currentTime + .015;
        output.gain.setTargetAtTime(2.512, when, .003);
        session = {start:when, sources, gains, output};
        sources[0].onended = () => {
            output.disconnect();
            if (session?.sources !== sources) return;
            session = null;
            offset = 0;
            cancelAnimationFrame(frame);
            setPlaying(false);
            update();
        };
        // Both sources share one sample clock. Switching never seeks or restarts either take.
        for (const source of sources) source.start(when, offset);
        setPlaying(true);
        update();
    }

    play.addEventListener('click', async () => {
        if (session) return pause();
        if (loading) return;
        loading = true;
        play.setAttribute('aria-busy', 'true');
        status.textContent = buffers ? help : 'Cargando las dos pistas de audio…';
        try {
            context ??= new AudioContext();
            await context.resume();
            buffers ??= await loadTracks();
            seek.max = buffers[0].duration;
            status.textContent = help;
            if (!document.querySelector('dialog[open]') && !document.hidden) start();
        } catch (error) {
            console.error('IX-Trezzor audio', error);
            status.textContent = 'No se pudo reproducir el audio. Pulsa Play para reintentar.';
        } finally {
            play.removeAttribute('aria-busy');
            loading = false;
        }
    });

    options.forEach((button, index) => button.addEventListener('click', () => {
        selected = index;
        options.forEach((option, i) => option.setAttribute('aria-pressed', String(i === index)));
        demo.classList.toggle('processed', index === 1);
        if (!session) return;
        const now = context.currentTime;
        session.gains.forEach((node, i) => {
            node.gain.setTargetAtTime(Number(i === index), now, .004);
        });
    }));

    loop.addEventListener('click', () => {
        const time = position();
        repeat = !repeat;
        loop.setAttribute('aria-pressed', String(repeat));
        if (session) {
            offset = time;
            session.start = context.currentTime;
            for (const source of session.sources) source.loop = repeat;
        }
    });

    let resumeAfterDrag = false;
    seek.addEventListener('pointerdown', event => {
        if (event.button !== 0 || !session) return;
        seek.setPointerCapture(event.pointerId);
        resumeAfterDrag = true;
        pause();
    });
    seek.addEventListener('lostpointercapture', () => {
        if (resumeAfterDrag && !session && !document.hidden) start();
        resumeAfterDrag = false;
    });
    seek.addEventListener('input', () => {
        const next = seek.valueAsNumber;
        const playing = Boolean(session);
        pause();
        offset = next;
        if (playing) start();
        else update();
    });
    document.querySelector('#show').addEventListener('click', pause);
    window.addEventListener('pagehide', pause);
})();
