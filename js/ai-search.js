/* =============================================
 * Cabral Ferramentas - Motor de busca do assistente IA
 * Funciona em browser (globalThis.AiSearch) e em Node (module.exports)
 * ============================================= */
(function (global) {
    'use strict';

    const STOP_WORDS = ['ola', 'bom', 'boa', 'dia', 'noite', 'tarde', 'preciso', 'quero', 'gostaria', 'pode', 'me', 'meu', 'minha', 'um', 'uma', 'para', 'pra', 'com', 'sem', 'que', 'tem', 'tenho', 'estou', 'voce', 'voces', 'poderia', 'ajuda', 'ajudar', 'obrigado', 'obrigada', 'por', 'favor', 'isso', 'entao', 'mais', 'bem', 'muito', 'qual', 'onde', 'como', 'ja', 'ainda', 'sempre', 'talvez', 'precisar', 'buscar', 'procurar', 'saber', 'achar', 'encontrar', 'produto', 'produtos', 'coisa', 'algo', 'kit', 'cabral', 'ferramentas', 'vcs', 'vc', 'tb', 'tbm', 'ai', 'ei', 'ta', 'to', 'nos', 'aqui', 'ali', 'la', 'neles', 'delas', 'deles', 'ate', 'desde', 'entre', 'apos', 'contra', 'sob', 'sobre', 'nao', 'num', 'numa', 'sao', 'todo', 'toda', 'esse', 'essa', 'esses', 'essas', 'este', 'esta', 'aquele', 'aquela', 'lhe', 'lhes', 'se', 'si', 'consigo', 'convosco', 'perante', 'tras', 'de', 'da', 'do', 'dos', 'das', 'na', 'no', 'nas', 'em', 'pro', 'pra', 'pela', 'pelas', 'pelo', 'pelos', 'outra', 'outro', 'outras', 'outros', 'tipo', 'item', 'algum', 'alguma', 'nenhum', 'd', 'e', 'eu', 'tu', 'ele', 'ela', 'nos', 'eles', 'elas', 'sou', 'esta', 'estamos', 'estao', 'fui', 'ser', 'ter', 'comprar', 'compra', 'precisando', 'querendo', 'problema', 'problemas', 'resolver', 'resolucao', 'solucao', 'filha', 'filho', 'pai', 'mae', 'marido', 'esposa', 'amigo', 'amiga', 'cliente', 'indica', 'indicar', 'indicado', 'indicacao', 'recomenda', 'recomendar', 'recomendado', 'recomendacao', 'sugere', 'sugerir', 'sugerido', 'sugestao', 'opcao', 'opcoes', 'serve', 'servir', 'usar', 'uso', 'melhor', 'ideal'];

    const SYNONYMS = {
        'phillips': ['philips'],
        'philips': ['cruz'],
        'cruz': ['philips'],
        'estrela': ['philips', 'cruz'],
        'allen': ['sextavado'],
        'hexagonal': ['sextavado'],
        'boca': ['combinada'],
        'metrica': ['trena'],
        'perfurar': ['broca', 'furadeira', 'furo', 'furar'],
        'perfuracao': ['broca', 'furo', 'furadeira'],
        'furo': ['furar', 'perfurar', 'broca', 'furadeira'],
        'furar': ['furo', 'perfurar', 'broca', 'furadeira'],
        'furado': ['furo', 'furar'],
        'broca': ['furadeira', 'perfurar', 'furo'],
        'furadeira': ['broca', 'perfurar', 'furo'],
        'lixar': ['lixa'],
        'serrote': ['serra'],
        'medir': ['trena', 'metro'],
        'medida': ['trena'],
        'chaves': ['chave'],
        'parafusar': ['parafuso'],
        'parafusos': ['parafuso'],
        'furadeiras': ['furadeira'],
        'brocas': ['broca'],
        'martelos': ['martelo'],
        'alicates': ['alicate'],
        'serras': ['serra'],
        'pintar': ['pintura', 'pintado', 'pintor', 'rolo', 'pincel'],
        'pintura': ['pintar', 'pintado', 'pintor', 'tinta'],
        'pintado': ['pintar', 'pintura'],
        'pintor': ['pintar', 'pintura'],
        'tinta': ['pintura', 'pintar', 'pintado'],
        'rolo': ['pintura', 'pintar'],
        'pincel': ['pintura', 'pintar'],
        'consertar': ['reparo', 'conserto', 'arrumar'],
        'conserto': ['consertar', 'reparo', 'arrumar'],
        'reparo': ['consertar', 'conserto', 'arrumar'],
        'arrumar': ['consertar', 'reparo', 'conserto'],
        'limpar': ['limpeza', 'higienizar'],
        'limpeza': ['limpar', 'higienizar'],
        'energia': ['eletricidade', 'corrente', 'tomada'],
        'eletricidade': ['energia', 'corrente', 'tomada'],
        'curto': ['energia', 'eletricidade'],
        'ferragem': ['fechadura', 'porta']
    };

    function normalize(s) {
        return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
    }

    function stemWord(w) {
        if (w.length > 3 && w.endsWith('s')) return w.slice(0, -1);
        return w;
    }

    function expandToken(w) {
        const out = [];
        const m = w.match(/^(\d+(?:[.,]\d+)?)([a-z]+)$/);
        if (m) {
            const num = m[1];
            const frac = num.match(/^(\d+)[.,](\d+)$/);
            if (frac) out.push(frac[1].replace(/^0+(?=\d)/, ''));
            else out.push(num.replace(/^0+(?=\d)/, ''));
        } else if (/^\d+[.,]\d+$/.test(w)) {
            out.push(w.split(/[.,]/)[0].replace(/^0+(?=\d)/, ''));
        } else if (/^\d+$/.test(w)) {
            out.push(w.replace(/^0+(?=\d)/, ''));
        }
        return out;
    }

    function tokenizeField(str) {
        const set = new Set();
        for (const w of normalize(str).replace(/[&+]+/g, ' ').split(/\s+/)) {
            if (w.length < 2) continue;
            set.add(stemWord(w));
            for (const e of expandToken(w)) set.add(e);
        }
        return set;
    }

    function extractKeywords(text) {
        const normalized = normalize(text).replace(/[^\w\s]/g, '');
        return normalized.split(/\s+/).filter(w => w.length >= 2 && !STOP_WORDS.includes(w));
    }

    function fuzzyVariants(t) {
        const out = new Set();
        if (t.length < 4) return [];
        const letters = 'abcdefghijklmnopqrstuvwxyz0123456789';
        for (let i = 0; i < t.length; i++) out.add(t.slice(0, i) + t.slice(i + 1));
        for (let i = 0; i < t.length; i++) {
            for (const c of letters) out.add(t.slice(0, i) + c + t.slice(i + 1));
        }
        for (let i = 0; i <= t.length; i++) {
            for (const c of letters) out.add(t.slice(0, i) + c + t.slice(i));
        }
        for (let i = 0; i < t.length - 1; i++) out.add(t.slice(0, i) + t[i + 1] + t[i] + t.slice(i + 2));
        out.delete(t);
        return out;
    }

    function buildSearchIndex(products) {
        const tokenIndex = new Map();
        const tokens = new Set();
        const byId = new Map();
        const byCode = new Map();
        const problemPhrases = [];

        const addToken = (tok, id, w) => {
            if (!tok || tok.length < 2) return;
            tokens.add(tok);
            let m = tokenIndex.get(tok);
            if (!m) { m = new Map(); tokenIndex.set(tok, m); }
            const prev = m.get(id) || 0;
            if (w > prev) m.set(id, w);
        };

        for (const p of products) {
            byId.set(p.id, p);
            if (p.codigo) byCode.set(p.codigo, p);
            const fields = [
                [p.nome, 5],
                [(p.palavraschave || p.palavrasChave || []).join(' '), 4],
                [p.subcategoria, 3],
                [p.marca, 3],
                [p.categoria, 2],
                [p.codigo, 6]
            ];
            for (const [txt, w] of fields) {
                if (!txt) continue;
                for (const tok of tokenizeField(txt)) addToken(tok, p.id, w);
            }
            if (p.codigo) {
                const codeNorm = normalize(String(p.codigo)).replace(/[^a-z0-9]/g, '');
                if (codeNorm) addToken(codeNorm, p.id, 6);
            }
            if (p.marca) {
                const bp = normalize(p.marca).replace(/[^a-z0-9]/g, '');
                if (bp) addToken(bp, p.id, 3);
            }

            // Problemas vinculados: peso alto porque o cliente descreve o problema,
            // não necessariamente o produto.
            const links = p.produto_problemas || p.produtoProblemas || [];
            for (const link of links) {
                const prob = link && (link.problemas || link.problema || link);
                if (!prob || prob.ativo === false) continue;
                const kw = Array.isArray(prob.palavras_chave)
                    ? prob.palavras_chave.join(' ')
                    : (prob.palavrasChave || '');
                for (const [txt, w] of [
                    [prob.titulo, 6],
                    [kw, 6],
                    [prob.descricao, 5]
                ]) {
                    if (!txt) continue;
                    for (const tok of tokenizeField(txt)) addToken(tok, p.id, w);
                }
                const problemBase = {
                    id: p.id,
                    produtoId: p.id,
                    problemaId: prob.id || null,
                    titulo: prob.titulo || '',
                    mensagem_ia: prob.mensagem_ia || prob.mensagemIa || '',
                    dica_cabral: prob.dica_cabral || prob.dicaCabral || '',
                    tipo: (String(link.tipo || 'principal').toLowerCase() === 'complementar') ? 'complementar' : 'principal',
                    ordem: parseInt(link.ordem, 10) || 0
                };
                if (prob.titulo) {
                    const phrase = normalize(prob.titulo).replace(/[^\w\s]/g, ' ').replace(/\s+/g, ' ').trim();
                    if (phrase.length >= 5) problemPhrases.push({ ...problemBase, text: phrase, source: 'titulo' });
                }
                // Palavras-chave do problema também disparam a mensagem/dica no hero
                const kwList = Array.isArray(prob.palavras_chave)
                    ? prob.palavras_chave
                    : String(prob.palavrasChave || prob.palavras_chave || '').split(',');
                for (const rawKw of kwList) {
                    const kwPhrase = normalize(String(rawKw || '')).replace(/[^\w\s]/g, ' ').replace(/\s+/g, ' ').trim();
                    if (kwPhrase.length < 3) continue;
                    // evita duplicar quando keyword é igual ao título
                    const titleNorm = normalize(prob.titulo || '').replace(/[^\w\s]/g, ' ').replace(/\s+/g, ' ').trim();
                    if (kwPhrase === titleNorm) continue;
                    problemPhrases.push({ ...problemBase, text: kwPhrase, source: 'keyword' });
                }
            }
        }
        return { byId, byCode, tokenIndex, tokens: [...tokens], products, problemPhrases };
    }

    function matchesCategory(p, catNorm) {
        const cat = normalize(p.categoria || '');
        const sub = normalize(p.subcategoria || '');
        const kw = normalize((p.palavraschave || p.palavrasChave || []).join(' '));
        const nome = normalize(p.nome || '');
        return cat.includes(catNorm) || sub.includes(catNorm) || kw.includes(catNorm) || nome.includes(catNorm);
    }

    function searchIndex(index, query, category, limit) {
        limit = limit || 8;
        const rawTerms = extractKeywords(query).map(stemWord).filter(w => w.length >= 2);
        const terms = [...new Set(rawTerms.flatMap(t => [t, ...expandToken(t)]))];
        if (terms.length === 0) return [];

        const { byId, tokenIndex, tokens, products, problemPhrases } = index;

        const termHits = new Map();
        const required = [];

        for (const t of terms) {
            const hits = new Map();
            const collect = (tok, weightScale) => {
                const m = tokenIndex.get(tok);
                if (!m) return;
                for (const [id, w] of m) {
                    const nw = Math.max(hits.get(id) || 0, w * weightScale);
                    hits.set(id, nw);
                }
            };

            collect(t, 1);
            for (const syn of (SYNONYMS[t] || [])) collect(syn, 0.85);

            if (hits.size === 0 && t.length >= 4) {
                const prefix = new Map();
                for (const tok of tokens) {
                    if (tok.startsWith(t)) {
                        const m = tokenIndex.get(tok);
                        for (const [id, w] of m) {
                            const cur = prefix.get(id) || 0;
                            const nw = w * 0.5;
                            if (nw > cur) prefix.set(id, nw);
                        }
                    }
                }
                for (const [id, w] of prefix) hits.set(id, Math.max(hits.get(id) || 0, w));
            }

            if (hits.size === 0 && t.length >= 4) {
                for (const v of fuzzyVariants(t)) collect(v, 0.5);
            }

            if (hits.size > 0) {
                termHits.set(t, hits);
                required.push(t);
            }
        }

        if (required.length === 0) return [];

        // Frases de problema: se o cliente descreve o problema, os produtos
        // vinculados recebem um reforço direto (mesmo com poucos termos).
        const phraseBoost = new Map();
        const queryNorm = normalize(query).replace(/[^\w\s]/g, ' ').replace(/\s+/g, ' ').trim();
        const queryWords = queryNorm.split(/\s+/).filter(w => w.length >= 3 && !STOP_WORDS.includes(w));
        const qSet = new Set();
        for (const w of queryWords) { qSet.add(w); qSet.add(stemWord(w)); }
        // mapa problema -> produtos vinculados (para reforçar todos do problema)
        const problemToProducts = new Map();
        if (Array.isArray(problemPhrases)) {
            for (const entry of problemPhrases) {
                const pid = entry.problemaId || null;
                const prodId = entry.produtoId || entry.id;
                if (!pid || !prodId) continue;
                if (!problemToProducts.has(pid)) problemToProducts.set(pid, new Set());
                problemToProducts.get(pid).add(prodId);
            }
        }
        if (Array.isArray(problemPhrases) && queryWords.length) {
            for (const entry of problemPhrases) {
                const text = entry.text;
                const id = entry.produtoId || entry.id;
                const words = text.split(/\s+/).filter(w => w.length >= 3 && !STOP_WORDS.includes(w));
                if (!words.length) continue;
                const exact = queryNorm.includes(text);
                const covered = words.every(w => qSet.has(w) || qSet.has(stemWord(w)));
                if (exact || covered) {
                    const boost = exact ? 14 : 10;
                    if (boost > (phraseBoost.get(id) || 0)) phraseBoost.set(id, boost);
                    // reforça todos os produtos vinculados ao mesmo problema
                    const linked = problemToProducts.get(entry.problemaId);
                    if (linked) {
                        for (const linkedId of linked) {
                            if (boost > (phraseBoost.get(linkedId) || 0)) phraseBoost.set(linkedId, boost);
                        }
                    }
                }
            }
        }

        const catBoost = new Map();
        let catNorm = category ? normalize(category) : '';
        if (catNorm.startsWith('_')) catNorm = catNorm.slice(1);
        if (catNorm) {
            for (const p of products) {
                if (matchesCategory(p, catNorm)) catBoost.set(p.id, 2);
            }
        }

        let anchor = required[0];
        let anchorCount = -1;
        for (const t of required) {
            if (termHits.get(t).size > anchorCount) { anchorCount = termHits.get(t).size; anchor = t; }
        }
        const need = Math.max(1, Math.ceil(required.length / 2));

        const scored = [];
        for (const p of products) {
            let score = 0;
            let matched = 0;
            let anchorOk = false;
            for (const t of required) {
                const w = termHits.get(t).get(p.id) || 0;
                if (w > 0) {
                    matched++;
                    score += w;
                    if (t === anchor) anchorOk = true;
                }
            }
            const problemHit = phraseBoost.get(p.id) || 0;
            if (!problemHit && (!anchorOk || matched < need)) continue;
            score += problemHit;
            score += catBoost.get(p.id) || 0;
            scored.push({ p, score, ratio: matched / required.length });
        }

        scored.sort((a, b) => b.ratio - a.ratio || b.score - a.score || a.p.nome.localeCompare(b.p.nome, 'pt-BR'));
        return scored.slice(0, limit).map(s => s.p);
    }

    function termFrequency(index, token) {
        const m = index.tokenIndex.get(token);
        return m ? m.size : 0;
    }

    function matchProblem(index, query, matchedProducts) {
        const phrases = (index && index.problemPhrases) || [];
        if (!phrases.length) return null;
        const queryNorm = normalize(query).replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
        const rawQueryWords = queryNorm.split(/\s+/).filter(w => w.length >= 2 && !STOP_WORDS.includes(w));
        if (!rawQueryWords.length) return null;

        // Expand query words with stems/synonyms so "pintura" matches "pintar"
        const qSet = new Set();
        for (const w of rawQueryWords) {
            const sw = stemWord(w);
            qSet.add(sw);
            qSet.add(w);
            for (const syn of (SYNONYMS[sw] || SYNONYMS[w] || [])) qSet.add(stemWord(normalize(syn)));
        }

        const matchedIds = new Set((matchedProducts || []).map(p => p && p.id).filter(Boolean));
        let best = null;
        let bestScore = 0;

        for (const entry of phrases) {
            const phraseNorm = normalize(entry.text || '').replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
            const words = phraseNorm.split(/\s+/).filter(w => w.length >= 3 && !STOP_WORDS.includes(w));
            if (!words.length) continue;
            const exact = queryNorm.includes(phraseNorm);
            const covered = words.every(w => {
                const sw = stemWord(w);
                if (qSet.has(sw) || qSet.has(w)) return true;
                for (const syn of (SYNONYMS[sw] || SYNONYMS[w] || [])) {
                    const ss = stemWord(normalize(syn));
                    if (qSet.has(ss)) return true;
                }
                return false;
            });
            const overlap = words.filter(w => {
                const sw = stemWord(w);
                if (qSet.has(sw) || qSet.has(w)) return true;
                for (const syn of (SYNONYMS[sw] || SYNONYMS[w] || [])) {
                    const ss = stemWord(normalize(syn));
                    if (qSet.has(ss)) return true;
                }
                return false;
            }).length;

            if (!exact && !covered && overlap < Math.min(2, words.length)) continue;

            let score = exact ? 12 : (covered ? 8 : overlap * 2);
            const pid = entry.produtoId || entry.id;
            if (matchedIds.has(pid)) score += 3;
            if (entry.mensagem_ia) score += 1;

            if (score > bestScore) {
                bestScore = score;
                best = {
                    titulo: entry.titulo || '',
                    mensagem_ia: entry.mensagem_ia || '',
                    dica_cabral: entry.dica_cabral || '',
                    problemaId: entry.problemaId || null
                };
            }
        }

        if (best && best.problemaId) {
            const principal = [];
            const complementar = [];
            for (const entry of phrases) {
                if (entry.problemaId !== best.problemaId) continue;
                const pid = entry.produtoId || entry.id;
                if (!pid) continue;
                const item = { id: pid, ordem: parseInt(entry.ordem, 10) || 0 };
                if (String(entry.tipo || 'principal') === 'complementar') complementar.push(item);
                else principal.push(item);
            }
            const uniq = (arr) => {
                const seen = new Set();
                return arr
                    .sort((a,b) => a.ordem - b.ordem)
                    .filter(x => { if (seen.has(x.id)) return false; seen.add(x.id); return true; })
                    .map(x => x.id);
            };
            best.principalIds = uniq(principal);
            best.complementarIds = uniq(complementar);
        }

        return best;
    }

    const AiSearch = {
        normalize,
        stemWord,
        expandToken,
        tokenizeField,
        extractKeywords,
        buildSearchIndex,
        searchIndex,
        matchProblem,
        termFrequency,
        SYNONYMS,
        STOP_WORDS
    };
    global.AiSearch = AiSearch;
    if (typeof module !== 'undefined' && module.exports) module.exports = AiSearch;
})(typeof window !== 'undefined' ? window : globalThis);
