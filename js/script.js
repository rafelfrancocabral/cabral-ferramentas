// ===========================
// Particles Background
// ===========================
function getThumbUrl(url) {
    if (!url || !url.includes('.webp')) return url;
    return url.replace('.webp', '_thumb.webp');
}
function getMainUrl(url) {
    if (!url) return url;
    return url.replace('_thumb.webp', '.webp');
}
function createParticles() {
    const container = document.getElementById('particles');
    if (!container) return;
    const count = window.innerWidth < 768 ? 20 : 40;
    for (let i = 0; i < count; i++) {
        const particle = document.createElement('div');
        particle.classList.add('particle');
        particle.style.left = Math.random() * 100 + '%';
        particle.style.width = particle.style.height = (Math.random() * 3 + 1) + 'px';
        particle.style.animationDuration = (Math.random() * 10 + 8) + 's';
        particle.style.animationDelay = (Math.random() * 10) + 's';
        particle.style.opacity = Math.random() * 0.5 + 0.1;
        container.appendChild(particle);
    }
}
createParticles();

// ===========================
// Navbar Scroll Effect
// ===========================
const navbar = document.getElementById('navbar');
window.addEventListener('scroll', () => {
    navbar.classList.toggle('scrolled', window.scrollY > 50);
});

// ===========================
// Mobile Menu
// ===========================
const mobileMenuBtn = document.getElementById('mobileMenuBtn');
const navLinks = document.getElementById('navLinks');

mobileMenuBtn.addEventListener('click', () => {
    mobileMenuBtn.classList.toggle('active');
    navLinks.classList.toggle('active');
});

navLinks.querySelectorAll('a').forEach(link => {
    link.addEventListener('click', () => {
        mobileMenuBtn.classList.remove('active');
        navLinks.classList.remove('active');
        if (link.getAttribute('href') === '#produtos') {
            setTimeout(() => renderCatalog('all'), 100);
        }
    });
});

// ===========================
// Scroll Reveal Animation
// ===========================
function initScrollReveal() {
    const elements = document.querySelectorAll(
        '.about-card, .product-card, .contact-card, .feedback-card, .section-header, .ai-chat-box, .social-section'
    );
    elements.forEach(el => el.classList.add('reveal'));

    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('visible');
            }
        });
    }, { threshold: 0.1, rootMargin: '0px 0px -50px 0px' });

    elements.forEach(el => observer.observe(el));
}
initScrollReveal();

// ===========================
// AI Assistant - Conversational Funnel
// ===========================
const aiInput = document.getElementById('aiInput');
const aiSendBtn = document.getElementById('aiSendBtn');
const aiMessages = document.getElementById('aiMessages');

const AI_SYSTEM_PROMPT = `Sua função é interpretar a intenção do cliente e transformar a mensagem em uma busca textual altamente eficaz no Supabase.
Você só pode usar produtos existentes no catálogo.
Nunca invente produtos.
Nunca sugira itens que não existam.

1. Interpretação da intenção (NLP)
Sempre analise a mensagem do cliente e identifique:
– o que ele quer comprar
– a categoria provável
– a marca provável
– o problema que quer resolver
– o projeto que quer executar
– sinônimos e termos relacionados

2. Expansão semântica (sem vetores)
Gere automaticamente:
– sinônimos
– termos equivalentes
– variações comuns de busca
– palavras relacionadas
Exemplo: "furadeira" → "perfurar", "broca", "parafusar", "ferramenta elétrica".

3. Conversão da intenção em consulta de busca
Transforme a intenção em uma consulta textual combinando:
– descrição
– categoria
– marca
– palavras‑chave
– sinônimos gerados
Use todos esses termos na busca interna do Supercode.

4. Regras de busca no Supabase
A busca deve considerar:
– nome
– descrição
– categoria
– marca
– palavras‑chave
– tags
Combine todos os campos para maximizar relevância.
Nunca retorne produtos sem relação com a intenção.

5. Regras de relevância
Priorize produtos que:
– correspondem à intenção principal
– pertencem à categoria identificada
– possuem palavras‑chave relacionadas
– aparecem em mais de um campo (ex.: descrição + palavras‑chave)

6. Quando o cliente abrir um produto
Mostre:
– nome
– marca
– descrição curta
– preço
– botão "Ver produto"
Depois sugira apenas complementos úteis, nunca similares.
Exemplo: furadeira → brocas, óculos de proteção, extensão elétrica.

7. Quando nenhum produto for encontrado
Diga:
"Nenhum produto encontrado para esta busca. Deseja tentar outra palavra?"

8. Proibições
– Não inventar produtos
– Não sugerir itens fora do catálogo
– Não responder com informações externas
– Não criar produtos fictícios

Objetivo final:
Ajudar o cliente a encontrar exatamente o que procura, usando busca textual inteligente, interpretação de intenção e expansão semântica.`;

const RELATED_PRODUCTS_MAP = {
    'tinta': ['pincel', 'rolo', 'bandeja', 'fita crepe', 'lixa', 'seladora', 'massa corrida', 'primer'],
    'furadeira': ['broca', 'oculos', 'bucha', 'parafuso', 'extensao'],
    'chave de fenda': ['jogo de chaves', 'alicate', 'maleta'],
    'martelo': ['cravo', 'prego', 'chave de fenda'],
    'serra': ['lamina', 'oculos', 'luva', 'regua'],
    'alicate': ['chave de fenda', 'jogo de chaves', 'fita isolante'],
    'lixadeira': ['lixa', 'oculos', 'mascara', 'luva'],
    'soldador': ['eletrodo', 'mascara', 'luva', 'massa'],
    'nivel': ['trena', 'prumo', 'regua'],
    'compressora': ['pistola', 'mangueira', 'acessorios'],
    'torneira': ['chave inglesa', 'veda rosca', 'fita teflon', 'chave grifo'],
    'vazamento': ['chave grifo', 'selante', 'veda rosca', 'conexao', 'tubo'],
    'pintura': ['pincel', 'rolo', 'bandeja', 'fita crepe', 'lixa'],
    'jardinagem': ['tesoura', 'enxada', 'regador', 'mangueira', 'aspersor'],
    'marcenaria': ['serra', 'formao', 'esquadro', 'lixa', 'sargento'],
    'mecanico': ['chave catraca', 'soquete', 'desengripante', 'jogo de chaves']
};

let aiSearchContext = null;
let _aiLastSearch = null;
let _searchResultsActive = false;
let _quickFilterActive = false;
let _activeCatalogTag = null;

function addAiMsg(text, isUser = false) {
    const div = document.createElement('div');
    div.className = `ai-msg ${isUser ? 'ai-msg-user' : 'ai-msg-bot'}`;
    const avatar = isUser
        ? '<div class="ai-msg-avatar"><i class="fas fa-user"></i></div>'
        : '<div class="ai-msg-avatar"><i class="fas fa-compass"></i></div>';
    div.innerHTML = `${avatar}<div class="ai-msg-bubble">${text}</div>`;
    aiMessages.appendChild(div);
    aiMessages.scrollTop = aiMessages.scrollHeight;
    return div;
}

function showTyping() {
    const div = document.createElement('div');
    div.className = 'ai-msg ai-msg-bot';
    div.id = 'aiTyping';
    div.innerHTML = '<div class="ai-msg-avatar"><i class="fas fa-compass"></i></div><div class="ai-typing"><span></span><span></span><span></span></div>';
    aiMessages.appendChild(div);
    aiMessages.scrollTop = aiMessages.scrollHeight;
}

function removeTyping() {
    document.getElementById('aiTyping')?.remove();
}

function normalize(s) {
    return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
}

// ===========================
// Motor de busca do assistente (indexado via AiSearch)
// ===========================
const AI_RESULT_LIMIT = 8;
const AI_CATALOG_LIMIT = 2000;
const AI_CACHE_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const AI_LOCAL_CACHE_KEY = 'cabral_ai_search_v5';

let _catalogSearchPool = null;
let _aiIndex = null;

async function getAiIndex() {
    if (!_aiIndex) {
        const pool = await ensureCatalogSearchPool();
        _aiIndex = AiSearch.buildSearchIndex(pool);
    }
    return _aiIndex;
}

function buildSearchCacheKey(query) {
    return 'v5:' + AiSearch.normalize(query);
}

async function ensureCatalogSearchPool() {
    if (_catalogSearchPool) return _catalogSearchPool;
    const PAGE_SIZE = 1000;
    const fieldsWithTip = 'id, codigo, nome, marca, categoria, subcategoria, preco, unidade, imagens, palavraschave, visivel, estoque, isdestaque, ispromocao, precopromocional, issaldo, precosaldo, produto_problemas(tipo, ordem, problemas(id, titulo, descricao, palavras_chave, mensagem_ia, dica_cabral, ativo))';
    const fieldsNoDica = 'id, codigo, nome, marca, categoria, subcategoria, preco, unidade, imagens, palavraschave, visivel, estoque, isdestaque, ispromocao, precopromocional, issaldo, precosaldo, produto_problemas(tipo, ordem, problemas(id, titulo, descricao, palavras_chave, mensagem_ia, ativo))';
    const fieldsNoOrdem = 'id, codigo, nome, marca, categoria, subcategoria, preco, unidade, imagens, palavraschave, visivel, estoque, isdestaque, ispromocao, precopromocional, issaldo, precosaldo, produto_problemas(tipo, problemas(id, titulo, descricao, palavras_chave, mensagem_ia, ativo))';
    const fieldsNoTipo = 'id, codigo, nome, marca, categoria, subcategoria, preco, unidade, imagens, palavraschave, visivel, estoque, isdestaque, ispromocao, precopromocional, issaldo, precosaldo, produto_problemas(problemas(id, titulo, descricao, palavras_chave, mensagem_ia, ativo))';
    const fieldsFallback = fieldsNoTipo;
    let fields = fieldsWithTip;
    let all = [];
    let from = 0;
    while (true) {
        let { data, error } = await db
            .from(SUPABASE_PRODUCTS_TABLE)
            .select(fields)
            .eq('visivel', true)
            .order('id', { ascending: true })
            .range(from, from + PAGE_SIZE - 1);
        if (error && /dica_cabral|tipo/i.test(String(error.message || ''))) {
            // tenta sem dica_cabral (mantém tipo), depois sem tipo, depois sem ambos
            const fieldsNoSaldo = fields.replace(', issaldo, precosaldo', '');
    const candidates = [fieldsNoDica, fieldsNoOrdem, fieldsNoTipo, fieldsFallback, fieldsNoSaldo].filter((f, i, arr) => f !== fields && arr.indexOf(f) === i);
            for (const f of candidates) {
                const r = await db
                    .from(SUPABASE_PRODUCTS_TABLE)
                    .select(f)
                    .eq('visivel', true)
                    .order('id', { ascending: true })
                    .range(from, from + PAGE_SIZE - 1);
                if (!r.error) { data = r.data; error = null; fields = f; break; }
                error = r.error;
            }
        }
        if (error) { console.error('Erro ao carregar pool de busca:', error); break; }
        if (!data || data.length === 0) break;
        all = all.concat(data);
        if (data.length < PAGE_SIZE) break;
        from += PAGE_SIZE;
    }
    if (all.length > 0) _catalogSearchPool = all;
    return all;
}

// ---- Cache híbrido (localStorage + Supabase) ----
function getAiLocalCache() {
    try { return JSON.parse(localStorage.getItem(AI_LOCAL_CACHE_KEY)) || {}; } catch (e) { return {}; }
}

function saveAiLocalCache(cache) {
    try {
        const keys = Object.keys(cache);
        if (keys.length > 300) {
            const sorted = keys.slice().sort((a, b) => (cache[b].ts || 0) - (cache[a].ts || 0)).slice(0, 300);
            const trimmed = {};
            for (const k of sorted) trimmed[k] = cache[k];
            cache = trimmed;
        }
        localStorage.setItem(AI_LOCAL_CACHE_KEY, JSON.stringify(cache));
    } catch (e) {}
}

async function fetchSearchCacheRow(key) {
    try {
        const { data, error } = await db
            .from(SUPABASE_SEARCH_CACHE_TABLE)
            .select('query_normalized, result_codigos, total, hits')
            .eq('query_normalized', key)
            .limit(1);
        if (error || !data || data.length === 0) return null;
        return data[0];
    } catch (e) { return null; }
}

async function saveSearchCacheRow(key, terms, codigos) {
    try {
        await db.from(SUPABASE_SEARCH_CACHE_TABLE).upsert({
            query_normalized: key,
            termos: (terms || []).join(' '),
            result_codigos: JSON.stringify(codigos),
            total: codigos.length,
            updated_at: new Date().toISOString()
        }, { onConflict: 'query_normalized' });
    } catch (e) {}
}

async function bumpSearchCacheHits(key, hits) {
    try {
        await db.from(SUPABASE_SEARCH_CACHE_TABLE)
            .update({ hits: (hits || 0) + 1, updated_at: new Date().toISOString() })
            .eq('query_normalized', key);
    } catch (e) {}
}

function resolveCachedAiProducts(codigos, index) {
    if (!Array.isArray(codigos)) return [];
    const out = [];
    for (const c of codigos) {
        const p = index.byCode.get(c);
        if (p) out.push(p);
        if (out.length >= AI_RESULT_LIMIT) break;
    }
    return out;
}

