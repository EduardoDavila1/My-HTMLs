// Los controles y el contenido de la página funcionan también sin aceleración 3D.
window.createBackdrop = function createBackdrop(options = {}) {
    if (!window.THREE) return null;
    const canvas = options.canvas || document.createElement('canvas');
    const attributes = {
        alpha: options.alpha ?? true,
        antialias: options.antialias ?? false,
        stencil: true,
    };
    try {
        const context = canvas.getContext('webgl2', attributes) || canvas.getContext('webgl', attributes);
        if (!context) return null;
        canvas.setAttribute('aria-hidden', 'true');
        return new THREE.WebGLRenderer({...options, canvas});
    } catch {
        return null;
    }
};
