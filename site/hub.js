// Ambos directorios conservan la misma vista de categorías y el botón Volver.
(() => {
    const root = new URL('../', document.currentScript.src);
    const menu = document.getElementById('icon-menu');
    const header = document.getElementById('main-header');
    const panel = document.getElementById('project-view');
    const grid = document.getElementById('project-grid');
    const title = document.getElementById('selected-category-title');
    const back = panel.querySelector('.back-btn');
    const catalog = window.edProjects || {};
    // Los mismos enlaces de la vista sin JavaScript se reutilizan al elegir una categoría.
    const available = new Map(Array.from(grid.querySelectorAll('a[href]'), a => [a.href, a]));
    panel.inert = true;
    let active;
    let pending;

    function render(category, names) {
        const links = document.createDocumentFragment();
        for (const name of names) {
            const folder = category === 'Extras' ? '' : category + '/';
            const href = new URL(folder + encodeURIComponent(name), root).href;
            const link = available.get(href) || document.createElement('a');
            link.href = href;
            link.className = 'project-btn';
            // WebKit puede omitir los enlaces al recorrer el panel con Tab.
            link.tabIndex = 0;
            link.textContent = name === 'IX-Trezzor.html'
                ? 'IX-Trezzor'
                : name.replace(/\.html$/i, '').replace(/[-_]/g, ' ');
            links.append(link);
        }
        if (!names.length) {
            const empty = document.createElement('p');
            empty.className = 'empty-group';
            empty.textContent = 'Aún no hay proyectos publicados en esta sección.';
            links.append(empty);
        }
        grid.replaceChildren(links);
    }

    // Al servir la rama sin compilar se siguen descubriendo altas desde GitHub.
    // El paquete de Pages ya contiene la lista exacta del despliegue.
    async function refresh(category, signal) {
        const folder = category === 'Extras' ? '' : category;
        const address = 'https://api.github.com/repos/EduardoDavila1/My-HTMLs/contents/';
        try {
            const response = await fetch(address + folder + '?ref=main', {signal});
            if (!response.ok) return;
            const files = await response.json();
            if (signal.aborted || !Array.isArray(files)) return;
            const names = files.filter(file => file.type === 'file' && /\.html$/i.test(file.name)
                && !/^(index|404)\.html$/i.test(file.name)).map(file => file.name);
            if (category === 'tools' && names.includes('IX-Trezzor.html')) {
                names.unshift(...names.splice(names.indexOf('IX-Trezzor.html'), 1));
            }
            if (JSON.stringify(names) === JSON.stringify(catalog[category])) return;
            catalog[category] = names;
            if (!grid.contains(document.activeElement)) render(category, names);
        } catch {
            // La lista local permanece disponible aun sin red o al salir de la categoría.
        }
    }

    function enter(button) {
        pending?.abort();
        active = button;
        const category = button.dataset.category;
        title.replaceChildren(button.querySelector('i').cloneNode(), ' ' + category);
        if (category === 'Contact') {
            grid.replaceChildren(document.getElementById('contact-link').content.cloneNode(true));
        } else {
            render(category, catalog[category] || []);
            if (!window.edCatalogPublished && location.hostname.endsWith('edstudiosanimation.com')
                && (catalog[category]?.length || !window.edProjects)) {
                pending = new AbortController();
                refresh(category, pending.signal);
            }
        }
        menu.inert = header.inert = true;
        panel.inert = false;
        document.body.classList.add('entering-category');
        panel.querySelector('.content-box').scrollTop = 0;
        back.focus({preventScroll: true});
    }

    function exit() {
        if (!active) return;
        pending?.abort();
        panel.inert = true;
        menu.inert = header.inert = false;
        document.body.classList.remove('entering-category');
        active.focus({preventScroll: true});
        active = null;
    }

    for (const button of menu.querySelectorAll('[data-category]')) {
        button.addEventListener('click', () => enter(button));
    }
    back.addEventListener('click', exit);
    document.addEventListener('keydown', event => {
        if (event.key === 'Escape') exit();
    });
    const tools = menu.querySelector('[data-category="tools"]');
    if (tools && location.hash === '#tools') enter(tools);
})();