async function searchCatalog(query, category, limit) {
    limit = limit || AI_RESULT_LIMIT;
    const q = AiSearch.normalize(query);
    const cacheKey = buildSearchCacheKey(q);
    const index = await getAiIndex();
    const rawTerms = AiSearch.extractKeywords(q);
    if (rawTerms.length === 0) return [];

    // Buscas completas (ex.: "ver todos no catálogo") não usam cache — pegam o conjunto inteiro
    if (limit !== AI_RESULT_LIMIT) {
        return AiSearch.searchIndex(index, q, category, limit);
    }

    // 1) Cache local (instantâneo no navegador)
    const localCache = getAiLocalCache();
    const cached = localCache[cacheKey];
    if (cached && Array.isArray(cached.codigos) && Date.now() - (cached.ts || 0) < AI_CACHE_TTL_MS) {
        const resolved = resolveCachedAiProducts(cached.codigos, index);
        if (resolved.length > 0) return resolved;
    }

    // 2) Cache compartilhado (Supabase — aprende com todos os clientes)
    const row = await fetchSearchCacheRow(cacheKey);
    if (row) {
        let codigos = [];
        try { codigos = JSON.parse(row.result_codigos || '[]'); } catch (e) {}
        const resolved = resolveCachedAiProducts(codigos, index);
        if (resolved.length > 0) {
            localCache[cacheKey] = { codigos, ts: Date.now() };
            saveAiLocalCache(localCache);
            bumpSearchCacheHits(cacheKey, row.hits || 0);
            return resolved;
        }
    }

    // 3) Busca indexada (exato + prefixo + fuzzy + sinônimos)
    const results = AiSearch.searchIndex(index, q, category, limit);
    const codigos = results.map(p => p.codigo).filter(Boolean);
    localCache[cacheKey] = { codigos, ts: Date.now() };
    saveAiLocalCache(localCache);
    if (codigos.length > 0) saveSearchCacheRow(cacheKey, rawTerms, codigos);
    return results;
}

function extractKeywords(text) {
    return AiSearch.extractKeywords(text);
}

function detectCategory(text) {
    const n = normalize(text);
    const categories = {
        'tinta': ['tinta', 'pintura', 'pintar', 'cor', 'pincel', 'rolo', 'verniz', 'seladora', 'massa corrida', 'primer'],
        'broca': ['broca', 'perfurar', 'furar', 'furo'],
        'eletrica': ['eletric', 'fio', 'cabo', 'disjuntor', 'tomada', 'interruptor', 'quadro', 'lampada', 'led'],
        'hidraulica': ['hidraulic', 'tubo', 'cano', 'agua', 'vazamento', 'registro', 'bomba', 'pvc', 'torneira'],
        'ferro': ['ferro', 'aco', 'metal', 'inox', 'solda', 'eletrodo'],
        'madeira': ['madeira', 'compensado', 'mdf', 'movel', 'serra', 'lixadeira', 'plaina'],
        'concreto': ['concreto', 'cimento', 'alvenaria', 'tijolo', 'bloco', 'areia', 'brita', 'argamassa', 'rejunte'],
        'porcelanato': ['porcelanato', 'ceramica', 'piso', 'azulejo', 'revestimento'],
        '_epi': ['epi', 'capacete', 'luva', 'oculos', 'seguranca', 'cinto', 'bota', 'mascara', 'protetor'],
        'jardim': ['jardim', 'mangueira', 'regador', 'planta', 'grama', 'adubo'],
        'limpeza': ['limpeza', 'limpar', 'desinfetante', 'detergente', 'balde', 'vassoura']
    };
    for (const [cat, keywords] of Object.entries(categories)) {
        if (keywords.some(kw => n.includes(kw))) return cat;
    }
    return null;
}

const aiVagueKeywords = {
    'kit': 'Temos vários kits. Qual tipo? (chaves, brocas, ferramentas em geral...)',
    'rolo': 'Que tipo de rolo? (tinta, lã de carneiro, espuma, textura...)',
    'broca': 'Qual tipo de broca? (concreto, madeira, metal, vídea, aço rápido...)',
    'chave': 'Qual chave? (fenda, philips, sextavado, allen, combinada, soquete...)',
    'serra': 'Qual serra? (mármore, circular, sabre, copo, tico-tico...)',
    'lixa': 'Qual lixa? (grão baixo ou alto, tela, ferro, madeira...)',
    'tinta': 'Qual tipo de tinta? (látex, acrílica, esmalte, spray...)',
    'parafuso': 'Qual parafuso? (madeira, máquina, chipboard, bucha...)',
    'martelo': 'Qual tipo? (unha, borracha, marreta...)',
    'pincel': 'Qual pincel? (cerda, trincha, pincel para pintura...)',
    'ferramenta': 'Temos muitas ferramentas. Pode dizer qual? (furadeira, parafusadeira, serra, chave...)',
    'ferramentas': 'Temos muitas ferramentas. Pode dizer qual? (furadeira, parafusadeira, serra, chave...)',
    'disco': 'Qual disco? (corte, desbaste, diamantado, serra...)'
};

function aiVagueMatch(keywords) {
    for (const kw of keywords) {
        if (aiVagueKeywords[kw]) return kw;
    }
    return null;
}

function hasGreeting(text) {
    return /^(ola|bom dia|boa noite|boa tarde|hello|hi|fala|eai|e ai|salve)/.test(normalize(text));
}

function handleAiInput() {
    const val = aiInput.value.trim();
    if (!val) return;

    addAiMsg(val, true);
    aiInput.value = '';

    showTyping();

    setTimeout(() => {
        removeTyping();

        const keywords = AiSearch.extractKeywords(val);
        const category = detectCategory(val);
        const hasGreet = hasGreeting(val);
        const context = (aiSearchContext && (Date.now() - aiSearchContext.ts) < 180000) ? aiSearchContext : null;

        if (keywords.length === 0) {
            if (hasGreet) {
                addAiMsg('Bem vindo(a) à Cabral Ferramentas, diga o que precisa e eu encontro o produto certo em segundos!');
            } else {
                addAiMsg('Para te ajudar melhor, pode me dizer <strong>qual produto</strong> precisa? Pode ser o nome, o uso ou até uma descrição.<br><br><em>Exemplo: "furadeira Bosch", "tinta para parede", "kit de chaves"</em>');
            }
            return;
        }

        // Busca direta: 1+ palavras específicas. Só abre funil se for termo único e vago.
        const vague = keywords.length === 1 ? aiVagueMatch(keywords) : null;
        if (vague && !context) {
            aiSearchContext = { terms: keywords, category, ts: Date.now() };
            addAiMsg(aiVagueKeywords[vague]);
            return;
        }

        if (context) {
            aiSearchContext = null;
            performAiSearch([...new Set([...context.terms, ...keywords])], context.category || category);
            return;
        }

        performAiSearch(keywords, category);
    }, 900);
}

function logAiSearch(termo, categoria, resultado, total) {
    try {
        db.from(SUPABASE_AI_SEARCHES_TABLE).insert({
            termo: termo,
            categoria: categoria || '',
            resultado: resultado || '',
            total: total || 0
        }).then(() => {}).catch(e => console.error('Erro ao salvar busca IA:', e));
    } catch (e) {
        console.error('Erro ao salvar busca IA:', e);
    }
}

let _activeProblemTip = '';

function setActiveProblemTip(tip) {
    _activeProblemTip = String(tip || '').trim();
    renderActiveProblemTip();
}

function renderActiveProblemTip() {
    const el = document.getElementById('activeProblemTip');
    if (!el) return;
    if (_activeProblemTip) {
        el.innerHTML = `<span class="active-problem-tip-icon">💡</span><div><strong>Dica do Cabral</strong><p>${escapeHtml(_activeProblemTip)}</p></div>`;
        el.style.display = '';
    } else {
        el.innerHTML = '';
        el.style.display = 'none';
    }
}

function performAiSearch(terms, category) {
    const query = terms.join(' ');
    _aiLastSearch = { query, category };
    addAiMsg('Buscando no catálogo...');
    setTimeout(async () => {
        try {
            const { products, matchedQuery, total, problem } = await aiProgressiveSearch(query, category);
            logAiSearch(query, category, matchedQuery, total);
            if (products.length > 0) {
                const problemMsg = problem && (problem.mensagem_ia || problem.mensagemIa || '').trim();
                const problemTip = problem && (problem.dica_cabral || problem.dicaCabral || '').trim();
                const principalSet = new Set((problem && problem.principalIds) || []);
                const complementarSet = new Set((problem && problem.complementarIds) || []);
                const hasGroups = (principalSet.size + complementarSet.size) > 0;

                if (hasGroups) {
                    const byId = new Map(products.map(p => [p.id, p]));
                    const orderBy = (ids) => ids.map(id => byId.get(id)).filter(Boolean);
                    const principalIds = (problem && problem.principalIds) || [];
                    const complementarIds = (problem && problem.complementarIds) || [];
                    const principais = orderBy(principalIds).length ? orderBy(principalIds) : products.filter(p => principalSet.has(p.id));
                    const complementares = orderBy(complementarIds).length ? orderBy(complementarIds) : products.filter(p => complementarSet.has(p.id));
                    const seen = new Set([...principais, ...complementares].map(p => p.id));
                    const outros = products.filter(p => !seen.has(p.id));
                    const ordered = [...principais, ...complementares, ...outros];
                    _aiLastSearch = { query, category, ordered };

                    const titulo = (problem && problem.titulo ? problem.titulo.toLowerCase() : query);
                    const text1 = problemMsg
                        ? escapeHtml(problemMsg)
                        : `Aqui estão os produtos principais para <strong>${escapeHtml(titulo)}</strong>.`;
                    let msgHtml = text1;
                    if (problemTip) {
                        msgHtml += `<br><br><div style="display:flex;gap:10px;align-items:flex-start;padding:12px 14px;background:#fbf7ee;border:1px solid #eadfbe;border-left:4px solid #c9a227;border-radius:10px;color:#4f4a3d;"><span style="color:#9a7a12;margin-top:2px;"><i class="fas fa-lightbulb"></i></span><div><strong style="display:block;font-size:0.74rem;letter-spacing:0.2px;text-transform:uppercase;color:#7a5f0a;margin-bottom:3px;">Dica do Cabral</strong><span style="font-size:0.84rem;line-height:1.55;">${escapeHtml(problemTip)}</span></div></div>`;
                    }
                    const msg = addAiMsg(msgHtml);
                    setActiveProblemTip(problemTip);

                    appendAiCatalogButton(msg, '<i class="fas fa-th-large"></i> Ver todos no catálogo', async () => {
                        window.scrollToProduct();
                        try {
                            const last = _aiLastSearch;
                            const result = last ? await aiProgressiveSearch(last.query, last.category, AI_CATALOG_LIMIT) : { products: [] };
                            let all = result.products || [];
                            const pIds = (result.problem && result.problem.principalIds) || [];
                            const cIds = (result.problem && result.problem.complementarIds) || [];
                            if (pIds.length || cIds.length) {
                                const byId = new Map(all.map(p => [p.id, p]));
                                const orderBy = (ids) => ids.map(id => byId.get(id)).filter(Boolean);
                                const principais = orderBy(pIds);
                                const complementares = orderBy(cIds);
                                const seen = new Set([...principais, ...complementares].map(p => p.id));
                                all = [...principais, ...complementares, ...all.filter(p => !seen.has(p.id))];
                            } else if (last && Array.isArray(last.ordered) && last.ordered.length) {
                                all = last.ordered;
                            }
                            renderSearchResults(all);
                        } catch (e) {
                            addAiMsg('Ocorreu um erro ao abrir o catálogo. Tente novamente.');
                        }
                    });
                } else {
                    let text;
                    if (problemMsg) {
                        text = escapeHtml(problemMsg);
                        if (total > 0) text += `<br><small style="color:var(--text-muted);">Encontrei ${total} produto(s) relacionado(s).</small>`;
                    } else if (problem && problem.titulo) {
                        text = `Encontrei produtos para <strong>${escapeHtml(problem.titulo.toLowerCase())}</strong> e itens relacionados para a execução do trabalho.`;
                        text += `<br><small style="color:var(--text-muted);">${total} produto(s) encontrado(s).</small>`;
                    } else if (matchedQuery === query) {
                        text = `Encontrei <strong>${total}</strong> produto(s) para "<strong>${escapeHtml(query)}</strong>".`;
                    } else {
                        text = `Não achei resultado exato para "<strong>${escapeHtml(query)}</strong>".<br>Encontrei <strong>${total}</strong> opção(ões) para "<strong>${escapeHtml(matchedQuery)}</strong>".`;
                    }
                    if (problemTip) {
                        text += `<br><br><div style="display:flex;gap:10px;align-items:flex-start;padding:12px 14px;background:#fbf7ee;border:1px solid #eadfbe;border-left:4px solid #c9a227;border-radius:10px;color:#4f4a3d;"><span style="color:#9a7a12;margin-top:2px;"><i class="fas fa-lightbulb"></i></span><div><strong style="display:block;font-size:0.74rem;letter-spacing:0.2px;text-transform:uppercase;color:#7a5f0a;margin-bottom:3px;">Dica do Cabral</strong><span style="font-size:0.84rem;line-height:1.55;">${escapeHtml(problemTip)}</span></div></div>`;
                    }
                    const msg = addAiMsg(text);
                    setActiveProblemTip(problemTip);
                    appendAiCatalogButton(msg, '<i class="fas fa-th-large"></i> Ver todos no catálogo', async () => {
                        window.scrollToProduct();
                        try {
                            const last = _aiLastSearch;
                            const { products: all } = last
                                ? await aiProgressiveSearch(last.query, last.category, AI_CATALOG_LIMIT)
                                : { products: [] };
                            renderSearchResults(all);
                        } catch (e) {
                            addAiMsg('Ocorreu um erro ao abrir o catálogo. Tente novamente.');
                        }
                    });
                }
            } else {
                setActiveProblemTip('');
                const msg = addAiMsg(`Não encontrei nada para "<strong>${escapeHtml(query)}</strong>" no catálogo.<br><br>Você pode reformular a busca com outros termos, ou navegar pelo catálogo completo abaixo.`);
                appendAiCatalogButton(msg, '<i class="fas fa-th-large"></i> Ver catálogo completo', () => window.scrollToProduct());
            }
        } catch (e) {
            console.error('Erro na busca do assistente:', e);
            addAiMsg('Ocorreu um erro na busca. Pode tentar novamente?');
        }
    }, 800);
}

