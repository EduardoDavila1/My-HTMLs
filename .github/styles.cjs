// Regenera site/utilities.css con Tailwind CSS 3.4.17 desde la raíz del sitio.
module.exports = {
    content: [
        './tools/Ed.HTML',
        './Web/Cazando la nieve.html',
        './Web/Estoyfuera.html',
        './Web/mision nieve.html',
        './Web/retiro de invierno.html',
        './Web/seguridad.html',
        './Web/SharkTank.html',
    ],
    theme: {
        extend: {
            colors: {
                'primary-dark': '#1F2937',
                'secondary-light': '#D1D5DB',
                'brand-orange': '#F97316',
            },
        },
    },
};
