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
            link.textContent ||= name === 'IX-Trezzor.html'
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

    function enter(button) {
        active = button;
        const category = button.dataset.category;
        title.replaceChildren(button.querySelector('i').cloneNode(), ' ' + button.querySelector('span').textContent);
        if (category === 'Contact') {
            grid.replaceChildren(document.getElementById('contact-link').content.cloneNode(true));
        } else {
            render(category, catalog[category] || []);
        }
        menu.inert = header.inert = true;
        panel.inert = false;
        document.body.classList.add('entering-category');
        panel.querySelector('.content-box').scrollTop = 0;
        back.focus({preventScroll: true});
    }

    function exit() {
        if (!active) return;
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