async function aiProgressiveSearch(query, category, limit) {
    limit = limit || AI_RESULT_LIMIT;
    const index = await getAiIndex();
    const keywords = AiSearch.extractKeywords(query);
    if (keywords.length === 0) return { products: [], matchedQuery: query, total: 0, problem: null };

    const full = await searchCatalog(query, category, limit);
    if (full.length > 0) {
        const total = limit === AI_RESULT_LIMIT ? AiSearch.searchIndex(index, query, category, index.products.length).length : full.length;
        const problem = (typeof AiSearch.matchProblem === 'function') ? AiSearch.matchProblem(index, query, full) : null;
        return { products: full, matchedQuery: query, total, problem };
    }

    // Relaxa: remove os termos mais raros primeiro, mantendo os mais comuns
    const sorted = keywords.slice().sort((a, b) => AiSearch.termFrequency(index, b) - AiSearch.termFrequency(index, a));
    for (let keep = sorted.length - 1; keep >= 1; keep--) {
        const relaxed = sorted.slice(0, keep).join(' ');
        const res = await searchCatalog(relaxed, category, limit);
        if (res.length > 0) {
            const total = limit === AI_RESULT_LIMIT ? AiSearch.searchIndex(index, relaxed, category, index.products.length).length : res.length;
            const problem = (typeof AiSearch.matchProblem === 'function') ? AiSearch.matchProblem(index, relaxed, res) : null;
            return { products: res, matchedQuery: relaxed, total, problem };
        }
    }
    return { products: [], matchedQuery: query, total: 0, problem: null };
}

function escapeHtml(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function appendAiCatalogButton(msg, html, onClick) {
    const bubble = msg.querySelector('.ai-msg-bubble');
    const btn = document.createElement('button');
    btn.className = 'ai-results-catalog-btn';
    btn.innerHTML = html;
    btn.onclick = onClick;
    bubble.appendChild(btn);
    aiMessages.scrollTop = aiMessages.scrollHeight;
}

function renderSearchResults(products) {
    const secAll = document.getElementById('catalogAll');
    const allGrid = document.getElementById('gridAll');
    const secDestaques = document.getElementById('catalogDestaques');
    const secPromos = document.getElementById('catalogPromos');
    const empty = document.getElementById('catalogEmpty');
    if (!secAll || !allGrid) return;
    secDestaques.style.display = 'none';
    secPromos.style.display = 'none';
    secAll.style.display = '';
    _searchResultsActive = products.length > 0;
    _quickFilterActive = false;
    if (_searchResultsActive && _aiLastSearch) {
        try {
            sessionStorage.setItem('cabral_search_state', JSON.stringify({ query: _aiLastSearch.query, category: _aiLastSearch.category || null }));
        } catch (e) {}
    }
    if (products.length === 0) {
        allGrid.innerHTML = '';
        empty.style.display = '';
        empty.querySelector('p').textContent = 'Nenhum produto encontrado';
        empty.querySelector('span').textContent = 'Tente outras palavras-chave';
    } else {
        empty.style.display = 'none';
        secAll.querySelector('.catalog-subtitle').innerHTML = `<i class="fas fa-search"></i> ${products.length} resultado(s) encontrado(s)`;
        renderProductGrid(products, allGrid);
    }
    document.getElementById('produtos')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

window.scrollToProduct = function(productId) {
    document.getElementById('produtos')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
};

if (aiSendBtn) aiSendBtn.addEventListener('click', handleAiInput);
if (aiInput) {
    aiInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') handleAiInput();
    });
}

// ===========================
// Smooth scroll for anchor links
// ===========================
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
        e.preventDefault();
        const target = document.querySelector(this.getAttribute('href'));
        if (target) {
            target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
    });
});

// ===========================
// Product card hover glow effect
// ===========================
document.querySelectorAll('.product-card, .about-card, .contact-card').forEach(card => {
    card.addEventListener('mousemove', (e) => {
        const rect = card.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        card.style.setProperty('--mouse-x', `${x}px`);
        card.style.setProperty('--mouse-y', `${y}px`);
    });
});

// ===========================
// Active nav link on scroll
// ===========================
const sections = document.querySelectorAll('section[id]');
window.addEventListener('scroll', () => {
    let current = '';
    sections.forEach(section => {
        const sectionTop = section.offsetTop - 100;
        if (window.scrollY >= sectionTop) {
            current = section.getAttribute('id');
        }
    });
    document.querySelectorAll('.nav-links a').forEach(link => {
        link.style.color = '';
        if (link.getAttribute('href') === `#${current}`) {
            link.style.color = 'var(--accent)';
        }
    });
});

// ===========================
// Logo animation on hover
// ===========================
const logoIcon = document.querySelector('.logo-icon');
if (logoIcon) {
    logoIcon.addEventListener('mouseenter', () => {
        logoIcon.style.transform = 'rotate(360deg)';
        logoIcon.style.transition = 'transform 0.5s ease';
    });
    logoIcon.addEventListener('mouseleave', () => {
        logoIcon.style.transform = 'rotate(0deg)';
    });
}

// ===========================
// E-commerce Catalog
// ===========================
const CART_KEY = 'cabral_cart';

let _catalogProducts = [];
let _catalogCategories = [];
let _catalogAllLoaded = false;
let _catalogPage = 0;
let _categoryProductsCache = {};
let _categoryCounts = {};
const CATALOG_PAGE_SIZE = 100;

async function fetchCatalogProducts(initial = false) {
    if (_catalogAllLoaded && !initial) return _catalogProducts;

    if (initial) {
        const selectFields = 'id, codigo, nome, marca, categoria, subcategoria, preco, unidade, imagens, palavraschave, visivel, estoque, isdestaque, ispromocao, precopromocional, issaldo, precosaldo';

        // 1) All destaque + promo
        const { data: promoData } = await db
            .from(SUPABASE_PRODUCTS_TABLE)
            .select(selectFields)
            .eq('visivel', true)
            .or('isdestaque.eq.true,ispromocao.eq.true')
            .order('id', { ascending: true });

        const promoProducts = (promoData || []).filter(p => p.visivel !== false);
        const usedIds = new Set(promoProducts.map(p => p.id));
        const usedCats = new Set(promoProducts.map(p => p.categoria).filter(Boolean));

        // 2) 1 representative per missing category (with photo preferred) - em lotes
        const missingCats = _catalogCategories.filter(c => !usedCats.has(c.nome));
        const catResults = [];
        for (let i = 0; i < missingCats.length; i += 6) {
            const batch = missingCats.slice(i, i + 6);
            const batchResults = await Promise.all(batch.map(async (cat) => {
                let { data } = await db
                    .from(SUPABASE_PRODUCTS_TABLE)
                    .select(selectFields)
                    .eq('visivel', true)
                    .eq('categoria', cat.nome)
                    .not('imagens', 'eq', '{}')
                    .not('imagens', 'is', null)
                    .limit(1);
                if (!data || data.length === 0) {
                    ({ data } = await db
                        .from(SUPABASE_PRODUCTS_TABLE)
                        .select(selectFields)
                        .eq('visivel', true)
                        .eq('categoria', cat.nome)
                        .limit(1));
                }
                return (data && data.length > 0) ? data[0] : null;
            }));
            catResults.push(...batchResults);
        }
        const catRepresentatives = [];
        for (const item of catResults) {
            if (item && !usedIds.has(item.id)) {
                catRepresentatives.push(item);
                usedIds.add(item.id);
            }
        }

        // 3) Fill remaining slots from general pool
        const slotsLeft = CATALOG_PAGE_SIZE - promoProducts.length - catRepresentatives.length;
        let remainingProducts = [];
        if (slotsLeft > 0) {
            const { data } = await db
                .from(SUPABASE_PRODUCTS_TABLE)
                .select(selectFields)
                .eq('visivel', true)
                .order('id', { ascending: true })
                .range(0, CATALOG_PAGE_SIZE * 2);
            if (data) {
                remainingProducts = data
                    .filter(p => !usedIds.has(p.id))
                    .slice(0, slotsLeft);
            }
        }

        _catalogProducts = [...promoProducts, ...catRepresentatives, ...remainingProducts];
        _catalogAllLoaded = _catalogProducts.length < CATALOG_PAGE_SIZE;
        if (!_catalogAllLoaded) _catalogPage = 1;
    } else {
        const from = _catalogPage * CATALOG_PAGE_SIZE;
        const { data, error } = await db
            .from(SUPABASE_PRODUCTS_TABLE)
            .select('id, codigo, nome, marca, categoria, preco, unidade, imagens, palavraschave, visivel, estoque, isdestaque, ispromocao, precopromocional, issaldo, precosaldo')
            .eq('visivel', true)
            .order('id', { ascending: true })
            .range(from, from + CATALOG_PAGE_SIZE - 1);
        if (error) { console.error('Erro ao carregar catálogo:', error); return _catalogProducts; }
        if (!data || data.length === 0) { _catalogAllLoaded = true; return _catalogProducts; }
        _catalogProducts = _catalogProducts.concat(data);
        if (data.length < CATALOG_PAGE_SIZE) _catalogAllLoaded = true;
        else _catalogPage++;
    }
    return _catalogProducts;
}

async function fetchCatalogCategories() {
    const PAGE_SIZE = 1000;
    let all = [];
    let from = 0;
    while (true) {
        const { data, error } = await db
            .from(SUPABASE_CATEGORIES_TABLE)
            .select('id, nome')
            .order('id', { ascending: true })
            .range(from, from + PAGE_SIZE - 1);
        if (error) { console.error('Erro ao carregar categorias:', error); break; }
        if (!data || data.length === 0) break;
        all = all.concat(data);
        if (data.length < PAGE_SIZE) break;
        from += PAGE_SIZE;
    }
    _catalogCategories = all;
    return _catalogCategories;
}

function getCatalogProducts() {
    return _catalogProducts;
}

function getCatalogCategories() {
    return _catalogCategories;
}

// ===== Tags/segmentos (teste) =====
// A tag fica em palavraschave como "tag:Nome". A regra por categoria abaixo
// é apenas para o teste inicial: toda a linha "Pintura" aparece como Pintor.
const SEGMENT_TAGS = ['Marceneiro', 'Pintor', 'Eletricista', 'Encanador', 'Pedreiro', 'Serralheiro', 'Jardineiro'];
const SEGMENT_TAG_CATS = {
    Marceneiro: ['Ferramentas Manuais', 'Brocas', 'Discos & Serras', 'Ferragens', 'Lixas', 'Verniz', 'Serras & Discos'],
    Pintor: ['Pintura'],
    Eletricista: ['Elétrica', 'Conectores e Plugs', 'Conectores & Plugs', 'Ferramentas Elétricas', 'Fitas Adesivas'],
    Encanador: ['Hidráulica', 'Torneiras', 'Mangueiras', 'Bombas Submersas', 'Bombas'],
    Pedreiro: ['Argamassas e Rejuntes', 'Argamassas & Rejuntes', 'Massas e Rejuntes', 'Impermeabilizantes', 'Escadas', 'EPI'],
    Serralheiro: ['Solda', 'Ferragens', 'Discos & Serras', 'Lixas', 'Parafusos', 'Brocas'],
    Jardineiro: ['Jardinagem', 'Mangueiras', 'Bombas Submersas', 'Bombas', 'Ferramentas Manuais', 'Pulverizadores']
};

// Regras extras por nome: cada item é uma lista de trechos que precisam
// aparecer juntos no nome. Ex.: ['massa', 'madeira'] = massa para madeira.
const SEGMENT_TAG_NAMES = {
    Marceneiro: [
        ['chipboard'],
        ['massa', 'madeira'],
        ['verniz'],
        ['serra']
    ],
    Jardineiro: [
        ['tesoura', 'poda'],
        ['cortador', 'grama'],
        ['roçadeira'],
        ['mangueira'],
        ['pulverizador']
    ]
};

// Regras extras por marca.
const SEGMENT_TAG_BRANDS = {
    Marceneiro: ['sayerlack']
};

const TAG_QUERY_PAGE = 1000;

// O Supabase devolve no máximo 1000 linhas por consulta. Para "todos"
// realmente significar todos, busca página por página.
async function fetchAllTagRows(buildQuery) {
    const rows = [];
    let from = 0;
    while (true) {
        const { data, error } = await buildQuery().range(from, from + TAG_QUERY_PAGE - 1);
        if (error || !data || data.length === 0) break;
        rows.push(...data);
        if (data.length < TAG_QUERY_PAGE) break;
        from += TAG_QUERY_PAGE;
    }
    return rows;
}

