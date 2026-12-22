// Solo se lee el cuadro decodificado en el dispositivo. No se guarda la imagen ni su nombre.
(() => {
    const button = document.getElementById('inspect-frame');
    const result = document.getElementById('alpha-result');
    const video = document.getElementById('media-vid');
    const format = new Intl.NumberFormat('es-MX', { maximumFractionDigits: 2 });

    let revision = 0;

    function analyze(media, isVideo, attempt = 0) {
        const w = isVideo ? media.videoWidth : media.naturalWidth;
        const h = isVideo ? media.videoHeight : media.naturalHeight;
        if (!w || !h || (isVideo && (media.readyState < 2 || media.seeking))) {
            result.textContent = 'Espera a que se muestre el fotograma y vuelve a medirlo.';
            return;
        }
        // Mantener acotada la lectura de memoria en equipos móviles.
        const scale = Math.min(1, 4096 / Math.max(w, h), Math.sqrt(8000000 / (w * h)));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(w * scale));
        canvas.height = Math.max(1, Math.round(h * scale));
        try {
            const ctx = canvas.getContext('2d', { willReadFrequently: true });
            // Algunos decodificadores aún no tienen un fotograma al notificar loadedmetadata.
            // Una marca sin sobrescribir distingue una lectura fallida de un cuadro transparente.
            if (isVideo) {
                ctx.fillStyle = 'rgb(31, 19, 137)';
                ctx.fillRect(0, 0, 1, 1);
                ctx.globalCompositeOperation = 'copy';
            }
            ctx.drawImage(media, 0, 0, canvas.width, canvas.height);
            const rgba = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
            const total = rgba.length / 4;
            let clear = 0, solid = 0;
            for (let i = 3; i < rgba.length; i += 4) {
                if (!rgba[i]) clear++;
                else if (rgba[i] === 255) solid++;
            }
            if (isVideo && (clear === total || (solid === 1 && rgba[0] === 31 && rgba[1] === 19 && rgba[2] === 137))) {
                if (attempt < 3) {
                    const current = revision;
                    result.textContent = 'Leyendo el fotograma…';
                    setTimeout(() => {
                        if (current === revision) analyze(media, true, attempt + 1);
                    }, 100);
                } else {
                    result.textContent = 'No se detectan píxeles visibles. Avanza a otro fotograma para descartar un error de lectura.';
                }
                return;
            }
            const pct = n => n && n / total < .00005 ? '<0.01 %' :
                n < total && n / total >= .99995 ? '>99.99 %' : format.format(n * 100 / total) + ' %';
            result.textContent = [
                isVideo ? 'Fotograma en ' + format.format(media.currentTime) + ' s' : 'Imagen',
                scale < 1 ? 'Muestra reducida de ' + canvas.width + ' × ' + canvas.height : format.format(total) + ' píxeles',
                pct(clear) + ' transparentes',
                pct(total - clear - solid) + ' semitransparentes',
                pct(solid) + ' opacos',
            ].join(' · ');
        } catch {
            result.textContent = 'Este navegador no pudo leer los píxeles. Prueba la vista previa sobre varios fondos.';
        } finally {
            canvas.width = canvas.height = 0;
        }
    }

    button.addEventListener('click', () => {
        revision++;
        video.pause();
        analyze(video, true);
    });
    window.alphaCheck = {
        reset() {
            revision++;
            button.hidden = true;
            result.textContent = '';
        },
        show(media, isVideo) {
            button.hidden = !isVideo;
            if (!isVideo) analyze(media, false);
        },
    };
})();
