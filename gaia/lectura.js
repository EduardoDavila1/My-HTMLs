// prepare_site.py genera el texto de cada capítulo en el HTML desde la misma pista VTT.
(() => {
    const reading = document.getElementById('storyReading');
    const status = document.getElementById('storyStatus');
    const captions = document.getElementById('storyCaptions');
    const player = captions.parentElement;
    const chapters = Array.from(reading.querySelectorAll('button[data-start]'));
    // Al abrir con doble clic, el navegador puede bloquear pistas de otro archivo local.
    if (location.protocol === 'file:') {
        const local = document.createElement('script');
        local.src = 'historia.local.js';
        document.head.append(local);
    }

    function unavailable() {
        status.textContent = 'Puedes leer la transcripción aquí. El navegador no pudo activar los subtítulos del video.';
    }

    captions.addEventListener('load', () => { status.textContent = ''; });
    captions.addEventListener('error', unavailable);
    reading.addEventListener('toggle', () => {
        if (!reading.open) return;
        if (captions.readyState === 3) return unavailable();
        if (captions.track.mode === 'disabled') captions.track.mode = 'hidden';
    });

    for (const button of chapters) {
        button.addEventListener('click', async () => {
            player.currentTime = Number(button.dataset.start);
            player.focus({preventScroll: true});
            player.scrollIntoView({block: 'center'});
            try {
                await player.play();
            } catch (error) {
                if (error.name !== 'AbortError') status.textContent = 'Usa el botón de reproducción del video para iniciar este capítulo.';
            }
        });
    }
})();