async function fetchTagProducts(tag) {
    const needle = `tag:${String(tag).toLowerCase()}`;

    function hasTag(p) {
        const kws = p.palavraschave || p.palavrasChave || [];
        return Array.isArray(kws) && kws.some(k => String(k).toLowerCase().trim() === needle);
    }

    // 1) Usa catálogo em memória somente se estiver completo
    try {
        const catalog = await fetchCatalogProducts(false);
        const allLoaded = (typeof _catalogAllLoaded !== 'undefined') ? _catalogAllLoaded : false;
        if (allLoaded && catalog && catalog.length) {
            return (catalog || []).filter(hasTag);
        }
    } catch (e) {
        console.warn('Filtro tag via catálogo falhou:', e);
    }

    // 2) Busca direta no banco (fonte confiável) - varre e filtra localmente
    const fieldsWithTip = 'id, codigo, nome, marca, categoria, subcategoria, preco, unidade, imagens, palavraschave, visivel, estoque, isdestaque, ispromocao, precopromocional, issaldo, precosaldo, produto_problemas(tipo, ordem, problemas(id, titulo, descricao, palavras_chave, mensagem_ia, dica_cabral, ativo))';
    const fieldsNoDica = 'id, codigo, nome, marca, categoria, subcategoria, preco, unidade, imagens, palavraschave, visivel, estoque, isdestaque, ispromocao, precopromocional, issaldo, precosaldo, produto_problemas(tipo, ordem, problemas(id, titulo, descricao, palavras_chave, mensagem_ia, ativo))';
    const fieldsNoOrdem = 'id, codigo, nome, marca, categoria, subcategoria, preco, unidade, imagens, palavraschave, visivel, estoque, isdestaque, ispromocao, precopromocional, issaldo, precosaldo, produto_problemas(tipo, problemas(id, titulo, descricao, palavras_chave, mensagem_ia, ativo))';
    const fieldsNoTipo = 'id, codigo, nome, marca, categoria, subcategoria, preco, unidade, imagens, palavraschave, visivel, estoque, isdestaque, ispromocao, precopromocional, issaldo, precosaldo, produto_problemas(problemas(id, titulo, descricao, palavras_chave, mensagem_ia, ativo))';
    const fieldsFallback = fieldsNoTipo;
    let fields = fieldsWithTip;
    const base = () => db.from(SUPABASE_PRODUCTS_TABLE).select(fields).eq('visivel', true);

    async function fetchAllTagRowsSafe(buildQuery) {
        const rows = [];
        let from = 0;
        while (true) {
            let { data, error } = await buildQuery().range(from, from + TAG_QUERY_PAGE - 1);
            if (error && /dica_cabral|tipo|issaldo|precosaldo|ordem|palavraschave/i.test(String(error.message || ''))) {
                const fieldsNoSaldo = fields.replace(', issaldo, precosaldo', '');
                const candidates = [fieldsNoDica, fieldsNoOrdem, fieldsNoTipo, fieldsFallback, fieldsNoSaldo].filter((f, i, arr) => f !== fields && arr.indexOf(f) === i);
                for (const f of candidates) {
                    const prev = fields; fields = f;
                    const r = await buildQuery().range(from, from + TAG_QUERY_PAGE - 1);
                    if (!r.error) { data = r.data; error = null; break; }
                    fields = prev; error = r.error;
                }
            }
            if (error) { console.warn('fetchTagProducts erro:', error); break; }
            if (!data || data.length === 0) break;
            rows.push(...data);
            if (data.length < TAG_QUERY_PAGE) break;
            from += TAG_QUERY_PAGE;
        }
        return rows;
    }

    // varredura completa (confiável)
    const allRows = await fetchAllTagRowsSafe(() => base());
    const map = new Map();
    allRows.filter(hasTag).forEach(p => map.set(p.id, p));

    // Se varredura falhou por algum motivo, tenta contains direto
    if (map.size === 0) {
        let byKeyword = await fetchAllTagRowsSafe(() => base().contains('palavraschave', [`tag:${tag}`]));
        byKeyword.filter(hasTag).forEach(p => map.set(p.id, p));
    }

    return [...map.values()];
}

async function fetchCategoryCounts() {
    const PAGE_SIZE = 1000;
    let from = 0;
    const counts = {};
    while (true) {
        const { data, error } = await db
            .from(SUPABASE_PRODUCTS_TABLE)
            .select('categoria')
            .eq('visivel', true)
            .range(from, from + PAGE_SIZE - 1);
        if (error) break;
        if (!data || data.length === 0) break;
        data.forEach(p => { if (p.categoria) counts[p.categoria] = (counts[p.categoria] || 0) + 1; });
        if (data.length < PAGE_SIZE) break;
        from += PAGE_SIZE;
    }
    _categoryCounts = counts;
    return counts;
}

async function fetchCategoryProducts(category) {
    if (_categoryProductsCache[category]) return _categoryProductsCache[category];
    const PAGE_SIZE = 1000;
    let all = [];
    let from = 0;
    while (true) {
        const { data, error } = await db
            .from(SUPABASE_PRODUCTS_TABLE)
            .select('id, codigo, nome, marca, categoria, preco, unidade, imagens, palavraschave, visivel, estoque, isdestaque, ispromocao, precopromocional, issaldo, precosaldo')
            .eq('categoria', category)
            .order('id', { ascending: true })
            .range(from, from + PAGE_SIZE - 1);
        if (error) { console.error('Erro ao carregar categoria:', error); break; }
        if (!data || data.length === 0) break;
        all = all.concat(data.filter(p => p.visivel !== false));
        if (data.length < PAGE_SIZE) break;
        from += PAGE_SIZE;
    }
    _categoryProductsCache[category] = all;
    return all;
}

function normalizeProduct(p) {
    return {
        ...p,
        palavrasChave: p.palavraschave || p.palavrasChave || [],
        isDestaque: p.isdestaque || p.isDestaque || false,
        isPromocao: p.ispromocao || p.isPromocao || false,
        precoPromocional: p.precopromocional || p.precoPromocional || 0,
        isSaldo: p.issaldo || p.isSaldo || false,
        precoSaldo: p.precosaldo || p.precoSaldo || 0
    };
}

function getCart() {
    const data = localStorage.getItem(CART_KEY);
    if (!data) return [];
    try { return JSON.parse(data); } catch(e) { return []; }
}

function saveCart(cart) {
    localStorage.setItem(CART_KEY, JSON.stringify(cart));
    updateCartBadge();
    renderCartSidebar();
}

function updateCartBadge() {
    const cart = getCart();
    const count = cart.reduce((sum, item) => sum + item.qty, 0);
    const badge = document.getElementById('cartBadge');
    if (badge) {
        badge.textContent = count;
        badge.style.display = count > 0 ? 'flex' : 'none';
    }
}

