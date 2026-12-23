// Medición opcional de Ed Studios. Configuración desde .github/configure_seo.py.
(() => {
    'use strict';
    const measurementId = 'G-PNH0MK14V0';
    const origin = 'https://edstudiosanimation.com';
    const section = document.currentScript.dataset.page;
    const canonical = document.querySelector('link[rel="canonical"]')?.href;
    if (!/^G-[A-Z0-9]{6,16}$/.test(measurementId) || location.origin !== origin ||
        !canonical?.startsWith(origin + '/') || window !== window.top ||
        navigator.globalPrivacyControl === true || navigator.doNotTrack === '1') return;

    const consentKey = 'ed-metricas-v1';
    const sessionKey = 'ed-origen-v1';
    const disabled = 'ga-disable-' + measurementId;
    let active = false;
    let choice = '';
    let attribution;
    let safeReferrer = '';
    try { choice = localStorage.getItem(consentKey); } catch { return; }

    // La ubicación siempre es la URL canónica. De los referentes conocidos solo se admite su dominio.
    const sources = {
        'chatgpt.com': ['ia', 'chatgpt'], 'chat.openai.com': ['ia', 'chatgpt'],
        'perplexity.ai': ['ia', 'perplexity'], 'claude.ai': ['ia', 'claude'],
        'gemini.google.com': ['ia', 'gemini'], 'copilot.microsoft.com': ['ia', 'copilot'],
        'grok.com': ['ia', 'grok'], 'deepseek.com': ['ia', 'deepseek'],
        'google.com': ['buscador', 'google'], 'google.com.mx': ['buscador', 'google'],
        'google.es': ['buscador', 'google'], 'bing.com': ['buscador', 'bing'],
        'duckduckgo.com': ['buscador', 'duckduckgo'],
        'youtube.com': ['social', 'youtube'], 'youtu.be': ['social', 'youtube'],
        'instagram.com': ['social', 'instagram'], 'facebook.com': ['social', 'facebook'],
        'tiktok.com': ['social', 'tiktok'], 'behance.net': ['portafolio', 'behance'],
        'myportfolio.com': ['portafolio', 'adobe'],
    };
    const campaigns = ['ix_trezzor', 'black_pearl', 'videoclip', 'live_session', 'motion', 'ed_studios', 'alpha_check'];
    const channels = ['youtube', 'instagram', 'facebook', 'tiktok', 'whatsapp', 'boletin', 'behance', 'adobe'];
    function knownDomain(host) {
        return Object.keys(sources).find(key => host === key || host.endsWith('.' + key));
    }
    function entry() {
        const params = new URLSearchParams(location.search);
        const source = (params.get('utm_source') || '').toLowerCase();
        const campaign = (params.get('utm_campaign') || '').toLowerCase();
        const medium = (params.get('utm_medium') || '').toLowerCase();
        let ref = '';
        try { if (document.referrer) ref = new URL(document.referrer).hostname; } catch {}
        const domain = knownDomain(ref);
        safeReferrer = domain ? 'https://' + domain + '/' : '';
        const internal = ref === location.hostname;
        const tagged = sources[knownDomain(source)];
        let label = tagged?.[0] === 'ia' ? tagged : null;
        let tag = '';
        if (channels.includes(source) && campaigns.includes(campaign) &&
            ['social', 'video', 'email', 'referral', 'mensajeria'].includes(medium)) {
            label = [medium, source];
            tag = campaign;
        }
        if (!label && (internal || !ref)) {
            try {
                const prev = JSON.parse(sessionStorage.getItem(sessionKey));
                if (prev && Date.now() - prev.at < 1800000 &&
                    [...Object.values(sources).map(pair => pair[1]), ...channels, 'interno', 'otro', 'desconocido'].includes(prev.source)
                    && ['ia','buscador','social','portafolio','video','email','referral','mensajeria','sin_dato'].includes(prev.group)
                    && ['', ...campaigns].includes(prev.campaign)) {
                    return {source: prev.source, group: prev.group, campaign: prev.campaign};
                }
            } catch { /* El origen es opcional si el almacenamiento está restringido. */ }
        }
        label ??= sources[domain] || ['sin_dato', internal ? 'interno' : ref ? 'otro' : 'desconocido'];
        return {group: label[0], source: label[1], campaign: tag};
    }

    function gtag() { window.dataLayer.push(arguments); }
    function send(name, extra = {}) {
        if (!active || window[disabled]) return;
        try { sessionStorage.setItem(sessionKey, JSON.stringify({...attribution, at: Date.now()})); } catch {}
        gtag('event', name, {
            send_to: measurementId, page_location: canonical, page_referrer: safeReferrer,
            ed_pagina: section, ed_canal: attribution.group, ed_fuente: attribution.source,
            ed_campana: attribution.campaign || 'sin_campana', ...extra,
        });
    }

    const once = new Set();
    function unique(name, data, key = name) {
        if (active && !once.has(key)) {
            once.add(key);
            send(name, data);
        }
    }
    function offer() {
        if (section !== 'ix_trezzor') return;
        const node = document.querySelector('script[type="application/ld+json"]');
        try {
            const product = JSON.parse(node.textContent);
            const price = Number(product.offers.price);
            if (!Number.isFinite(price) || price <= 0 || product.offers.priceCurrency !== 'MXN') return;
            return {currency: 'MXN', value: price, items: [{
                item_id: 'ix_trezzor', item_name: 'IX-Trezzor', item_brand: 'Black Pearl Plugins',
                item_category: 'VST3', price, quantity: 1,
            }]};
        } catch { return; }
    }
    function start() {
        if (active || choice !== 'si') return;
        attribution = entry();
        window[disabled] = false;
        window.dataLayer ??= [];
        gtag('consent', 'default', {
            analytics_storage: 'denied', ad_storage: 'denied',
            ad_user_data: 'denied', ad_personalization: 'denied',
        });
        gtag('consent', 'update', {analytics_storage: 'granted'});
        const config = {
            send_page_view: false, allow_google_signals: false, allow_ad_personalization_signals: false,
            cookie_prefix: 'edstudio', cookie_domain: 'none', cookie_expires: 60 * 60 * 24 * 90,
            page_location: canonical, page_referrer: safeReferrer, page_title: document.title,
        };
        if (attribution.campaign) {
            config.campaign_source = attribution.source;
            config.campaign_medium = attribution.group;
            config.campaign_name = attribution.campaign;
        }
        // La etiqueta puede inicializar el destino al recibir «js», antes de procesar «config».
        // Desde el primer instante usa solo la URL limpia y espera nuestra única vista manual.
        gtag('set', config);
        gtag('js', new Date());
        gtag('config', measurementId, config);
        const script = document.createElement('script');
        script.async = true;
        script.referrerPolicy = 'no-referrer';
        script.src = 'https://www.googletagmanager.com/gtag/js?id=' + measurementId;
        document.head.append(script);
        active = true;
        send('page_view');
        const item = offer();
        if (item) send('view_item', item);
    }

    function stop() {
        window[disabled] = true;
        if (active) gtag('consent', 'update', {analytics_storage: 'denied'});
        active = false;
        try { sessionStorage.removeItem(sessionKey); } catch {}
        for (const part of document.cookie.split(';')) {
            const name = part.trim().split('=')[0];
            if (/^edstudio_+ga(?:_[a-zA-Z0-9_-]+)?$/.test(name)) {
                document.cookie = name + '=; Max-Age=0; Path=/; Secure; SameSite=Lax';
            }
        }
    }

    // El Index conserva su presentación. Solo mide si la persona ya aceptó en otra página.
    let render = () => {};
    if (section !== 'inicio') {
        const host = document.createElement('div');
        host.id = 'ed-preferencias';
        const ui = host.attachShadow({mode: 'open'});
        ui.innerHTML = '<style>' +
            ':host{all:initial;position:fixed;z-index:9990;left:12px;bottom:12px;bottom:max(12px,env(safe-area-inset-bottom));max-width:calc(100% - 24px);font:14px/1.5 system-ui,sans-serif;color:#f4f9ff}' +
            '*{box-sizing:border-box}[hidden]{display:none!important}section{background:#0e1c2b;border:1px solid #56728d;border-radius:14px;box-shadow:0 5px 32px #0005;padding:16px;width:min(365px,100%);max-height:55svh;overflow:auto}' +
            'p{margin:.45rem 0 1rem;color:#d1e1ef}strong{font-size:16px}.buttons{display:flex;gap:10px;flex-wrap:wrap}' +
            'button{border:1px solid #8db3ce;padding:8px 13px;cursor:pointer;border-radius:8px;color:#f8fbff;background:#13283d;font:600 14px/1.35 system-ui,sans-serif;flex:auto;min-height:40px}' +
            'button:hover{background:#204667}:focus-visible{outline:3px solid #7de6ff;outline-offset:3px}#change{padding:5px 10px;font-size:12px;min-height:32px}' +
            'details{margin-top:12px}summary{cursor:pointer;font-weight:600}summary,a{color:#9fe6ff}a{overflow-wrap:anywhere}details p{margin:.6rem 0}' +
            '</style><button id="change" type="button">Métricas</button>' +
            '<section role="region" aria-label="Preferencias de medición" hidden><strong>¿Permites medir esta visita?</strong>' +
            '<p>Con tu permiso, Ed Studios usa Google Analytics y cookies para saber cómo llegas y qué consultas. Puedes cambiar tu decisión en «Métricas».</p>' +
            '<div class="buttons"><button id="accept" type="button">Aceptar</button><button id="deny" type="button">Rechazar</button></div>' +
            '<details><summary>Privacidad y uso de cookies</summary>' +
            '<p>Si aceptas, Google recibe información técnica del navegador, identificadores de cookies, la página visitada, el origen conocido y acciones como escuchar una demo o abrir el contacto. Usamos los informes para mejorar los contenidos y los servicios. Desactivamos la personalización de anuncios en esta etiqueta.</p>' +
            '<p>Los eventos que preparamos no incluyen el texto de correos, archivos ni comprobantes de pago. Los reproductores de terceros funcionan por separado.</p>' +
            '<p>Tu elección se guarda en este navegador hasta que la cambies o borres los datos del sitio. Configuramos las cookies de medición por 90 días renovables y recordamos la fuente durante 30 minutos de inactividad en esta pestaña.</p>' +
            '<p>Rechazar permite seguir usando la web. Retirar el permiso detiene la medición y elimina las cookies de esta etiqueta en este navegador. No borra datos ya enviados.</p>' +
            '<p><a href="https://policies.google.com/technologies/partner-sites?hl=es" target="_blank" rel="noopener noreferrer">Cómo usa Google los datos</a> · <a href="mailto:edstudioscontact@gmail.com?subject=Privacidad">Consultar a Ed Studios</a></p>' +
            '</details></section>';
        document.body.append(host);
        const toggle = ui.querySelector('#change');
        const panel = ui.querySelector('section');
        const accept = ui.querySelector('#accept');
        const deny = ui.querySelector('#deny');
        render = (open = !choice) => {
            panel.hidden = !open;
            if (!open) panel.querySelector('details').open = false;
            if (open) panel.scrollTop = 0;
            toggle.hidden = open;
            deny.textContent = choice === 'si' ? 'Retirar permiso' : 'Rechazar';
            toggle.setAttribute('aria-label', choice === 'si' ? 'Métricas activadas. Cambiar preferencia' : 'Métricas desactivadas. Cambiar preferencia');
        };
        toggle.onclick = () => { render(true); accept.focus(); };
        const decide = value => {
            try { localStorage.setItem(consentKey, value); } catch {
                panel.querySelector('p').textContent = 'No se pudo guardar tu elección. La medición queda desactivada.';
                stop();
                return;
            }
            const restart = value === 'no' && active;
            choice = value;
            if (choice === 'si') start(); else stop();
            render(false);
            toggle.focus({preventScroll: true});
            if (restart) location.reload();
        };
        accept.onclick = () => decide('si');
        deny.onclick = () => decide('no');
        ui.addEventListener('keydown', e => {
            if (e.key === 'Escape') { render(false); toggle.focus({preventScroll: true}); }
        });
        render();
    }

    function sync() {
        let saved;
        try { saved = localStorage.getItem(consentKey); } catch { saved = ''; }
        if (choice === saved) return;
        choice = saved;
        if (choice !== 'si') stop();
        else start();
        render();
    }
    window.addEventListener('storage', sync);
    window.addEventListener('pageshow', sync);
    start();

    const heard = new Set();
    document.addEventListener('ed:demo', e => {
        if (!active || section !== 'ix_trezzor' || !['original', 'processed'].includes(e.detail)) return;
        heard.add(e.detail);
        unique('demo_start');
        if (heard.size === 2) unique('demo_compare');
    });
    document.addEventListener('ed:copy', () => {
        if (section === 'ffmpeg') unique('command_copy');
    });
    document.addEventListener('click', event => {
        if (!active || event.defaultPrevented || !event.isTrusted) return;
        const link = event.target.closest('a[href]');
        if (!link) return;
        if (section === 'inicio' && link.origin === origin && link.pathname === '/estudio/index.html') {
            unique(link.hash === '#contacto' ? 'quote_click' : 'studio_click');
        } else if (link.protocol === 'mailto:') {
            if (new URL(link.href).searchParams.get('subject') === 'Privacidad') return;
            const interest = section === 'ix_trezzor' ? 'plugin' :
                section === 'perla_negra' && link.closest('#cotizar') ? 'sesion' :
                section === 'estudio' ? 'estudio' : 'video';
            unique('contact_click', {ed_interes: interest}, 'contact_click:' + interest);
        } else if (link.origin === origin && link.pathname === '/tools/ix-trezzor/compra.html') {
            const item = offer();
            if (item) unique('begin_checkout', item);
        } else if (['youtube.com', 'www.youtube.com', 'youtu.be'].includes(link.hostname)) {
            unique('youtube_click');
        } else if (link.origin === origin && link.pathname === '/tools/IX-Trezzor.html' && section !== 'ix_trezzor') {
            unique('plugin_click');
        }
    });
    document.addEventListener('playing', event => {
        if (event.target.tagName !== 'VIDEO') return;
        if (section === 'perla_negra') unique('session_video_start');
        if (section === 'gaia') unique('story_video_start');
        if (section === 'ix_trezzor') unique('plugin_intro_start');
    }, true);
})();
