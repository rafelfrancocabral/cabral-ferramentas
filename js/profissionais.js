/* ============================================================
   Página pública de Profissionais
   ============================================================ */
(function () {
    'use strict';

    const SEGMENTS = ['Azulejista', 'Borracheiro', 'Calheiro', 'Carpinteiro', 'Eletricista', 'Encanador', 'Funileiro', 'Gesseiro', 'Higienizador de Ar', 'Marceneiro', 'Mecânico', 'Pedreiro', 'Pintor', 'Serralheiro', 'Vidraceiro'];

    function segmentSlug(segmento) {
        return String(segmento || '')
            .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-+|-+$/g, '') || 'outros';
    }

    const gridFeatured = document.getElementById('prosFeatured');
    const gridList = document.getElementById('prosList');
    const featuredSection = document.getElementById('prosFeaturedSection');
    const directorySub = document.getElementById('prosDirectorySub');
    const select = document.getElementById('prosSegment');

    const loadingEl = document.getElementById('prosLoading');
    const emptyEl = document.getElementById('prosEmpty');
    const emptyTextEl = document.getElementById('prosEmptyText');

    let all = [];
    let selected = new URLSearchParams(window.location.search).get('segmento') || 'all';

    function escapeHtml(s) {
        return String(s == null ? '' : s)
            .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    }

    function initials(name) {
        const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
        if (!parts.length) return '?';
        const first = parts[0][0] || '';
        const last = parts.length > 1 ? parts[parts.length - 1][0] : '';
        return (first + last).toUpperCase();
    }

    function clampRating(value) {
        const n = Number(value);
        if (!isFinite(n)) return 0;
        return Math.max(0, Math.min(5, n));
    }

    function starsHtml(rating) {
        const r = clampRating(rating);
        let html = '';
        for (let i = 1; i <= 5; i++) {
            const cls = r >= i - 0.25 ? 'fas fa-star'
                : r >= i - 0.75 ? 'fas fa-star-half-stroke'
                : 'far fa-star';
            html += `<i class="${cls}" aria-hidden="true"></i>`;
        }
        return html;
    }

    function ratingText(value) {
        return clampRating(value).toFixed(1).replace('.', ',');
    }

    function isPhone(raw) {
        return /^[0-9()+\s-]{10,}$/.test(String(raw || '').trim());
    }

    function telHref(telefone) {
        const digits = String(telefone || '').replace(/\D/g, '');
        if (digits.length < 10) return null;
        const withCountry = digits.startsWith('55') && digits.length >= 12 ? digits : '55' + digits;
        return 'tel:+' + withCountry;
    }

    function contactLink(contato) {
        const raw = String(contato || '').trim();
        if (!raw) return null;

        if (/^https?:\/\//i.test(raw)) {
            return { href: raw, icon: 'fas fa-link', label: 'Abrir contato' };
        }
        if (raw.includes('@')) {
            return { href: 'mailto:' + raw, icon: 'fas fa-envelope', label: 'Enviar e-mail' };
        }
        const digits = raw.replace(/\D/g, '');
        if (digits.length >= 10) {
            const withCountry = digits.startsWith('55') && digits.length >= 12 ? digits : '55' + digits;
            return {
                href: 'https://wa.me/' + withCountry + '?text=' + encodeURIComponent('Oi, encontrei seu perfil na Cabral Ferramentas, gostaria de um orçamento'),
                icon: 'fab fa-whatsapp',
                label: 'Falar no WhatsApp'
            };
        }
        return null;
    }

    function cardHtml(p) {
        const nome = escapeHtml(p.nome || 'Profissional');
        const segmento = escapeHtml(p.segmento || 'Profissional');
        const descricao = escapeHtml(p.descricao || '');
        const experiencia = escapeHtml(p.experiencia || '');
        const foto = p.foto_url ? escapeHtml(p.foto_url) : '';
        const regiao = escapeHtml(p.regiao || '');
        // Usa o campo telefone; se ainda não existir, aproveita o contato quando for um número.
        const telefone = String(p.telefone || '').trim() || (isPhone(p.contato) ? String(p.contato).trim() : '');
        const telefoneTexto = escapeHtml(telefone);
        const link = contactLink(p.contato) || contactLink(telefone);
        const contatoTexto = escapeHtml(p.contato || '');

        const avatar = `
            <span class="pros-avatar" aria-hidden="true">
                ${initials(p.nome)}
                ${foto ? `<img src="${foto}" alt="" loading="lazy" onerror="this.remove()">` : ''}
            </span>`;

        const facts = [];
        if (regiao) {
            facts.push(`<span class="pros-fact"><i class="fas fa-location-dot"></i> ${regiao}</span>`);
        }
        if (telefone) {
            const tel = telHref(telefone);
            facts.push(`<span class="pros-fact"><i class="fas fa-phone"></i> ${tel ? `<a href="${tel}">${telefoneTexto}</a>` : telefoneTexto}</span>`);
        }
        if (experiencia) {
            facts.push(`<span class="pros-fact"><i class="fas fa-briefcase"></i> ${experiencia}</span>`);
        }

        const segClass = segmentSlug(p.segmento);
        const nota = clampRating(p.avaliacao);
        const totalAvaliacoes = Math.max(0, parseInt(p.avaliacoes, 10) || 0);
        const notaTexto = ratingText(nota);

        const rating = nota > 0
            ? `<div class="pros-rating" aria-label="Nota ${notaTexto} de 5">
                    <span class="pros-stars">${starsHtml(nota)}</span>
                    <strong class="pros-rating-value">${notaTexto}</strong>
                    ${totalAvaliacoes ? `<span class="pros-rating-count">(${totalAvaliacoes})</span>` : ''}
                </div>`
            : `<div class="pros-rating is-empty">
                    <span class="pros-stars">${starsHtml(0)}</span>
                    <span class="pros-rating-count">Sem avaliações</span>
                </div>`;

        const contact = link
            ? `<a class="pros-contact" href="${link.href}" target="_blank" rel="noopener"><i class="${link.icon}"></i> ${link.label}</a>`
            : (contatoTexto
                ? `<span class="pros-contact is-static"><i class="fas fa-phone"></i> ${contatoTexto}</span>`
                : `<span class="pros-contact is-static"><i class="fas fa-circle-info"></i> Contato no balcão</span>`);

        const rateHref = 'https://wa.me/5512997144504?text=' + encodeURIComponent(
            `Olá! Quero avaliar o profissional ${p.nome || 'Profissional'}${p.segmento ? ' (' + p.segmento + ')' : ''}.\nNota (1 a 5): \nComentário: `
        );

        return `
            <article class="pros-card">
                <div class="pros-card-top">
                    ${avatar}
                    <div class="pros-card-id">
                        <h3>${nome}</h3>
                        <span class="pros-badge seg-${segClass}">${segmento}</span>
                        ${rating}
                    </div>
                </div>
                ${descricao ? `<p class="pros-desc">${descricao}</p>` : '<p class="pros-desc is-empty">Profissional parceiro da Cabral Ferramentas.</p>'}
                <div class="pros-card-bottom">
                    ${facts.length ? `<div class="pros-facts">${facts.join('')}</div>` : ''}
                    ${contact}
                    <a class="pros-rate" href="${rateHref}" target="_blank" rel="noopener"><i class="far fa-star"></i> Avaliar profissional</a>
                </div>
            </article>`;
    }

    function render() {
        const featured = all.filter(p => p.destaque).slice(0, 6);
        const list = selected === 'all' ? all : all.filter(p => p.segmento === selected);

        if (gridFeatured) {
            gridFeatured.innerHTML = featured.map(cardHtml).join('');
        }
        if (featuredSection) {
            featuredSection.style.display = (selected === 'all' && featured.length) ? '' : 'none';
        }

        if (gridList) {
            gridList.innerHTML = list.map(cardHtml).join('');
        }


        if (directorySub) {
            directorySub.textContent = selected === 'all'
                ? 'Todos os profissionais cadastrados na rede.'
                : `Mostrando profissionais de ${selected}.`;
        }

        if (emptyEl) {
            const show = !list.length;
            emptyEl.style.display = show ? '' : 'none';
            if (show && emptyTextEl) {
                emptyTextEl.textContent = selected === 'all'
                    ? 'Ainda não há profissionais cadastrados. Fale com a Cabral para indicar alguém.'
                    : `Ainda não há profissionais cadastrados em ${selected}.`;
            }
        }
    }

    function fillSegments() {
        if (!select) return;
        const extras = [...new Set(all.map(p => (p.segmento || '').trim()).filter(Boolean))]
            .filter(s => !SEGMENTS.includes(s));
        const options = SEGMENTS.concat(extras);
        select.innerHTML = '<option value="all">Todos os segmentos</option>' +
            options.map(s => `<option value="${escapeHtml(s)}">${escapeHtml(s)}</option>`).join('');
        select.value = options.includes(selected) || selected === 'all' ? selected : 'all';
        if (select.value === 'all') selected = 'all';
    }

    function syncUrl() {
        try {
            const url = new URL(window.location.href);
            if (selected === 'all') url.searchParams.delete('segmento');
            else url.searchParams.set('segmento', selected);
            history.replaceState(null, '', url.pathname + (url.search ? url.search : '') + url.hash);
        } catch (e) {}
    }

    async function load() {
        try {
            const { data, error } = await db
                .from(SUPABASE_PROFISSIONAIS_TABLE)
                .select('*')
                .eq('ativo', true)
                .order('ordem', { ascending: true })
                .order('nome', { ascending: true });

            if (error) throw error;
            all = Array.isArray(data) ? data : [];
        } catch (err) {
            all = [];
            const msg = String(err && err.message ? err.message : err);
            if (!/PGRST205|Could not find the table/i.test(msg)) {
                console.error('Erro ao carregar profissionais:', msg);
            }
        } finally {
            if (loadingEl) loadingEl.style.display = 'none';
            fillSegments();
            render();
        }
    }

    if (select) {
        select.addEventListener('change', () => {
            selected = select.value || 'all';
            syncUrl();
            render();
        });
    }

    // Menu mobile
    const mobileMenuBtn = document.getElementById('mobileMenuBtn');
    const navLinks = document.getElementById('navLinks');
    if (mobileMenuBtn && navLinks) {
        mobileMenuBtn.addEventListener('click', () => {
            mobileMenuBtn.classList.toggle('active');
            navLinks.classList.toggle('active');
        });
        navLinks.querySelectorAll('a').forEach(link => {
            link.addEventListener('click', () => {
                mobileMenuBtn.classList.remove('active');
                navLinks.classList.remove('active');
            });
        });
    }

    // Contador do carrinho (somente leitura)
    try {
        const cart = JSON.parse(localStorage.getItem('cabral_cart') || '[]');
        const badge = document.getElementById('cartBadge');
        const count = Array.isArray(cart) ? cart.reduce((s, i) => s + (Number(i.qty) || 0), 0) : 0;
        if (badge) {
            badge.textContent = count;
            badge.style.display = count > 0 ? 'flex' : 'none';
        }
    } catch (e) {}

    // Cadastro de profissional (modal -> WhatsApp)
    const cadModal = document.getElementById('prosCadastroModal');
    const cadBtn = document.getElementById('btnQueroCadastrar');
    const cadClose = document.getElementById('prosCadastroClose');
    const cadCancel = document.getElementById('prosCadastroCancel');
    const cadForm = document.getElementById('prosCadastroForm');
    const cadSegmento = document.getElementById('cadSegmento');

    function fillCadastroSegments() {
        if (!cadSegmento) return;
        const extras = [...new Set(all.map(p => (p.segmento || '').trim()).filter(Boolean))].filter(s => !SEGMENTS.includes(s));
        const options = SEGMENTS.concat(extras);
        cadSegmento.innerHTML = '<option value="">Selecione o segmento</option>' +
            options.map(seg => `<option value="${escapeHtml(seg)}">${escapeHtml(seg)}</option>`).join('');
    }

    function openCadastroModal() {
        fillCadastroSegments();
        if (cadModal) {
            cadModal.classList.add('active');
            cadModal.setAttribute('aria-hidden', 'false');
            document.body.style.overflow = 'hidden';
        }
    }
    function closeCadastroModal() {
        if (cadModal) {
            cadModal.classList.remove('active');
            cadModal.setAttribute('aria-hidden', 'true');
            document.body.style.overflow = '';
        }
    }

    cadBtn?.addEventListener('click', (e) => { e.preventDefault(); openCadastroModal(); });
    cadClose?.addEventListener('click', closeCadastroModal);
    cadCancel?.addEventListener('click', closeCadastroModal);
    cadModal?.addEventListener('click', (e) => { if (e.target === cadModal) closeCadastroModal(); });

    cadForm?.addEventListener('submit', (e) => {
        e.preventDefault();
        const nome = (document.getElementById('cadNome')?.value || '').trim();
        const telefone = (document.getElementById('cadTelefone')?.value || '').trim();
        const segmento = (document.getElementById('cadSegmento')?.value || '').trim();
        const experiencia = (document.getElementById('cadExperiencia')?.value || '').trim();
        const local = (document.getElementById('cadLocal')?.value || '').trim();
        if (!nome || !telefone || !segmento || !experiencia || !local) return;

        const msg = `Olá! Quero me cadastrar como profissional na Cabral Ferramentas.\n\n` +
            `Nome: ${nome}\n` +
            `Telefone: ${telefone}\n` +
            `Segmento: ${segmento}\n` +
            `Anos de experiência: ${experiencia}\n` +
            `Local que atende: ${local}`;

        const url = 'https://wa.me/5512997144504?text=' + encodeURIComponent(msg);
        window.open(url, '_blank');
        closeCadastroModal();
        cadForm.reset();
    });

    load();
})();