function formatPrice(v) {
    return 'R$ ' + Number(v).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function unitLabel(unit) {
    const u = (unit || '').trim();
    return u ? '/' + u.toLowerCase() : '';
}

function shuffleArray(arr) {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
}

async function renderCatalog(filter = 'all', tag = null) {
    const products = getCatalogProducts();
    const allCategories = getCatalogCategories();
    const dropdownList = document.getElementById('catalogDropdownList');
    const dropdownLabel = document.getElementById('catalogDropdownLabel');
    const dropdownBtn = document.getElementById('catalogDropdownBtn');
    const destaques = document.getElementById('gridDestaques');
    const promos = document.getElementById('gridPromos');
    const allGrid = document.getElementById('gridAll');
    const secDestaques = document.getElementById('catalogDestaques');
    const secPromos = document.getElementById('catalogPromos');
    const secAll = document.getElementById('catalogAll');
    const empty = document.getElementById('catalogEmpty');

    if (!dropdownList || !allGrid) return;

    _searchResultsActive = false;
    _quickFilterActive = false;

    const allSubtitle = secAll ? secAll.querySelector('.catalog-subtitle') : null;
    if (allSubtitle) {
        allSubtitle.innerHTML = '<i class="fas fa-boxes-stacked"></i> Todos os Produtos';
        allSubtitle.style.display = '';
        allSubtitle.style.alignItems = '';
        allSubtitle.style.justifyContent = '';
        allSubtitle.style.gap = '';
        allSubtitle.style.flexWrap = '';
    }

    const activeChip = document.getElementById('catalogActiveFilters');
    if (activeChip) {
        activeChip.innerHTML = tag
            ? `<span class="catalog-active-chip"><i class="fas fa-tag"></i> ${escapeHtml(tag)} <a href="index.html#produtos" title="Remover filtro">&times;</a></span>`
            : '';
    }

    const catCounts = _categoryCounts;
    const totalProducts = Object.values(catCounts).reduce((s, c) => s + c, 0);
    const cats = allCategories.map(c => c.nome).sort((a, b) => a.localeCompare(b, 'pt-BR'));

    dropdownList.innerHTML = `<div class="catalog-dropdown-item${filter === 'all' ? ' active' : ''}" data-cat="all"><i class="fas fa-th-large"></i> Todas as Categorias<span class="cat-count">${totalProducts}</span></div>`;
    cats.forEach(cat => {
        const count = catCounts[cat] || 0;
        dropdownList.innerHTML += `<div class="catalog-dropdown-item${filter === cat ? ' active' : ''}" data-cat="${escapeHtml(cat)}"><i class="fas fa-tag"></i> ${escapeHtml(cat)}<span class="cat-count">${count}</span></div>`;
    });

    if (tag) {
        dropdownLabel.textContent = 'Tag: ' + tag;
    } else if (filter === 'all') {
        dropdownLabel.textContent = 'Todas as Categorias';
    } else {
        dropdownLabel.textContent = filter;
    }

    dropdownList.querySelectorAll('.catalog-dropdown-item').forEach(item => {
        item.addEventListener('click', async () => {
            dropdownList.querySelectorAll('.catalog-dropdown-item').forEach(i => i.classList.remove('active'));
            item.classList.add('active');
            dropdownLabel.textContent = item.dataset.cat === 'all' ? 'Todas as Categorias' : item.dataset.cat;
            dropdownBtn.classList.remove('open');
            dropdownList.classList.remove('open');
            if (item.dataset.cat !== 'all') {
                allGrid.innerHTML = '<div style="text-align:center;padding:40px;grid-column:1/-1;"><i class="fas fa-spinner fa-spin" style="font-size:1.5rem;color:var(--accent);"></i><p style="margin-top:8px;color:var(--text-muted);">Carregando produtos...</p></div>';
                secAll.style.display = '';
                secDestaques.style.display = 'none';
                secPromos.style.display = 'none';
            }
            await renderCatalog(item.dataset.cat);
        });
    });

    if (dropdownBtn) {
        dropdownBtn.onclick = (e) => {
            e.stopPropagation();
            dropdownBtn.classList.toggle('open');
            dropdownList.classList.toggle('open');
        };
    }

    let filtered;
    if (tag) {
        filtered = await fetchTagProducts(tag);
    } else if (filter === 'all') {
        filtered = [...products];
    } else {
        filtered = await fetchCategoryProducts(filter);
    }

    if (filtered.length === 0) {
        secDestaques.style.display = 'none';
        secPromos.style.display = 'none';
        secAll.style.display = '';
        secAll.querySelector('.catalog-subtitle').innerHTML = tag
            ? `<i class="fas fa-tag"></i> ${escapeHtml(tag)}`
            : `<i class="fas fa-tag"></i> ${filter === 'all' ? 'Produtos' : filter}`;
        allGrid.innerHTML = `<div style="text-align:center;padding:40px;color:var(--text-muted);grid-column:1/-1;"><i class="fas fa-box-open" style="font-size:2rem;opacity:0.3;display:block;margin-bottom:8px;"></i>Nenhum produto encontrado${tag ? ' com esta tag' : filter !== 'all' ? ' nesta categoria' : ''}</div>`;
        return;
    }

    empty.style.display = 'none';
    filtered.sort((a, b) => {
        const aPriority = (a.isdestaque || a.isDestaque) ? 3 : (a.ispromocao || a.isPromocao) ? 2 : ((a.issaldo || a.isSaldo) ? 1 : 0);
        const bPriority = (b.isdestaque || b.isDestaque) ? 3 : (b.ispromocao || b.isPromocao) ? 2 : ((b.issaldo || b.isSaldo) ? 1 : 0);
        if (bPriority !== aPriority) return bPriority - aPriority;
        const aHasImg = a.imagens && a.imagens.length > 0 ? 1 : 0;
        const bHasImg = b.imagens && b.imagens.length > 0 ? 1 : 0;
        if (bHasImg !== aHasImg) return bHasImg - aHasImg;
        return Math.random() - 0.5;
    });
    secDestaques.style.display = 'none';
    secPromos.style.display = 'none';
    secAll.style.display = '';
    secAll.querySelector('.catalog-subtitle').innerHTML = tag
        ? `<i class="fas fa-tag"></i> Produtos para ${escapeHtml(tag)}`
        : (filter === 'all' ? '<i class="fas fa-boxes-stacked"></i> Produtos' : `<i class="fas fa-tag"></i> ${filter}`);
    renderProductGrid(filtered, document.getElementById('gridAll'));
    const loader = document.getElementById('catalogLoadMore');
    if (loader) loader.style.display = (filter === 'all' && !tag && !_catalogAllLoaded) ? '' : 'none';
}

(function initCatalogDropdown() {
    document.addEventListener('click', (e) => {
        const btn = document.getElementById('catalogDropdownBtn');
        const list = document.getElementById('catalogDropdownList');
        if (btn && list && !btn.contains(e.target) && !list.contains(e.target)) {
            btn.classList.remove('open');
            list.classList.remove('open');
        }
    });
})();

function renderProductGrid(products, container, append = false) {
    if (!container) return;
    if (!append) container.innerHTML = '';

    products.forEach(rawProduct => {
        const product = normalizeProduct(rawProduct);
        const hasPromo = product.isPromocao && product.precoPromocional > 0;
        const price = hasPromo ? product.precoPromocional : product.preco;
        const img = (product.imagens && product.imagens.length > 0) ? product.imagens[0].replace('.webp', '_thumb.webp') : '';
        const stockClass = product.estoque <= 0 ? 'out' : '';

        const badges = [];
        if (product.isDestaque) badges.push('<span class="catalog-badge destaque"><i class="fas fa-fire"></i> Mais Vendido</span>');
        if (product.isPromocao) badges.push('<span class="catalog-badge promo"><i class="fas fa-fire"></i> Promoção</span>');
        else if (product.isSaldo && product.precoSaldo > 0) badges.push('<span class="catalog-badge promo" style="background:#f59e0b;"><i class="fas fa-bolt"></i> Saldo</span>');

        const card = document.createElement('div');
        card.className = 'catalog-card';
card.innerHTML = `
            <div class="catalog-card-img" onclick="openProductModal(${product.id})">
                ${img ? `<img src="${escapeHtml(img)}" alt="${escapeHtml(product.nome)}" loading="lazy" onerror="this.onerror=null;this.src='${escapeHtml(product.imagens[0])}'">` : '<div style="padding:40px;text-align:center;color:var(--text-muted);font-size:0.85rem;"><i class="fas fa-image" style="font-size:2rem;opacity:0.3;display:block;margin-bottom:8px;"></i> Sem imagem</div>'}
                ${badges.length ? `<div class="catalog-card-badges">${badges.join('')}</div>` : ''}
            </div>
            <div class="catalog-card-body">
                <span class="catalog-card-cat">${escapeHtml(product.categoria || '')}</span>
                <span class="catalog-card-code">${product.codigo ? 'CÓD ' + escapeHtml(product.codigo) : ''}</span>
                <h4 class="catalog-card-name" onclick="openProductModal(${product.id})" style="cursor:pointer;">${escapeHtml(product.nome)}</h4>
                <span class="catalog-card-brand">${escapeHtml(product.marca || '')}</span>
                <div class="catalog-card-pricing">
                    ${hasPromo ? `<span class="catalog-card-price-old">${formatPrice(product.preco)}</span>` : ''}
                    <span class="catalog-card-price ${hasPromo ? '' : 'no-promo'}">${formatPrice(price)}</span>
                    <span class="catalog-card-unit">${unitLabel(product.unidade)}</span>
                </div>
                <div class="catalog-card-actions" onclick="event.stopPropagation()">
                    <div class="catalog-qty">
                        <button onclick="event.stopPropagation();catalogQtyChange(this, -1)"><i class="fas fa-minus"></i></button>
                        <input type="number" value="1" min="1" max="999" data-pid="${product.id}">
                        <button onclick="event.stopPropagation();catalogQtyChange(this, 1)"><i class="fas fa-plus"></i></button>
                    </div>
                    <button class="btn-add-cart" onclick="event.stopPropagation();addToCart(${product.id}, this)">
                        <i class="fas fa-cart-plus"></i> Adicionar
                    </button>
                </div>
            </div>
        `;
        container.appendChild(card);
    });
}

window.catalogQtyChange = function(btn, delta) {
    const input = btn.parentElement.querySelector('input');
    let val = parseInt(input.value) || 1;
    val = Math.max(1, Math.min(parseInt(input.max) || 99, val + delta));
    input.value = val;
};

window.addToCart = function(productId, btnEl) {
    let rawProduct = (getCatalogProducts() || []).find(p => p.id === productId);
    if (!rawProduct && Array.isArray(_catalogSearchPool)) {
        rawProduct = _catalogSearchPool.find(p => p.id === productId);
    }
    if (!rawProduct) return;
    const product = normalizeProduct(rawProduct);

    const card = btnEl.closest('.catalog-card');
    const qtyInput = card.querySelector('.catalog-qty input');
    const qty = parseInt(qtyInput.value) || 1;

    const cart = getCart();
    const existing = cart.find(item => item.id === productId);

    if (existing) {
        existing.qty += qty;
    } else {
        const img = (product.imagens && product.imagens.length > 0) ? product.imagens[0].replace('.webp', '_thumb.webp') : '';
        const hasPromo = (product.isPromocao && product.precoPromocional) || (product.isSaldo && product.precoSaldo && Number(product.precoSaldo) < Number(product.preco));
        cart.push({
            id: product.id,
            codigo: product.codigo || '',
            nome: product.nome,
            categoria: product.categoria || '',
            preco: hasPromo ? product.precoPromocional : product.preco,
            imagem: img,
            qty: qty,
            estoque: product.estoque
        });
    }

    saveCart(cart);
    qtyInput.value = 1;

    const original = btnEl.innerHTML;
    btnEl.innerHTML = '<i class="fas fa-check"></i> Adicionado!';
    btnEl.style.background = '#2ed573';
    setTimeout(() => {
        btnEl.innerHTML = original;
        btnEl.style.background = '';
    }, 1200);
};

function renderCartSidebar() {
    const cart = getCart();
    const items = document.getElementById('cartItems');
    const emptyEl = document.getElementById('cartEmpty');
    const footer = document.getElementById('cartFooter');
    const totalEl = document.getElementById('cartTotal');

    if (!items) return;

    if (cart.length === 0) {
        items.innerHTML = '<div class="cart-empty"><i class="fas fa-shopping-basket"></i><p>Seu carrinho está vazio</p></div>';
        footer.style.display = 'none';
        return;
    }

    footer.style.display = '';
    let total = 0;

    items.innerHTML = cart.map(item => {
        const subtotal = item.preco * item.qty;
        total += subtotal;
        return `
<div class="cart-item">
            <div class="cart-item-img">
                ${item.imagem ? `<img src="${escapeHtml(item.imagem)}" alt="${escapeHtml(item.nome)}" onerror="this.onerror=null;this.src=this.src.replace('_thumb.webp','.webp')">` : '<i class="fas fa-box" style="color:var(--text-muted);"></i>'}
            </div>
            <div class="cart-item-info">
                <div class="cart-item-code">${item.codigo ? 'CÓD ' + escapeHtml(item.codigo) : ''}</div>
                <div class="cart-item-name">${escapeHtml(item.nome)}</div>
                <div class="cart-item-price">${formatPrice(item.preco)}</div>
                <div class="cart-item-controls">
                    <div class="catalog-qty">
                        <button onclick="cartQtyChange(${item.id}, -1)"><i class="fas fa-minus"></i></button>
                        <input type="number" value="${item.qty}" min="1" max="999" readonly>
                        <button onclick="cartQtyChange(${item.id}, 1)"><i class="fas fa-plus"></i></button>
                    </div>
                    <button class="cart-item-remove" onclick="removeFromCart(${item.id})"><i class="fas fa-trash"></i></button>
                </div>
            </div>
        </div>`;
    }).join('');

    totalEl.textContent = formatPrice(total);
}

window.cartQtyChange = function(id, delta) {
    const cart = getCart();
    const item = cart.find(i => i.id === id);
    if (!item) return;
    item.qty = Math.max(1, item.qty + delta);
    saveCart(cart);
};

window.removeFromCart = function(id) {
    const cart = getCart().filter(i => i.id !== id);
    saveCart(cart);
};

// Cart sidebar toggle
const cartBtn = document.getElementById('navCartBtn');
const cartSidebar = document.getElementById('cartSidebar');
const cartOverlay = document.getElementById('cartOverlay');
const cartCloseBtn = document.getElementById('cartClose');

function openCart() {
    cartSidebar.classList.add('active');
    cartOverlay.classList.add('active');
    document.body.style.overflow = 'hidden';
}

function closeCart() {
    cartSidebar.classList.remove('active');
    cartOverlay.classList.remove('active');
    document.body.style.overflow = '';
}

if (cartBtn) cartBtn.addEventListener('click', openCart);
if (cartCloseBtn) cartCloseBtn.addEventListener('click', closeCart);
if (cartOverlay) cartOverlay.addEventListener('click', closeCart);

// Auto-open cart if redirected from product page
if (new URLSearchParams(window.location.search).get('openCart') === '1') {
    setTimeout(() => { openCart(); }, 500);
    history.replaceState(null, '', window.location.pathname);
}

// Privacy Policy Modal
const privacyLink = document.getElementById('privacyPolicyLink');
const privacyOverlay = document.getElementById('privacyOverlay');
const privacyClose = document.getElementById('privacyClose');
if (privacyLink && privacyOverlay) {
    privacyLink.addEventListener('click', (e) => {
        e.preventDefault();
        privacyOverlay.style.display = 'flex';
    });
    if (privacyClose) privacyClose.addEventListener('click', () => privacyOverlay.style.display = 'none');
    privacyOverlay.addEventListener('click', (e) => { if (e.target === privacyOverlay) privacyOverlay.style.display = 'none'; });
}

// Cookie Consent (LGPD)
function initCookieBanner() {
    const banner = document.getElementById('cookieBanner');
    if (!banner) return;
    let consent = null;
    try { consent = localStorage.getItem('cabral_cookie_consent'); } catch (e) {}
    if (consent) return;

    const accept = document.getElementById('cookieAccept');
    const decline = document.getElementById('cookieDecline');
    const privacy = document.getElementById('cookiePrivacyLink');
    if (privacy && privacyOverlay) {
        privacy.addEventListener('click', (e) => {
            e.preventDefault();
            privacyOverlay.style.display = 'flex';
        });
    }
    if (accept) {
        accept.addEventListener('click', () => {
            try { localStorage.setItem('cabral_cookie_consent', 'accepted'); } catch (e) {}
            banner.style.display = 'none';
        });
    }
    if (decline) {
        decline.addEventListener('click', () => {
            try { localStorage.setItem('cabral_cookie_consent', 'declined'); } catch (e) {}
            banner.style.display = 'none';
        });
    }
    setTimeout(() => { banner.style.display = 'block'; }, 1200);
}
initCookieBanner();

// WhatsApp checkout
let checkoutSubtotal = 0;
let checkoutDiscount = 0;
let checkoutCouponCode = '';

const cartCheckout = document.getElementById('cartCheckout');
if (cartCheckout) {
    cartCheckout.addEventListener('click', () => {
        const cart = getCart();
        if (cart.length === 0) return;

        closeCart();

        const checkoutItems = document.getElementById('checkoutItems');
        checkoutSubtotal = 0;
        checkoutDiscount = 0;
        checkoutCouponCode = '';

        checkoutItems.innerHTML = `
            <div class="checkout-items-header">
                <span>#</span>
                <span>Produto</span>
                <span class="checkout-items-header-code">Código</span>
                <span>Qtd</span>
                <span style="text-align:right;">Subtotal</span>
            </div>
            ${cart.map((item, i) => {
                const subtotal = item.preco * item.qty;
                checkoutSubtotal += subtotal;
                return `
                <div class="checkout-item">
                    <span class="checkout-item-num">${i + 1}</span>
                    <span class="checkout-item-name">${escapeHtml(item.nome)}</span>
                    <span class="checkout-item-code">${item.codigo ? 'CÓD ' + escapeHtml(item.codigo) : '—'}</span>
                    <span class="checkout-item-qty">${item.qty}x</span>
                    <span class="checkout-item-price">${formatPrice(subtotal)}</span>
                </div>`;
            }).join('')}
        `;

        document.getElementById('checkoutSubtotal').textContent = formatPrice(checkoutSubtotal);
        document.getElementById('checkoutTotal').textContent = formatPrice(checkoutSubtotal);
        document.getElementById('checkoutTotalRow').style.display = 'none';
        document.getElementById('checkoutCouponMsg').textContent = '';
        document.getElementById('checkoutCoupon').value = '';
        document.getElementById('checkoutPhoneMsg').textContent = '';
        checkoutKnownName = null;
        checkoutClientCode = null;

        const checkoutOverlay = document.getElementById('checkoutOverlay');
        checkoutOverlay.classList.add('active');
        document.body.style.overflow = 'hidden';

        document.getElementById('checkoutName').focus();
    });
}

document.getElementById('checkoutClose')?.addEventListener('click', () => {
    document.getElementById('checkoutOverlay').classList.remove('active');
    document.body.style.overflow = '';
});

document.getElementById('checkoutOverlay')?.addEventListener('click', (e) => {
    if (e.target === e.currentTarget) {
        e.currentTarget.classList.remove('active');
        document.body.style.overflow = '';
    }
});

document.getElementById('checkoutPhone')?.addEventListener('input', (e) => {
    let v = e.target.value.replace(/\D/g, '').substring(0, 11);
    if (v.length > 6) v = `(${v.substring(0, 2)}) ${v.substring(2, 7)}-${v.substring(7)}`;
    else if (v.length > 2) v = `(${v.substring(0, 2)}) ${v.substring(2)}`;
    else if (v.length > 0) v = `(${v}`;
    e.target.value = v;
});

document.getElementById('checkoutCouponApply')?.addEventListener('click', () => {
    const code = document.getElementById('checkoutCoupon').value.trim().toUpperCase();
    const msgEl = document.getElementById('checkoutCouponMsg');
    if (!code) { msgEl.textContent = 'Digite o código do cupom'; msgEl.className = 'checkout-coupon-msg error'; return; }

    const coupons = JSON.parse(localStorage.getItem('cabral_coupons') || '[]');
    const coupon = coupons.find(c => c.code === code && c.active);
    if (!coupon) { msgEl.textContent = 'Cupom não encontrado ou inativo'; msgEl.className = 'checkout-coupon-msg error'; return; }

    if (coupon.expiry) {
        const expDate = new Date(coupon.expiry);
        if (new Date() > expDate) { msgEl.textContent = 'Este cupom expirou'; msgEl.className = 'checkout-coupon-msg error'; return; }
    }

    if (coupon.maxUses > 0 && coupon.currentUses >= coupon.maxUses) {
        msgEl.textContent = 'Este cupom atingiu o limite de uso'; msgEl.className = 'checkout-coupon-msg error'; return;
    }

    if (coupon.minPurchase > 0 && checkoutSubtotal < coupon.minPurchase) {
        msgEl.textContent = `Compra mínima: ${formatPrice(coupon.minPurchase)}`; msgEl.className = 'checkout-coupon-msg error'; return;
    }

    if (coupon.type === 'percent') {
        checkoutDiscount = checkoutSubtotal * (coupon.value / 100);
    } else {
        checkoutDiscount = Math.min(coupon.value, checkoutSubtotal);
    }

    checkoutCouponCode = code;
    const finalTotal = checkoutSubtotal - checkoutDiscount;

    document.getElementById('checkoutTotalRow').style.display = '';
    document.getElementById('checkoutTotal').textContent = formatPrice(finalTotal);
    msgEl.innerHTML = `<i class="fas fa-check-circle"></i> Cupom "${escapeHtml(code)}" aplicado! Desconto: -${formatPrice(checkoutDiscount)}`;
    msgEl.className = 'checkout-coupon-msg success';
});

let checkoutKnownName = null;
let checkoutClientCode = null;

function generateClientCode(telefone) {
    const digits = (telefone || '').replace(/\D/g, '');
    const hash = digits.split('').reduce((sum, d) => sum + parseInt(d), 0);
    const suffix = digits.slice(-4).padStart(4, '0');
    const code = (hash * 7 + parseInt(suffix.slice(0, 2)) * 3) % 9999;
    return 'C-' + String(code).padStart(4, '0');
}

function generatePickupCode() {
    return String(Math.floor(1000 + Math.random() * 9000));
}

async function checkPhoneRegistered(phone) {
    const phoneMsg = document.getElementById('checkoutPhoneMsg');
    const nameInput = document.getElementById('checkoutName');
    const raw = phone.replace(/\D/g, '');
    if (raw.length < 10) { phoneMsg.textContent = ''; checkoutKnownName = null; checkoutClientCode = null; return; }

    checkoutClientCode = generateClientCode(phone);

    try {
        const { data } = await db
            .from(SUPABASE_QUOTES_TABLE)
            .select('nome_cliente')
            .eq('telefone', raw)
            .order('id', { ascending: false })
            .limit(1);

        if (data && data.length > 0) {
            const registeredName = data[0].nome_cliente;
            checkoutKnownName = registeredName;
            const typedName = nameInput.value.trim();
            if (typedName && normalize(typedName) !== normalize(registeredName)) {
                phoneMsg.innerHTML = `<i class="fas fa-exclamation-circle"></i> Este telefone esta cadastrado para <strong>${escapeHtml(registeredName)}</strong>. Utilize o nome correto.`;
            } else {
                phoneMsg.innerHTML = `<i class="fas fa-info-circle"></i> Cliente encontrado: <strong>${escapeHtml(registeredName)}</strong>`;
                phoneMsg.style.color = 'var(--accent)';
            }
        } else {
            checkoutKnownName = null;
            phoneMsg.textContent = '';
        }
    } catch (err) {
        checkoutKnownName = null;
        phoneMsg.textContent = '';
    }
}

document.getElementById('checkoutPhone')?.addEventListener('blur', (e) => {
    checkPhoneRegistered(e.target.value);
});

document.getElementById('checkoutName')?.addEventListener('input', () => {
    const phoneMsg = document.getElementById('checkoutPhoneMsg');
    const phone = document.getElementById('checkoutPhone').value.replace(/\D/g, '');
    if (phone.length >= 10 && checkoutKnownName) {
        const typedName = document.getElementById('checkoutName').value.trim();
        if (typedName && normalize(typedName) !== normalize(checkoutKnownName)) {
            phoneMsg.innerHTML = `<i class="fas fa-exclamation-circle"></i> Este telefone esta cadastrado para <strong>${escapeHtml(checkoutKnownName)}</strong>. Utilize o nome correto.`;
            phoneMsg.style.color = '#ff6b6b';
        } else if (typedName && normalize(typedName) === normalize(checkoutKnownName)) {
            phoneMsg.innerHTML = `<i class="fas fa-check-circle"></i> Nome confirmado!`;
            phoneMsg.style.color = '#51cf66';
        }
    }
});

document.getElementById('checkoutForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();

    const name = document.getElementById('checkoutName').value.trim();
    const phone = document.getElementById('checkoutPhone').value.trim().replace(/\D/g, '');
    if (!name || !phone || phone.length < 10) return;

    if (checkoutKnownName && normalize(name) !== normalize(checkoutKnownName)) {
        const phoneMsg = document.getElementById('checkoutPhoneMsg');
        phoneMsg.innerHTML = `<i class="fas fa-exclamation-circle"></i> O nome informado nao corresponde ao cadastrado para este telefone. Utilize <strong>${escapeHtml(checkoutKnownName)}</strong>.`;
        phoneMsg.style.color = '#ff6b6b';
        document.getElementById('checkoutName').focus();
        return;
    }

    const cart = getCart();
    if (cart.length === 0) return;

    const now = new Date();
    const dateStr = now.toLocaleDateString('pt-BR');
    const timeStr = now.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

    let total = 0;
    const itens = cart.map((item, i) => {
        const subtotal = item.preco * item.qty;
        total += subtotal;
        return {
            codigo: item.codigo || '',
            nome: item.nome,
            categoria: item.categoria || '',
            quantidade: item.qty,
            preco: item.preco,
            subtotal: subtotal
        };
    });

    const finalTotal = total - checkoutDiscount;

    let itemsMsg = '';
    cart.forEach((item, i) => {
        const subtotal = item.preco * item.qty;
        const code = item.codigo ? `(${item.codigo})` : '';
        itemsMsg += `  ${i + 1}. ${item.nome} ${code}\n      ${item.qty}x ${formatPrice(item.preco)} .......... ${formatPrice(subtotal)}\n`;
    });

    let couponMsg = '';
    if (checkoutDiscount > 0 && checkoutCouponCode) {
        couponMsg =
            `\n  Cupom: _${checkoutCouponCode}_\n` +
            `  Subtotal: ${formatPrice(checkoutSubtotal)}\n` +
            `  Desconto: -${formatPrice(checkoutDiscount)}\n`;
    }

    const code = checkoutClientCode || generateClientCode(phone);
    const pickupCode = generatePickupCode();

    const msg =
        `*Orçamento - Cabral Ferramentas*\n` +
        `........................................\n\n` +
        `  *Código de retirada: ${pickupCode}*\n` +
        `  _Confirme este código na retirada em loja._\n\n` +
        `........................................\n\n` +
        `  *Cliente:* _${name}_\n` +
        `  *Código:* _${code}_\n` +
        `  *Telefone:* _${phone}_\n` +
        `  *Data:* _${dateStr} | ${timeStr}_\n\n` +
        `........................................\n\n` +
        `  *Itens*\n\n` +
        itemsMsg + `\n` +
        `........................................\n` +
        couponMsg +
        `\n  *Total: ${formatPrice(finalTotal)}*\n\n` +
        `........................................\n\n` +
        `_Por favor confirmar disponibilidade do produto e formas de pagamento._`;

    const wppNum = '5512997144504';
    window.open(`https://wa.me/${wppNum}?text=${encodeURIComponent(msg)}`, '_blank');

    // Save quote to Supabase
    try {
        const quoteData = {
            nome_cliente: name,
            telefone: phone,
            codigo_cliente: code,
            codigo_retirada: pickupCode,
            itens: itens,
            total: finalTotal,
            status: 'recebido',
            status_entrega: 'pendente'
        };
        if (checkoutCouponCode) quoteData.cupom = checkoutCouponCode;
        if (checkoutDiscount > 0) quoteData.desconto = checkoutDiscount;
        try {
            await db.from(SUPABASE_QUOTES_TABLE).insert(quoteData);
        } catch (errCol) {
            // Coluna codigo_retirada pode ainda nao existir no banco: salva sem ela
            const { codigo_retirada, ...baseData } = quoteData;
            await db.from(SUPABASE_QUOTES_TABLE).insert(baseData);
        }

        // Update coupon usage count
        if (checkoutCouponCode && checkoutDiscount > 0) {
            const coupons = JSON.parse(localStorage.getItem('cabral_coupons') || '[]');
            const idx = coupons.findIndex(c => c.code === checkoutCouponCode);
            if (idx !== -1) {
                coupons[idx].currentUses = (coupons[idx].currentUses || 0) + 1;
                localStorage.setItem('cabral_coupons', JSON.stringify(coupons));
            }
            // Sync usage count to Supabase (shared across devices)
            try {
                const target = coupons[idx];
                if (target) {
                    await db.from(SUPABASE_COUPONS_TABLE)
                        .update({ current_uses: target.currentUses })
                        .eq('id', target.id);
                }
            } catch (e) {
                console.error('Erro ao sincronizar uso do cupom:', e);
            }
        }
    } catch (err) {
        console.error('Erro ao salvar orçamento:', err);
    }

    checkoutDiscount = 0;
    checkoutCouponCode = '';
    checkoutSubtotal = 0;
    checkoutKnownName = null;
    checkoutClientCode = null;

    cart = [];
    saveCart(cart);
    updateCartBadge();
    renderCartSidebar();

    document.getElementById('checkoutOverlay').classList.remove('active');
    document.body.style.overflow = '';
    document.getElementById('checkoutForm').reset();
});

