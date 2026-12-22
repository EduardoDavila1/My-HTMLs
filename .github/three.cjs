// Los dos grupos de fondos usan distintas versiones de Three.js.
// Solo distribuimos los símbolos que utiliza cada grupo.
const { buildSync } = require('esbuild');
const common = [
    'AdditiveBlending', 'BufferAttribute', 'BufferGeometry', 'Color', 'FogExp2',
    'PerspectiveCamera', 'Points', 'PointsMaterial', 'Scene', 'WebGLRenderer',
];
const extra = [
    'AmbientLight', 'CanvasTexture', 'Clock', 'ConeGeometry', 'Group', 'Mesh',
    'MeshBasicMaterial', 'NormalBlending', 'PointLight',
];
for (const [revision, source, names] of [
    ['160', 'three', common],
    ['128', 'three128', [...common, ...extra]],
]) {
    buildSync({
        stdin: {
            contents: 'export { ' + names.join(', ') + ' } from "' + source + '";',
            resolveDir: require('node:path').dirname(require.resolve(source)),
        },
        outfile: 'site/vendor/three-' + revision + '.min.js',
        bundle: true,
        minify: true,
        target: 'es2019',
        // Escapa los saltos de línea del GLSL para conservar las cadenas al cambiar entre LF y CRLF.
        supported: {'template-literal': false},
        globalName: 'THREE',
        legalComments: 'inline',
        banner: {js: '/*! Three.js r' + revision + ' | MIT | ../licenses/three-' + revision + '.txt */'},
    });
}
