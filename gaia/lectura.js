// La pista del reproductor también alimenta la transcripción por capítulos.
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

    function transcribe() {
        const cues = captions.track.cues;
        if (!cues?.length || reading.querySelector(':scope > section > p')) return;
        status.textContent = '';
        let index = 0;
        let paragraph;
        for (const cue of Array.from(cues)) {
            if (chapters[index + 1] && cue.startTime >= Number(chapters[index + 1].dataset.start)) {
                index++;
                paragraph = null;
            }
            if (!paragraph) {
                paragraph = document.createElement('p');
                chapters[index].parentElement.append(paragraph);
            }
            paragraph.append((paragraph.textContent ? ' ' : '') + cue.text.replace(/\n/g, ' '));
            if (paragraph.textContent.length > 240 && /[.?!…]$/.test(cue.text)) paragraph = null;
        }
    }

    function unavailable() {
        status.textContent = 'No se pudo abrir la pista en este navegador. Puedes descargarla con el enlace anterior.';
    }

    captions.addEventListener('load', transcribe);
    captions.addEventListener('error', unavailable);
    reading.addEventListener('toggle', () => {
        if (!reading.open) return;
        if (captions.readyState === 3) return unavailable();
        if (captions.readyState !== 2) status.textContent = 'Cargando transcripción…';
        if (captions.track.mode === 'disabled') captions.track.mode = 'hidden';
        transcribe();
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