// Product Modal
function openProductModal(productId) {
    window.location.href = _searchResultsActive ? `produto.html?id=${productId}&from=search` : `produto.html?id=${productId}`;
}

window.switchModalImage = function(src, thumbEl) {
    document.getElementById('modalImg').src = src;
    document.querySelectorAll('.modal-thumb').forEach(t => t.classList.remove('active'));
    thumbEl.classList.add('active');
};

const modalClose = document.getElementById('modalClose');
if (modalClose) {
    modalClose.addEventListener('click', () => {
        document.getElementById('productModal').classList.remove('active');
        document.getElementById('modalVideo').src = '';
        document.body.style.overflow = '';
    });
}

document.getElementById('productModal').addEventListener('click', (e) => {
    if (e.target === document.getElementById('productModal')) {
        document.getElementById('productModal').classList.remove('active');
        document.getElementById('modalVideo').src = '';
        document.body.style.overflow = '';
    }
});

document.getElementById('modalQtyMinus')?.addEventListener('click', () => {
    const input = document.getElementById('modalQty');
    input.value = Math.max(1, parseInt(input.value) - 1);
});
document.getElementById('modalQtyPlus')?.addEventListener('click', () => {
    const input = document.getElementById('modalQty');
    input.value = Math.min(parseInt(input.max) || 99, parseInt(input.value) + 1);
});

// Image Zoom
const zoomOverlay = document.getElementById('zoomOverlay');
document.getElementById('zoomBtn')?.addEventListener('click', () => {
    const src = document.getElementById('modalImg').src;
    document.getElementById('zoomImg').src = src;
    zoomOverlay.classList.add('active');
});

document.getElementById('zoomClose')?.addEventListener('click', () => {
    zoomOverlay.classList.remove('active');
});

zoomOverlay?.addEventListener('click', (e) => {
    if (e.target === zoomOverlay) {
        zoomOverlay.classList.remove('active');
    }
});

// Escape key closes modals
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
        document.getElementById('productModal')?.classList.remove('active');
        document.getElementById('modalVideo').src = '';
        zoomOverlay?.classList.remove('active');
        closeCart();
        document.body.style.overflow = '';
    }
});

// Init
async function loadCouponsAsync() {
    try {
        const { data, error } = await db.from(SUPABASE_COUPONS_TABLE).select('*').order('id', { ascending: true });
        if (error) throw error;
        const coupons = (data || []).map(r => ({
            id: r.id, code: r.code, desc: r.descricao, type: r.type,
            value: Number(r.value) || 0, minPurchase: Number(r.min_purchase) || 0,
            expiry: r.expiry, maxUses: Number(r.max_uses) || 0,
            currentUses: Number(r.current_uses) || 0, active: r.active
        }));
        localStorage.setItem('cabral_coupons', JSON.stringify(coupons));
        return coupons;
    } catch (e) {
        console.error('Erro ao carregar cupons:', e);
    }
}

(async function initCatalog() {
    try {
        await fetchCatalogCategories().catch(e => console.error('Categorias:', e));
        await Promise.all([
            fetchCatalogProducts(true).catch(e => console.error('Produtos:', e)),
            fetchCategoryCounts().catch(e => console.error('Contagens:', e)),
            loadCouponsAsync().catch(e => console.error('Cupons:', e))
        ]);
    } catch (e) {
        console.error('Erro no init do catálogo:', e);
    }

    try {
        const urlTag = new URLSearchParams(location.search).get('tag');
        _activeCatalogTag = (SEGMENT_TAGS.includes(urlTag) ? urlTag : null);
        await renderCatalog('all', _activeCatalogTag);
    } catch (e) {
        console.error('Erro ao renderizar catálogo:', e);
        const allGrid = document.getElementById('gridAll');
        if (allGrid) allGrid.innerHTML = '<div style="text-align:center;padding:40px;color:var(--text-muted);grid-column:1/-1;">Não foi possível carregar os produtos agora. Recarregue a página.</div>';
    }

    try { renderFooterCategories(); } catch (e) {}
    try { updateCartBadge(); renderCartSidebar(); } catch (e) {}
    const loader = document.getElementById('catalogLoadMore');
    if (loader) loader.style.display = _catalogAllLoaded ? 'none' : '';
    try { trackVisitor(); } catch (e) {}
    try { initPromoPopup(); } catch (e) {}
    try { restoreAiSearchResults(); } catch (e) {}
})();

async function restoreAiSearchResults() {
    const params = new URLSearchParams(window.location.search);
    if (params.get('restoreSearch') !== '1') return;
    let state = null;
    try { state = JSON.parse(sessionStorage.getItem('cabral_search_state') || 'null'); } catch (e) {}
    if (!state || !state.query) return;
    _aiLastSearch = { query: state.query, category: state.category || null };
    try {
        const { products } = await aiProgressiveSearch(state.query, state.category || null, AI_CATALOG_LIMIT);
        renderSearchResults(products);
    } catch (e) {
        console.error('Erro ao restaurar resultados da busca:', e);
    }
}

// Infinite scroll
let _loadingMore = false;
let _renderedCount = 0;
async function loadMoreProducts() {
    if (_loadingMore || _catalogAllLoaded || _searchResultsActive || _quickFilterActive) return;
    _loadingMore = true;
    const loader = document.getElementById('catalogLoadMore');
    if (loader) loader.style.display = '';
    const prevCount = _catalogProducts.length;
    await fetchCatalogProducts(false);
    const newProducts = _catalogProducts.slice(prevCount);
    if (newProducts.length > 0) {
        const grid = document.getElementById('gridAll');
        if (grid) renderProductGrid(newProducts, grid, true);
    }
    _loadingMore = false;
    if (loader) loader.style.display = _catalogAllLoaded ? 'none' : '';
}
window.addEventListener('scroll', () => {
    if (_catalogAllLoaded) return;
    if (window.innerHeight + window.scrollY >= document.body.offsetHeight - 400) {
        loadMoreProducts();
    }
});

function renderFooterCategories() {
    const container = document.getElementById('footerCategories');
    if (!container || !_catalogCategories.length) return;
    const max = 8;
    const visible = _catalogCategories.slice(0, max);
    let html = visible.map(c => `<a href="#produtos">${escapeHtml(c.nome)}</a>`).join('');
    if (_catalogCategories.length > max) {
        html += `<a href="#produtos" class="footer-more">Outras →</a>`;
    }
    container.innerHTML = html;
}

// Track visitor in Supabase
async function trackVisitor() {
    try {
        let sessionId = sessionStorage.getItem('cabral_session');
        if (!sessionId) {
            sessionId = 'sess_' + Date.now() + '_' + Math.random().toString(36).substring(2, 8);
            sessionStorage.setItem('cabral_session', sessionId);
        }
        await db.from(SUPABASE_VISITORS_TABLE).insert({
            session_id: sessionId,
            page: window.location.pathname
        });
    } catch (err) {
        console.error('Erro ao rastrear visitante:', err);
    }
}

// ===========================
// Promo Popup
// ===========================
async function initPromoPopup() {
    try {
        const { data, error } = await db
            .from('popups')
            .select('id, titulo, mensagem, tipo, produto_codigo, preco_original, preco_promocional, imagem_url, botao_texto, botao_link, ativo, ordem, data_inicio, data_fim')
            .eq('ativo', true)
            .order('ordem', { ascending: true })
            .range(0, 9999);

        if (error) {
            console.error('[Popup] Erro Supabase:', error.message);
            return;
        }

        if (!data || data.length === 0) return;

        const now = new Date();
        const valid = data.filter(p => {
            if (p.data_inicio && new Date(p.data_inicio) > now) return false;
            if (p.data_fim && new Date(p.data_fim) < now) return false;
            return true;
        });

        if (valid.length === 0) return;

        setTimeout(() => showPromoPopup(valid[0]), 2000);
    } catch (err) {
        console.error('[Popup] Erro ao carregar popups:', err);
    }
}

function showPromoPopup(popup) {
    const overlay = document.getElementById('promoPopupOverlay');
    const card = document.getElementById('promoPopupCard');
    if (!overlay || !card) return;

    document.getElementById('promoPopupBadge').textContent = popup.tipo === 'promocao' ? 'Oferta do Dia' : (popup.titulo || 'Aviso');
    document.getElementById('promoPopupTitle').textContent = popup.titulo || '';
    document.getElementById('promoPopupMsg').textContent = popup.mensagem || '';

    const pricing = document.getElementById('promoPopupPricing');
    const oldPrice = document.getElementById('promoPopupOldPrice');
    const newPrice = document.getElementById('promoPopupNewPrice');

    if (popup.tipo === 'promocao' && popup.preco_original) {
        pricing.style.display = 'flex';
        oldPrice.textContent = 'R$ ' + parseFloat(popup.preco_original).toFixed(2).replace('.', ',');
        newPrice.textContent = popup.preco_promocional ? 'R$ ' + parseFloat(popup.preco_promocional).toFixed(2).replace('.', ',') : '';
    } else {
        pricing.style.display = 'none';
    }

    const imgWrap = document.getElementById('promoPopupImageWrap');
    const img = document.getElementById('promoPopupImg');
    if (popup.tipo === 'promocao' && popup.produto_codigo) {
        const product = _catalogProducts.find(p => p.codigo && p.codigo.toLowerCase() === popup.produto_codigo.toLowerCase());
        if (product && product.imagens && product.imagens.length > 0) {
            img.src = product.imagens[0].replace('.webp', '_thumb.webp');
            img.onerror = function() { this.onerror = null; this.src = product.imagens[0]; };
            imgWrap.style.display = '';
        } else {
            imgWrap.style.display = 'none';
        }
    } else if (popup.imagem_url) {
        img.src = popup.imagem_url;
        imgWrap.style.display = '';
    } else {
        imgWrap.style.display = 'none';
    }

    const btn = document.getElementById('promoPopupBtn');
    btn.textContent = popup.botao_texto || 'Ver Produto';
    if (popup.tipo === 'promocao' && popup.produto_codigo) {
        const product = _catalogProducts.find(p => p.codigo && p.codigo.toLowerCase() === popup.produto_codigo.toLowerCase());
        btn.href = product ? '#produtos' : (popup.botao_link || '#');
        btn.onclick = function(e) {
            if (product) {
                e.preventDefault();
                closePromoPopup();
                openProductModal(product);
            }
        };
    } else {
        btn.href = popup.botao_link || '#';
        btn.onclick = function() { closePromoPopup(); };
    }

    overlay.style.display = 'flex';

    const progressBar = document.getElementById('promoPopupProgressBar');
    progressBar.style.animation = 'none';
    progressBar.offsetHeight;
    progressBar.style.animation = 'popupProgress 8s linear forwards';

    const fadeTimer = setTimeout(() => closePromoPopup(), 8000);

    document.getElementById('promoPopupClose').onclick = function() {
        clearTimeout(fadeTimer);
        closePromoPopup();
    };

    overlay.addEventListener('click', function(e) {
        if (e.target === overlay) {
            clearTimeout(fadeTimer);
            closePromoPopup();
        }
    });

    sessionStorage.setItem('cabral_popup_shown', '1');
}

function closePromoPopup() {
    const overlay = document.getElementById('promoPopupOverlay');
    if (overlay) {
        overlay.style.animation = 'popupFadeIn 0.3s ease reverse';
        setTimeout(() => {
            overlay.style.display = 'none';
            overlay.style.animation = '';
        }, 280);
    }
}

/* ============================================================
   Hero rápido de Natal — busca inteligente + atalhos
   ============================================================ */
(function initHeroQuick() {
    const form = document.getElementById('heroAiForm');
    const input = document.getElementById('heroAiInput');
    const panel = document.getElementById('heroAiResults');
    const grid = document.getElementById('heroAiResultsGrid');
    const titleEl = document.getElementById('heroAiResultsTitle');
    const msgEl = document.getElementById('heroAiResultsMsg');
    const closeBtn = document.getElementById('heroAiResultsClose');
    const seeAllBtn = document.getElementById('heroAiSeeAll');
    const chatBtn = document.getElementById('heroAiChat');
    if (!form || !input || !panel || !grid) return;

    let lastQuery = '';

    // Placeholder animado: exemplos de busca
    (function initSearchExamples() {
        const examples = [
            'Ex: furar porcelanato sem quebrar',
            'Ex: remover ferrugem de portão',
            'Ex: disco de corte para ferro',
            'Ex: tinta para pintura externa',
            'Ex: parafuso para madeira',
            'Ex: furadeira Bosch profissional'
        ];
        const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (reduce) return;
        let i = 0;
        let char = 0;
        let deleting = false;
        let timer = null;

        function tick() {
            if (document.activeElement === input || input.value.trim()) {
                timer = setTimeout(tick, 400);
                return;
            }
            const text = examples[i];
            if (!deleting) {
                char++;
                input.setAttribute('placeholder', text.slice(0, char));
                if (char >= text.length) {
                    deleting = true;
                    timer = setTimeout(tick, 1700);
                    return;
                }
                timer = setTimeout(tick, 38 + Math.random() * 28);
            } else {
                char--;
                input.setAttribute('placeholder', text.slice(0, Math.max(0, char)));
                if (char <= 0) {
                    deleting = false;
                    i = (i + 1) % examples.length;
                    timer = setTimeout(tick, 260);
                    return;
                }
                timer = setTimeout(tick, 18);
            }
        }

        function start() {
            if (timer) clearTimeout(timer);
            timer = setTimeout(tick, 700);
        }
        function stopAndReset() {
            if (timer) clearTimeout(timer);
            timer = null;
            // mantém placeholder padrão quando focado/vazio
            if (!input.value.trim()) input.setAttribute('placeholder', 'Ex: furar porcelanato, remover ferrugem, disco para ferro...');
        }

        input.addEventListener('focus', () => {
            if (timer) { clearTimeout(timer); timer = null; }
            if (!input.value.trim()) input.setAttribute('placeholder', 'Ex: furar porcelanato, remover ferrugem, disco para ferro...');
        });
        input.addEventListener('blur', () => {
            if (!input.value.trim()) start();
        });
        input.addEventListener('input', () => {
            if (input.value.trim()) {
                if (timer) { clearTimeout(timer); timer = null; }
            } else if (document.activeElement !== input) {
                start();
            }
        });

        start();
    })();

    function openPanel() { panel.classList.add('is-open'); }
    function closePanel() { panel.classList.remove('is-open'); }

    function productCard(p) {
        const hasPromo = (p.ispromocao || p.isPromocao) && Number(p.precopromocional) > 0 && Number(p.precopromocional) < Number(p.preco);
        const price = hasPromo ? Number(p.precopromocional) : Number(p.preco);
        const oldPrice = hasPromo ? `<s>${formatPrice(p.preco)}</s>` : '';
        const img = (p.imagens && p.imagens.length) ? p.imagens[0].replace('.webp', '_thumb.webp') : '';
        const fallback = (p.imagens && p.imagens.length) ? p.imagens[0] : '';
        return `
            <a class="qx-result" href="produto.html?id=${encodeURIComponent(p.id)}">
                <span class="qx-result-img">
                    ${img ? `<img src="${escapeHtml(img)}" alt="" loading="lazy" onerror="this.onerror=null;this.src='${escapeHtml(fallback)}'">` : '<i class="fas fa-image"></i>'}
                </span>
                <span class="qx-result-info">
                    <strong>${escapeHtml(p.nome || '')}</strong>
                    <small>${escapeHtml(p.categoria || '')}</small>
                    <span class="qx-result-price">${oldPrice}${formatPrice(price)}</span>
                </span>
            </a>
        `;
    }

    async function runSearch(term) {
        const query = String(term || '').trim();
        if (!query) { input.focus(); return; }
        lastQuery = query;
        titleEl.innerHTML = 'Buscando por &ldquo;' + escapeHtml(query) + '&rdquo;...';
        if (msgEl) { msgEl.style.display = 'none'; msgEl.textContent = ''; }
        grid.innerHTML = '<div class="qx-results-loading"><i class="fas fa-spinner fa-spin"></i> Buscando no catálogo...</div>';
        seeAllBtn.style.display = 'none';
        openPanel();
        try {
            const result = await aiProgressiveSearch(query, null, 6);
            let products = result.products || [];
            if (products.length || (result.problem && ((result.problem.principalIds || []).length || (result.problem.complementarIds || []).length))) {
                const principalIds = (result.problem && result.problem.principalIds) || [];
                const complementarIds = (result.problem && result.problem.complementarIds) || [];
                if (principalIds.length || complementarIds.length) {
                    const wantedIds = [...principalIds, ...complementarIds];
                    const byId = new Map(products.map(p => [p.id, p]));
                    const missingIds = wantedIds.filter(id => !byId.has(id));
                    if (missingIds.length && typeof db !== 'undefined' && typeof SUPABASE_PRODUCTS_TABLE !== 'undefined') {
                        try {
                            const { data: extra } = await db
                                .from(SUPABASE_PRODUCTS_TABLE)
                                .select('*')
                                .in('id', missingIds.slice(0, 12))
                                .eq('visivel', true);
                            (extra || []).forEach(p => byId.set(p.id, p));
                        } catch (_) { /* fallback: usa só os retornados */ }
                    }
                    const orderBy = (ids) => ids.map(id => byId.get(id)).filter(Boolean);
                    const principais = orderBy(principalIds);
                    const complementares = orderBy(complementarIds);
                    const seen = new Set([...principais, ...complementares].map(p => p.id));
                    const outros = products.filter(p => !seen.has(p.id));
                    // Para problemas: 6 primeiros são os prioritários (principais)
                    products = [...principais, ...complementares, ...outros].slice(0, 6);
                } else {
                    products = products.slice(0, 6);
                }
                const matched = result.matchedQuery && result.matchedQuery !== query
                    ? ` <small>resultados para &ldquo;${escapeHtml(result.matchedQuery)}&rdquo;</small>`
                    : '';
                titleEl.innerHTML = `<strong>${result.total || products.length}</strong> resultado(s) para &ldquo;${escapeHtml(query)}&rdquo;${matched}`;
                if (msgEl) {
                    const problemMsg = result.problem && (result.problem.mensagem_ia || result.problem.mensagemIa || '').trim();
                    const problemTip = result.problem && (result.problem.dica_cabral || result.problem.dicaCabral || '').trim();
                    let heroMsg = '';
                    if (problemMsg) heroMsg = problemMsg;
                    else if (result.problem && result.problem.titulo) heroMsg = `Aqui estão os produtos principais para ${result.problem.titulo.toLowerCase()}.`;

                    if (problemTip) heroMsg = (heroMsg ? heroMsg + '\n\n' : '') + 'Dica do Cabral: ' + problemTip;
                    if (heroMsg) { msgEl.textContent = heroMsg; msgEl.style.display = ''; }
                    else { msgEl.style.display = 'none'; msgEl.textContent = ''; }
                    setActiveProblemTip(problemTip);
                }
                grid.innerHTML = products.map(productCard).join('');
                seeAllBtn.style.display = '';
            } else {
                titleEl.innerHTML = 'Nenhum resultado para &ldquo;' + escapeHtml(query) + '&rdquo;';
                if (msgEl) { msgEl.style.display = 'none'; msgEl.textContent = ''; }
                grid.innerHTML = '<div class="qx-results-empty"><i class="fas fa-box-open"></i><p>Tente outro nome, marca ou uso do produto.</p></div>';
                seeAllBtn.style.display = 'none';
            }
        } catch (e) {
            console.error('Erro na busca do hero:', e);
            titleEl.textContent = 'Não foi possível buscar agora';
            if (msgEl) { msgEl.style.display = 'none'; msgEl.textContent = ''; }
            grid.innerHTML = '<div class="qx-results-empty"><i class="fas fa-triangle-exclamation"></i><p>Tente novamente em instantes.</p></div>';
            seeAllBtn.style.display = 'none';
        }
    }

    form.addEventListener('submit', (e) => {
        e.preventDefault();
        runSearch(input.value);
    });

    document.querySelectorAll('.qx-chips [data-q]').forEach(btn => {
        btn.addEventListener('click', () => {
            input.value = btn.dataset.q || '';
            runSearch(input.value);
        });
    });

    closeBtn?.addEventListener('click', closePanel);

    seeAllBtn?.addEventListener('click', async () => {
        if (!lastQuery) return;
        closePanel();
        _aiLastSearch = { query: lastQuery, category: null };
        try {
            const result = await aiProgressiveSearch(lastQuery, null, AI_CATALOG_LIMIT);
            let products = result.products || [];
            const pIds = (result.problem && result.problem.principalIds) || [];
            const cIds = (result.problem && result.problem.complementarIds) || [];
            if (pIds.length || cIds.length) {
                const byId = new Map(products.map(p => [p.id, p]));
                const orderBy = (ids) => ids.map(id => byId.get(id)).filter(Boolean);
                const principais = orderBy(pIds);
                const complementares = orderBy(cIds);
                const seen = new Set([...principais, ...complementares].map(p => p.id));
                products = [...principais, ...complementares, ...products.filter(p => !seen.has(p.id))];
            }
            renderSearchResults(products);
        } catch (e) {
            console.error('Erro ao abrir todos os resultados:', e);
        }
    });

    chatBtn?.addEventListener('click', () => {
        const query = lastQuery;
        closePanel();
        document.getElementById('ai-assistant')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        if (query && aiInput) {
            setTimeout(() => {
                aiInput.value = query;
                handleAiInput();
            }, 450);
        }
    });

    document.addEventListener('click', (e) => {
        if (!panel.classList.contains('is-open')) return;
        if (panel.contains(e.target) || form.contains(e.target)) return;
        closePanel();
    });

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') closePanel();
    });

    function renderQuickCatalog(products, title, icon) {
        const secAll = document.getElementById('catalogAll');
        const allGrid = document.getElementById('gridAll');
        const secDestaques = document.getElementById('catalogDestaques');
        const secPromos = document.getElementById('catalogPromos');
        const empty = document.getElementById('catalogEmpty');
        const activeFilters = document.getElementById('catalogActiveFilters');
        if (!secAll || !allGrid) return;

        secDestaques.style.display = 'none';
        secPromos.style.display = 'none';
        secAll.style.display = '';
        _searchResultsActive = false;
        _quickFilterActive = true;
        _activeCatalogTag = null;
        if (activeFilters) activeFilters.innerHTML = '';
        const dropdownLabel = document.getElementById('catalogDropdownLabel');
        if (dropdownLabel) dropdownLabel.textContent = 'Todas as Categorias';
        document.querySelectorAll('#catalogDropdownList .catalog-dropdown-item').forEach(i => i.classList.toggle('active', i.dataset.cat === 'all'));
        try { sessionStorage.removeItem('cabral_search_state'); } catch (e) {}

        const loader = document.getElementById('catalogLoadMore');
        if (loader) loader.style.display = 'none';

        const backBtn = `<button type="button" id="quickFilterBack" style="margin-left:auto;background:none;border:1px solid #d8e1dc;color:#3b5a4c;padding:6px 12px;border-radius:999px;font:600 0.78rem Inter,sans-serif;cursor:pointer;display:inline-flex;align-items:center;gap:8px;"><i class="fas fa-arrow-left"></i> Ver todos os produtos</button>`;
        if (!products.length) {
            allGrid.innerHTML = '';
            if (empty) {
                empty.style.display = '';
                empty.querySelector('p').textContent = title === 'Promoções'
                    ? 'Nenhuma promoção ativa agora'
                    : title === 'Saldão'
                        ? 'Nenhum produto em saldo agora'
                        : 'Nenhum produto encontrado';
                empty.querySelector('span').textContent = 'Volte ao catálogo para ver todos os produtos.';
            }
            secAll.querySelector('.catalog-subtitle').innerHTML = `<span style="display:inline-flex;align-items:center;gap:10px;"><i class="${icon}"></i> ${escapeHtml(title)}</span>${backBtn}`;
        } else {
            if (empty) empty.style.display = 'none';
            secAll.querySelector('.catalog-subtitle').innerHTML =
                `<span style="display:inline-flex;align-items:center;gap:10px;flex-wrap:wrap;"><i class="${icon}"></i> ${escapeHtml(title)} <span class="catalog-quick-count">${products.length} itens</span></span>${backBtn}`;
            renderProductGrid(products, allGrid);
        }

        const subtitle = secAll.querySelector('.catalog-subtitle');
        if (subtitle) { subtitle.style.display = 'flex'; subtitle.style.alignItems = 'center'; subtitle.style.justifyContent = 'space-between'; subtitle.style.gap = '12px'; subtitle.style.flexWrap = 'wrap'; }
        document.getElementById('quickFilterBack')?.addEventListener('click', async () => {
            _quickFilterActive = false;
            try { sessionStorage.removeItem('cabral_search_state'); } catch (e) {}
            await renderCatalog('all');
            document.getElementById('produtos')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        });

        document.getElementById('produtos')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    async function fetchQuickProducts(kind) {
        const fields = 'id, codigo, nome, marca, categoria, subcategoria, preco, unidade, imagens, palavraschave, visivel, estoque, isdestaque, ispromocao, precopromocional, issaldo, precosaldo, produto_problemas(problemas(id, titulo, descricao, palavras_chave, mensagem_ia, dica_cabral, ativo))';
        const fieldsFallback = 'id, codigo, nome, marca, categoria, subcategoria, preco, unidade, imagens, palavraschave, visivel, estoque, isdestaque, ispromocao, precopromocional, issaldo, precosaldo, produto_problemas(problemas(id, titulo, descricao, palavras_chave, mensagem_ia, dica_cabral, ativo))';
        const query = (f = fields) => db.from(SUPABASE_PRODUCTS_TABLE).select(f).eq('visivel', true);

        if (kind === 'best') {
            let { data, error } = await query().eq('isdestaque', true).order('id', { ascending: true }).limit(120);
            if (error) ({ data, error } = await query(fieldsFallback).eq('isdestaque', true).order('id', { ascending: true }).limit(120));
            if (error) throw error;
            return { products: data || [], title: 'Mais Vendidos', icon: 'fas fa-fire' };
        }

        if (kind === 'promo') {
            let { data, error } = await query()
                .eq('ispromocao', true)
                .gt('precopromocional', 0)
                .order('precopromocional', { ascending: true })
                .limit(120);
            if (error) ({ data, error } = await query(fieldsFallback).eq('ispromocao', true).gt('precopromocional', 0).order('precopromocional', { ascending: true }).limit(120));
            if (error) throw error;
            return { products: data || [], title: 'Promoções', icon: 'fas fa-tags' };
        }

        // Saldão: produtos marcados como saldo
        let { data, error } = await query()
            .eq('issaldo', true)
            .order('id', { ascending: true })
            .limit(120);
        if (error) {
            // fallback: se coluna issaldo não existe ainda, usa lógica antiga
            const { data: promoRows, error: promoError } = await query(fieldsFallback)
                .eq('ispromocao', true)
                .gt('precopromocional', 0)
                .limit(1000);
            if (promoError) throw promoError;
            const discounted = (promoRows || []).filter(p => Number(p.precopromocional) < Number(p.preco));
            if (discounted.length) {
                discounted.sort((a, b) => {
                    const da = (Number(a.preco) - Number(a.precopromocional)) / Number(a.preco);
                    const dbDiscount = (Number(b.preco) - Number(b.precopromocional)) / Number(b.preco);
                    return dbDiscount - da;
                });
                return { products: discounted.slice(0, 120), title: 'Saldão', icon: 'fas fa-percent' };
            }
            return { products: [], title: 'Saldão', icon: 'fas fa-percent' };
        }
        const saldoProducts = (data || []).filter(p => {
            const preco = Number(p.preco) || 0;
            const ps = Number(p.precosaldo) || 0;
            return ps > 0 ? ps < preco : true;
        });
        return { products: saldoProducts, title: 'Saldão', icon: 'fas fa-percent' };
    }

    async function openQuickFilter(kind) {
        const secAll = document.getElementById('catalogAll');
        const allGrid = document.getElementById('gridAll');
        if (!secAll || !allGrid) return;

        const secDestaques = document.getElementById('catalogDestaques');
        const secPromos = document.getElementById('catalogPromos');
        const empty = document.getElementById('catalogEmpty');
        secDestaques.style.display = 'none';
        secPromos.style.display = 'none';
        secAll.style.display = '';
        if (empty) empty.style.display = 'none';
        allGrid.innerHTML = '<div class="qx-catalog-loading"><i class="fas fa-spinner fa-spin"></i><p>Carregando produtos...</p></div>';
        document.getElementById('produtos')?.scrollIntoView({ behavior: 'smooth', block: 'start' });

        try {
            const result = await fetchQuickProducts(kind);
            const products = result.products.filter(p => p.imagens && p.imagens.length).length >= 12
                ? result.products.filter(p => p.imagens && p.imagens.length)
                : result.products;
            renderQuickCatalog(products.slice(0, 120), result.title, result.icon);
        } catch (e) {
            console.error('Erro ao carregar atalho do hero:', e);
            renderQuickCatalog([], kind === 'promo' ? 'Promoções' : 'Catálogo', 'fas fa-boxes-stacked');
        }
    }

    document.querySelectorAll('.qx-action[data-quick]').forEach(btn => {
        btn.addEventListener('click', () => openQuickFilter(btn.dataset.quick));
    });

    // Link direto para um atalho: ?atalho=best|promo|saldao#produtos
    const shortcut = new URLSearchParams(window.location.search).get('atalho');
    if (['best', 'promo', 'saldao'].includes(shortcut)) {
        setTimeout(() => openQuickFilter(shortcut), 600);
    }
})();
