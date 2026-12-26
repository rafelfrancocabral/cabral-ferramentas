// ===========================
// Particles Background
// ===========================
function createParticles() {
    const container = document.getElementById('particles');
    if (!container) return;
    const count = window.innerWidth < 768 ? 15 : 25;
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
// Sidebar Toggle
// ===========================
const sidebarToggle = document.getElementById('sidebarToggle');
const sidebar = document.getElementById('sidebar');
const sidebarOverlay = document.getElementById('sidebarOverlay');

function openSidebar() {
    sidebar.classList.add('active');
    sidebarOverlay.classList.add('active');
}

function closeSidebar() {
    sidebar.classList.remove('active');
    sidebarOverlay.classList.remove('active');
}

sidebarToggle.addEventListener('click', () => {
    if (sidebar.classList.contains('active')) {
        closeSidebar();
    } else {
        openSidebar();
    }
});

sidebarOverlay.addEventListener('click', closeSidebar);

// Close sidebar on click outside (mobile)
document.addEventListener('click', (e) => {
    if (window.innerWidth <= 768 && sidebar.classList.contains('active')) {
        if (!sidebar.contains(e.target) && e.target !== sidebarToggle && !sidebarToggle.contains(e.target)) {
            closeSidebar();
        }
    }
});

// ===========================
// Logout
// ===========================
function doLogout() {
    localStorage.removeItem('cabral_auth');
    localStorage.removeItem('cabral_last_activity');
    window.location.href = 'login.html';
}

document.getElementById('btnLogout').addEventListener('click', (e) => {
    e.preventDefault();
    doLogout();
});

// ===========================
// Auto-logout after 10 min inactivity
// ===========================
const LOGOUT_TIMEOUT = 15 * 60 * 1000; // 15 minutes
let lastActivity = Date.now();

function resetActivity() {
    lastActivity = Date.now();
    localStorage.setItem('cabral_last_activity', lastActivity.toString());
}

function checkInactivity() {
    if (Date.now() - lastActivity > LOGOUT_TIMEOUT) {
        doLogout();
    }
}

// Track user activity
['mousedown', 'mousemove', 'keydown', 'scroll', 'touchstart'].forEach(evt => {
    document.addEventListener(evt, resetActivity, { passive: true });
});

// Check every 30 seconds
setInterval(checkInactivity, 30000);

// Check on page load
resetActivity();

// ===========================
// ===========================
// Page Navigation
// ===========================
const sidebarLinks = document.querySelectorAll('.sidebar-link[data-page]');
const pageContents = document.querySelectorAll('.page-content');
const dashboardContent = document.getElementById('dashboardContent');
const topTitle = document.querySelector('.page-title');
const topSubtitle = document.querySelector('.page-subtitle');

const pageNames = {
    dashboard: { title: 'Dashboard', subtitle: 'Visão geral do negócio' },
    orcamentos: { title: 'Orçamentos', subtitle: 'Gerenciar orçamentos recebidos' },
    produtos: { title: 'Produtos', subtitle: 'Catálogo de produtos' },
    problemas: { title: 'Problemas', subtitle: 'Problemas que os produtos resolvem (busca IA)' },
    profissionais: { title: 'Profissionais', subtitle: 'Rede de profissionais da área' },
    categorias: { title: 'Categorias', subtitle: 'Gerenciar categorias' },
    subcategorias: { title: 'Sub-Categorias', subtitle: 'Gerenciar sub-categorias por categoria' },
    entregas: { title: 'Entregas', subtitle: 'Configurar taxas de entrega' },
    clientes: { title: 'Clientes', subtitle: 'Clientes que enviaram orçamentos' },
    cupons: { title: 'Cupons', subtitle: 'Cupons e promoções' },
    buscasia: { title: 'Buscas IA', subtitle: 'Log de pesquisas feitas no agente' },
    popups: { title: 'Popups', subtitle: 'Popups de promoção e avisos' },
    config: { title: 'Configurações', subtitle: 'Personalizar o sistema' }
};

sidebarLinks.forEach(link => {
    link.addEventListener('click', async (e) => {
        e.preventDefault();
        const page = link.dataset.page;

        // Update active link
        sidebarLinks.forEach(l => l.classList.remove('active'));
        link.classList.add('active');

        // Update topbar
        if (pageNames[page]) {
            topTitle.textContent = pageNames[page].title;
            topSubtitle.textContent = pageNames[page].subtitle;
        }

        // Show/hide pages
        if (page === 'dashboard') {
            dashboardContent.style.display = 'block';
            pageContents.forEach(p => p.classList.add('hidden'));
        } else {
            dashboardContent.style.display = 'none';
            pageContents.forEach(p => p.classList.add('hidden'));
            const targetPage = document.getElementById(page + 'Page');
            if (targetPage) {
                targetPage.classList.remove('hidden');
            }

            // Lazy load products only when needed
            if (page === 'produtos' && !_productsLoaded) {
                const tbody = document.getElementById('productsTableBody');
                if (tbody) tbody.innerHTML = '<tr><td colspan="10" style="text-align:center;padding:40px;color:var(--text-muted);"><i class="fas fa-spinner fa-spin" style="font-size:1.5rem;display:block;margin-bottom:8px;"></i>Carregando produtos...</td></tr>';
                const table = document.getElementById('productsTable');
                if (table) table.style.display = '';
                const empty = document.getElementById('productsEmpty');
                if (empty) empty.style.display = 'none';
                await loadProducts();
                renderProducts();
            }

            // Refresh quotes when navigating to orçamentos page
            if (page === 'orcamentos') {
                await loadQuotes();
                renderQuotes();
    updateQuoteBadges();
    _lastQuoteCount = getQuotes().length;
            }

            // Load problemas lazily
            if (page === 'problemas') {
                await loadProblemas();
                renderProblemas();
            }

            // Load professionals lazily
            if (page === 'profissionais') {
                await loadProfissionais();
                updateProfSegmentFilter();
                renderProfissionais();
            }

            // Load AI search log lazily
            if (page === 'buscasia' && !_aiSearchLogLoaded) {
                await loadAiSearchLog();
            }
        }

        // Close mobile sidebar
        if (window.innerWidth <= 768) {
            closeSidebar();
        }
    });
});

// Bell notification → go to orçamentos
document.getElementById('notifBtn')?.addEventListener('click', () => {
    const orcLink = document.querySelector('.sidebar-link[data-page="orcamentos"]');
    if (orcLink) orcLink.click();
});

// ===========================
// Period Filter
// ===========================
const filterBtns = document.querySelectorAll('.filter-btn');

filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        filterBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');

        const period = btn.dataset.period;
        updateCharts(period);
    });
});

// ===========================
// Charts - Chart.js
// ===========================
const chartDefaults = {
    color: '#555570',
    borderColor: '#1a1a2e',
    font: { family: "'Inter', sans-serif" }
};

Chart.defaults.color = chartDefaults.color;
Chart.defaults.borderColor = chartDefaults.borderColor;

// Sales Chart
const salesCtx = document.getElementById('salesChart');
let salesChart;

function createSalesChart() {
    if (salesChart) salesChart.destroy();

    salesChart = new Chart(salesCtx, {
        type: 'line',
        data: {
            labels: [],
            datasets: [
                {
                    label: 'Vendas (R$)',
                    data: [],
                    borderColor: '#0099cc',
                    backgroundColor: 'rgba(0, 153, 204, 0.1)',
                    fill: true,
                    tension: 0.4,
                    borderWidth: 2,
                    pointRadius: 4,
                    pointBackgroundColor: '#0099cc',
                    pointBorderColor: '#ffffff',
                    pointBorderWidth: 2,
                    pointHoverRadius: 6
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false },
                tooltip: {
                    backgroundColor: '#ffffff',
                    titleColor: '#1a1a2e',
                    bodyColor: '#555570',
                    borderColor: '#e8e8ef',
                    borderWidth: 1,
                    padding: 12,
                    cornerRadius: 10,
                    titleFont: { family: "'Rajdhani', sans-serif", weight: 600 },
                    callbacks: {
                        label: (ctx) => ` Vendas: ${formatPrice(ctx.parsed.y)}`
                    }
                }
            },
            scales: {
                x: {
                    grid: { color: 'rgba(26, 26, 46, 0.5)' },
                    ticks: { font: { size: 11 } }
                },
                y: {
                    beginAtZero: true,
                    grid: { color: 'rgba(26, 26, 46, 0.5)' },
                    ticks: {
                        font: { size: 11 },
                        callback: (v) => {
                            if (v >= 1000) return 'R$ ' + (v / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + 'k';
                            return 'R$ ' + Math.round(v);
                        }
                    }
                }
            },
            interaction: {
                intersect: false,
                mode: 'index'
            }
        }
    });
}

// Category Chart
const categoryCtx = document.getElementById('categoryChart');
let categoryChart;

const CHART_COLORS = ['#0099cc', '#7b3fbf', '#2ed573', '#ffa502', '#ff4757', '#a4b0be', '#f368e0', '#57606f', '#3ae374', '#18dcff'];

function createCategoryChart() {
    if (categoryChart) categoryChart.destroy();

    categoryChart = new Chart(categoryCtx, {
        type: 'doughnut',
        data: {
            labels: [],
            datasets: [{
                data: [],
                backgroundColor: CHART_COLORS,
                borderColor: '#ffffff',
                borderWidth: 3,
                hoverBorderColor: '#ffffff',
                hoverOffset: 8
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            cutout: '65%',
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: {
                        padding: 16,
                        usePointStyle: true,
                        pointStyleWidth: 10,
                        font: { size: 11, family: "'Inter', sans-serif" }
                    }
                },
                tooltip: {
                    backgroundColor: '#ffffff',
                    titleColor: '#1a1a2e',
                    bodyColor: '#555570',
                    borderColor: '#e8e8ef',
                    borderWidth: 1,
                    padding: 12,
                    cornerRadius: 10,
                    callbacks: {
                        label: (ctx) => {
                            const total = ctx.dataset.data.reduce((s, v) => s + v, 0);
                            const pct = total > 0 ? Math.round((ctx.parsed / total) * 100) : 0;
                            return ` ${ctx.label}: ${ctx.parsed} vendido${ctx.parsed !== 1 ? 's' : ''} (${pct}%)`;
                        }
                    }
                }
            }
        }
    });
}

// Initialize charts
createSalesChart();
createCategoryChart();

let _productCatMap = null;
async function getProductCategoryMap() {
    if (_productCatMap) return _productCatMap;
    try {
        const { data } = await db.from(SUPABASE_PRODUCTS_TABLE).select('codigo, categoria');
        _productCatMap = new Map((data || []).map(p => [String(p.codigo), p.categoria || '']));
    } catch (e) {
        _productCatMap = new Map();
    }
    return _productCatMap;
}

// Update charts + KPIs based on period (real data from Supabase)
async function updateCharts(period) {
    const now = new Date();
    let cutoff;
    if (period === 'today') { cutoff = new Date(now); cutoff.setHours(0, 0, 0, 0); }
    else if (period === '7d') cutoff = new Date(now - 7 * 86400000);
    else if (period === '90d') cutoff = new Date(now - 90 * 86400000);
    else if (period === '12m') cutoff = new Date(now - 365 * 86400000);
    else cutoff = new Date(now - 30 * 86400000);

    const allQuotes = getQuotes();
    // Orcamentos RECEBIDOS no periodo (para total/conversao)
    const received = allQuotes.filter(q => new Date(q.created_at) >= cutoff);
    // Vendas CONCLUIDAS no periodo (data da venda = data em que ficou 'entregue')
    const delivered = allQuotes.filter(q => q.status === 'entregue' && saleDate(q) >= cutoff);
    const totalQuotes = received.length;
    const deliveredCount = delivered.length;
    const totalRevenue = delivered.reduce((s, q) => s + (Number(q.total) || 0), 0);
    const deliveryPct = totalQuotes > 0 ? Math.min(100, Math.round((deliveredCount / totalQuotes) * 100)) : 0;
    const converted = received.filter(q => q.status === 'aprovado' || q.status === 'entregue');
    const conversionPct = totalQuotes > 0 ? Math.round((converted.length / totalQuotes) * 100) : 0;

    // KPI cards
    const kpiCards = document.querySelectorAll('.kpi-card');
    if (kpiCards.length >= 4) {
        kpiCards[0].querySelector('.kpi-value').textContent = totalQuotes.toLocaleString('pt-BR');
        const t0 = kpiCards[0].querySelector('.kpi-trend');
        t0.className = 'kpi-trend ' + (conversionPct >= 50 ? 'up' : 'down');
        t0.innerHTML = '<i class="fas fa-arrow-' + (conversionPct >= 50 ? 'up' : 'down') + '"></i> ' + conversionPct + '%';
        const b0 = kpiCards[0].querySelector('.kpi-bar-fill');
        if (b0) b0.style.width = conversionPct + '%';
        const l0 = kpiCards[0].querySelector('.kpi-footer span');
        if (l0) l0.textContent = conversionPct + '% convertidos';

        kpiCards[2].querySelector('.kpi-value').textContent = deliveredCount.toLocaleString('pt-BR');
        const t2 = kpiCards[2].querySelector('.kpi-trend');
        t2.className = 'kpi-trend ' + (deliveryPct >= 80 ? 'up' : 'down');
        t2.innerHTML = '<i class="fas fa-arrow-' + (deliveryPct >= 80 ? 'up' : 'down') + '"></i> ' + deliveryPct + '%';
        const b2 = kpiCards[2].querySelector('.kpi-bar-fill');
        if (b2) b2.style.width = deliveryPct + '%';
        const l2 = kpiCards[2].querySelector('.kpi-footer span');
        if (l2) l2.textContent = deliveryPct + '% no prazo';

        kpiCards[3].querySelector('.kpi-value').textContent = formatPrice(totalRevenue);
        const tRev = kpiCards[3].querySelector('.kpi-trend');
        tRev.className = 'kpi-trend up';
        tRev.innerHTML = '<i class="fas fa-arrow-up"></i> 100%';

        // Acessos (visitors)
        const visitors = getVisitors().filter(v => new Date(v.created_at) >= cutoff);
        const uniqueVisitors = new Set(visitors.map(v => v.session_id)).size;
        kpiCards[1].querySelector('.kpi-value').textContent = uniqueVisitors.toLocaleString('pt-BR');
        const newVisitors = new Set(visitors.filter(v => {
            const first = getVisitors().find(f => f.session_id === v.session_id);
            return first && first.id === v.id;
        }).map(v => v.session_id)).size;
        const newPct = uniqueVisitors > 0 ? Math.round((newVisitors / uniqueVisitors) * 100) : 0;
        const t1 = kpiCards[1].querySelector('.kpi-trend');
        t1.className = 'kpi-trend ' + (newPct >= 50 ? 'up' : 'down');
        t1.innerHTML = '<i class="fas fa-arrow-' + (newPct >= 50 ? 'up' : 'down') + '"></i> ' + newPct + '%';
        const b1 = kpiCards[1].querySelector('.kpi-bar-fill');
        if (b1) b1.style.width = Math.min(newPct, 100) + '%';
        const l1 = kpiCards[1].querySelector('.kpi-footer span');
        if (l1) l1.textContent = newPct + '% novos visitantes';
    }

    // Build chart data grouped by period
    const labels = [];
    const salesData = [];

    if (period === 'today') {
        for (let h = 0; h < 24; h++) {
            const hs = new Date(now);
            hs.setHours(h, 0, 0, 0);
            labels.push(String(h).padStart(2, '0') + 'h');
            const hq = allQuotes.filter(q => {
                const qd = saleDate(q);
                return qd.getFullYear() === hs.getFullYear() && qd.getMonth() === hs.getMonth() && qd.getDate() === hs.getDate() && qd.getHours() === h;
            });
            const hqd = hq.filter(q => q.status === 'entregue');
            salesData.push(hqd.reduce((s, q) => s + (Number(q.total) || 0), 0));
        }
    } else if (period === '7d') {
        const dayNames = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
        for (let i = 6; i >= 0; i--) {
            const d = new Date(now - i * 86400000);
            labels.push(dayNames[d.getDay()]);
            const dayStr = d.toISOString().slice(0, 10);
            const dayQ = allQuotes.filter(q => saleDate(q).toISOString().slice(0, 10) === dayStr);
            const dayQd = dayQ.filter(q => q.status === 'entregue');
            salesData.push(dayQd.reduce((s, q) => s + (Number(q.total) || 0), 0));
        }
    } else if (period === '90d') {
        for (let i = 2; i >= 0; i--) {
            const d = new Date(now - i * 30 * 86400000);
            labels.push((d.getMonth() + 1) + '/' + d.getFullYear());
            const mq = allQuotes.filter(q => {
                const qd = saleDate(q);
                return qd.getMonth() === d.getMonth() && qd.getFullYear() === d.getFullYear();
            });
            const mqd = mq.filter(q => q.status === 'entregue');
            salesData.push(mqd.reduce((s, q) => s + (Number(q.total) || 0), 0));
        }
    } else if (period === '12m') {
        const mn = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
        for (let i = 11; i >= 0; i--) {
            const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
            labels.push(mn[d.getMonth()]);
            const mq = allQuotes.filter(q => {
                const qd = saleDate(q);
                return qd.getMonth() === d.getMonth() && qd.getFullYear() === d.getFullYear();
            });
            const mqd = mq.filter(q => q.status === 'entregue');
            salesData.push(mqd.reduce((s, q) => s + (Number(q.total) || 0), 0));
        }
    } else {
        for (let i = 3; i >= 0; i--) {
            const ws = new Date(now - (i + 1) * 7 * 86400000);
            const we = new Date(now - i * 7 * 86400000);
            labels.push('Sem ' + (4 - i));
            const wq = allQuotes.filter(q => {
                const qd = saleDate(q);
                return qd >= ws && qd < we;
            });
            const wqd = wq.filter(q => q.status === 'entregue');
            salesData.push(wqd.reduce((s, q) => s + (Number(q.total) || 0), 0));
        }
    }

    salesChart.data.labels = labels;
    salesChart.data.datasets[0].data = salesData;
    salesChart.update('active');

    // Category chart: top 10 categorias com mais vendas (orçamentos entregues)
    const catMap = await getProductCategoryMap();
    const catCounts = {};
    delivered.forEach(q => {
        if (!Array.isArray(q.itens)) return;
        q.itens.forEach(item => {
            const cat = item.categoria || catMap.get(String(item.codigo)) || 'Geral';
            const qty = Number(item.quantidade) || 1;
            catCounts[cat] = (catCounts[cat] || 0) + qty;
        });
    });
    const sorted = Object.entries(catCounts).sort((a, b) => b[1] - a[1]).slice(0, 10);
    if (sorted.length > 0) {
        categoryChart.data.labels = sorted.map(c => c[0]);
        categoryChart.data.datasets[0].data = sorted.map(c => c[1]);
        categoryChart.data.datasets[0].backgroundColor = sorted.map((_, i) => CHART_COLORS[i % CHART_COLORS.length]);
    } else {
        categoryChart.data.labels = ['Sem dados'];
        categoryChart.data.datasets[0].data = [1];
        categoryChart.data.datasets[0].backgroundColor = ['#a4b0be'];
    }
    categoryChart.update('active');

    document.querySelectorAll('.kpi-value').forEach(v => {
        v.style.opacity = '0.3';
        v.style.transform = 'translateY(4px)';
        setTimeout(() => { v.style.opacity = '1'; v.style.transform = 'translateY(0)'; }, 400);
    });
}

// ===========================
// Scroll Reveal Animation
// ===========================
function initScrollReveal() {
    const elements = document.querySelectorAll('.kpi-card, .chart-card, .category-card-admin, .settings-card');
    elements.forEach(el => el.classList.add('reveal'));

    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('visible');
            }
        });
    }, { threshold: 0.1 });

    elements.forEach(el => observer.observe(el));
}
initScrollReveal();

// ===========================
// KPI Counter Animation
// ===========================
function animateKPIs() {
    const kpiValues = document.querySelectorAll('.kpi-value');
    kpiValues.forEach(el => {
        const text = el.textContent.trim();
        if (text.includes('R$')) return;
        const match = text.match(/[\d.]+/);
        if (!match) return;

        const targetStr = match[0].replace('.', '');
        const target = parseInt(targetStr);
        if (isNaN(target)) return;

        const prefix = text.startsWith('R$') ? 'R$ ' : '';
        const suffix = text.includes('mil') ? ' mil' : '';
        const duration = 1500;
        const step = target / (duration / 16);
        let current = 0;

        const timer = setInterval(() => {
            current += step;
            if (current >= target) {
                current = target;
                clearInterval(timer);
            }
            const formatted = Math.floor(current).toLocaleString('pt-BR');
            el.textContent = prefix + formatted + suffix;
        }, 16);
    });
}

// Run KPI animation when visible
const kpiObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            animateKPIs();
            kpiObserver.disconnect();
        }
    });
}, { threshold: 0.3 });

const kpiRow = document.querySelector('.kpi-row');
if (kpiRow) kpiObserver.observe(kpiRow);

// ===========================
// Bar Fill Animation
// ===========================
function animateBars() {
    const bars = document.querySelectorAll('.kpi-bar-fill, .rank-bar-fill, .cat-bar-fill');
    bars.forEach(bar => {
        const width = bar.style.width;
        bar.style.width = '0';
        setTimeout(() => {
            bar.style.width = width;
        }, 300);
    });
}

// Run bar animation when visible
const barObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            animateBars();
            barObserver.disconnect();
        }
    });
}, { threshold: 0.2 });

const _dashboardContent = document.getElementById('dashboardContent');
if (_dashboardContent) barObserver.observe(_dashboardContent);

// ===========================
// Quotes Data (simulated from WhatsApp)
// ===========================
// ===========================
// Orçamentos - Load from Supabase
// ===========================
let _quotesCache = [];

async function loadQuotes() {
    const PAGE_SIZE = 1000;
    let all = [];
    let from = 0;
    while (true) {
        const { data, error } = await adminDb(SUPABASE_QUOTES_TABLE)
            .select('id, nome_cliente, telefone, codigo_cliente, itens, total, status, status_entrega, created_at, updated_at, concluido_em')
            .order('created_at', { ascending: false })
            .range(from, from + PAGE_SIZE - 1);
        if (error) { console.error('Erro ao carregar orçamentos:', error); break; }
        if (!data || data.length === 0) break;
        all = all.concat(data);
        if (data.length < PAGE_SIZE) break;
        from += PAGE_SIZE;
    }
    _quotesCache = all;
    return _quotesCache;
}

function getQuotes() {
    return _quotesCache;
}

// Data de referencia da VENDA = quando o status virou 'entregue' (concluido_em).
// Quando nao ha carimbo (status antigo), usa a data de criacao.
function saleDate(q) { if (q && q.concluido_em) { const d = new Date(q.concluido_em); if (!isNaN(d.getTime())) return d; } return new Date(q.created_at); }

function renderQuotes(filter = 'all') {
    const list = document.getElementById('quotesList');
    const empty = document.getElementById('quotesEmpty');
    if (!list) return;

    const quotes = getQuotes();
    const filtered = filter === 'all' ? quotes : quotes.filter(q => q.status === filter);

    if (filtered.length === 0) {
        list.innerHTML = '';
        if (empty) { empty.style.display = ''; list.appendChild(empty); }
        return;
    }
    if (empty) empty.style.display = 'none';

    const statusMap = { recebido: 0, analise: 1, aprovado: 2, entregue: 3 };
    const stepLabels = ['Recebido', 'Análise', 'Aprovado', 'Entregue'];

    list.innerHTML = filtered.map(q => {
        const stepIdx = statusMap[q.status] ?? 0;
        const isCancelled = q.status === 'cancelado';
        const phoneDigits = (q.telefone || '').replace(/\D/g, '');
        const itemCount = Array.isArray(q.itens) ? q.itens.length : 0;
        const date = new Date(q.created_at);
        const dateStr = date.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });

        const stepNames = ['recebido', 'analise', 'aprovado', 'entregue'];
        const timelineSteps = [0, 1, 2, 3].map(i => {
            let cls = 'tl-step step-' + stepNames[i];
            if (isCancelled) cls += ' cancelled';
            else if (i < stepIdx) cls += ' active';
            else if (i === stepIdx) cls += ' current';

            const icons = ['fa-inbox', 'fa-magnifying-glass-chart', 'fa-circle-check', 'fa-truck-fast'];
            return `<div class="${cls}" data-step="${i}"><div class="tl-icon"><i class="fas ${icons[i]}"></i></div><div class="tl-label">${stepLabels[i]}</div></div>`;
        });

        const stepColors = ['#3b82f6', '#8b5cf6', '#f59e0b', '#2ed573'];
        const connectors = [0, 1, 2].map(i => {
            let cls = 'tl-conn';
            let style = '';
            if (!isCancelled && i < stepIdx) {
                cls += ' done';
                style = `background:${stepColors[Math.min(i + 1, 3)]};`;
            } else if (!isCancelled && i === stepIdx) {
                cls += ' partial';
                style = `background:linear-gradient(90deg, ${stepColors[stepIdx]}, var(--border));`;
            }
            return `<div class="${cls}" style="${style}"></div>`;
        });

        return `
        <div class="quote-card" data-status="${q.status}" data-id="${q.id}">
            <div class="quote-row">
                <div class="quote-id">#${q.id}</div>
                <div class="quote-client">
                    <div class="client-avatar-sm"><i class="fas fa-user"></i></div>
                    <div>
                        <span class="client-name">${escapeHtml4(q.nome_cliente)}</span>
                        <span class="client-contact"><i class="fab fa-whatsapp"></i> ${escapeHtml4(q.telefone)}</span>
                    </div>
                </div>
                <div class="quote-date"><i class="fas fa-calendar"></i> ${dateStr}</div>
                <span class="quote-value">${formatPrice(q.total)}</span>
                <span class="quote-items-count">${itemCount} ${itemCount === 1 ? 'item' : 'itens'}</span>
                <div class="quote-timeline-inline${isCancelled ? ' cancelled' : ''}" data-current="${isCancelled ? -1 : stepIdx}">
                    ${timelineSteps.join('')}
                    ${connectors.join('')}
                </div>
                <div class="quote-actions">
                    <button class="action-btn view-quote" data-quote-id="${q.id}" title="Ver orçamento"><i class="fas fa-file-lines"></i></button>
                    <button class="action-btn edit-quote" data-quote-id="${q.id}" title="Editar orçamento"><i class="fas fa-pen"></i></button>
                    <a href="https://wa.me/55${phoneDigits}" target="_blank" class="action-btn whatsapp-btn" title="WhatsApp"><i class="fab fa-whatsapp"></i></a>
                    <button class="action-btn cancel-quote ${isCancelled ? 'cancelled' : ''}" data-quote-id="${q.id}" data-status="${q.status}" title="${isCancelled ? 'Orçamento cancelado' : 'Cancelar orçamento'}"><i class="fas ${isCancelled ? 'fa-ban' : 'fa-ban'}"></i></button>
                </div>
            </div>
        </div>`;
    }).join('');

    // Re-bind status filter
    const statusFilter = document.getElementById('statusFilter');
    if (statusFilter) statusFilter.value = filter;
}

// ===========================
// Timeline Click Handler (inline)
// ===========================
document.addEventListener('click', (e) => {
    const step = e.target.closest('.quote-timeline-inline .tl-step');
    if (!step) return;

    const timeline = step.closest('.quote-timeline-inline');
    if (!timeline) return;
    if (timeline.classList.contains('cancelled')) return;

    const clickedStep = parseInt(step.dataset.step);
    const quoteCard = step.closest('.quote-card');
    const quoteId = quoteCard.dataset.id;

    const statusMap = ['recebido', 'analise', 'aprovado', 'entregue'];
    const statusLabels = ['Recebido', 'Em Análise', 'Aprovado', 'Entregue'];
    const newStatus = statusMap[clickedStep] || 'recebido';
    const currentStatus = quoteCard.dataset.status;

    if (newStatus === currentStatus) return;

    if (!confirm(`Tem certeza que quer alterar o status do Orçamento?\n\nOrçamento #${quoteId}: ${statusLabels[statusMap.indexOf(currentStatus)] || currentStatus} → ${statusLabels[clickedStep]}`)) return;

    const steps = timeline.querySelectorAll('.tl-step');
    const conns = timeline.querySelectorAll('.tl-conn');

    steps.forEach((s, i) => {
        s.classList.remove('active', 'current');
        if (i < clickedStep) s.classList.add('active');
        else if (i === clickedStep) s.classList.add('current');
    });

    // Update connector colors based on current step
    const stepColors = ['#3b82f6', '#8b5cf6', '#f59e0b', '#2ed573'];
    conns.forEach((c, i) => {
        c.classList.remove('done', 'partial');
        if (i < clickedStep) {
            c.classList.add('done');
            c.style.background = stepColors[Math.min(i + 1, 3)];
        } else if (i === clickedStep) {
            c.classList.add('partial');
            c.style.background = `linear-gradient(90deg, ${stepColors[clickedStep]}, var(--border))`;
        } else {
            c.style.background = '';
        }
    });

    quoteCard.dataset.status = newStatus;

    const nowIso = new Date().toISOString();

    // Save to Supabase
    adminDb(SUPABASE_QUOTES_TABLE)
        .update({ status: newStatus, updated_at: nowIso, concluido_em: newStatus === 'entregue' ? nowIso : null })
        .eq('id', quoteId)
        .then(({ error }) => {
            if (error) console.error('Erro ao atualizar orçamento:', error);
        });

    // Refresh local cache
    const q = getQuotes().find(o => o.id == quoteId);
    if (q) { q.status = newStatus; q.concluido_em = newStatus === 'entregue' ? nowIso : null; }

    renderMetrics();
    updateCharts(document.querySelector('.filter-btn.active')?.dataset.period || '30d');
    updateQuoteBadges();

    showToast(`Orçamento #${quoteId} atualizado para: ${['Recebido', 'Em Análise', 'Aprovado', 'Entregue'][clickedStep]}`);
});

// ===========================
// Cancel Quote Handler
// ===========================
document.addEventListener('click', (e) => {
    const btn = e.target.closest('.cancel-quote');
    if (!btn) return;

    const quoteId = btn.dataset.quoteId;
    const currentStatus = btn.dataset.status;

    if (currentStatus === 'cancelado') {
        if (!confirm(`Reativar orçamento #${quoteId}?`)) return;

        adminDb(SUPABASE_QUOTES_TABLE)
            .update({ status: 'recebido', updated_at: new Date().toISOString(), concluido_em: null })
            .eq('id', quoteId)
            .then(({ error }) => {
                if (error) console.error('Erro ao reativar orçamento:', error);
            });

        const q = getQuotes().find(o => o.id == quoteId);
        if (q) { q.status = 'recebido'; q.concluido_em = null; }

        const statusFilter = document.getElementById('statusFilter');
        renderQuotes(statusFilter?.value || 'all');
        renderMetrics();
        updateCharts(document.querySelector('.filter-btn.active')?.dataset.period || '30d');
        updateQuoteBadges();

        showToast(`Orçamento #${quoteId} reativado`);
        return;
    }

    if (!confirm(`Cancelar orçamento #${quoteId}?`)) return;

    adminDb(SUPABASE_QUOTES_TABLE)
        .update({ status: 'cancelado', updated_at: new Date().toISOString(), concluido_em: null })
        .eq('id', quoteId)
        .then(({ error }) => {
            if (error) console.error('Erro ao cancelar orçamento:', error);
        });

    const q = getQuotes().find(o => o.id == quoteId);
    if (q) { q.status = 'cancelado'; q.concluido_em = null; }

    const statusFilter = document.getElementById('statusFilter');
    renderQuotes(statusFilter?.value || 'all');
    renderMetrics();
    updateCharts(document.querySelector('.filter-btn.active')?.dataset.period || '30d');
    updateQuoteBadges();

    showToast(`Orçamento #${quoteId} cancelado`);
});

// ===========================
// View Quote Modal
// ===========================
const quoteModal = document.getElementById('quoteModal');
const modalClose = document.getElementById('modalClose');
const modalQuoteId = document.getElementById('modalQuoteId');
const modalProducts = document.getElementById('modalProducts');
const modalTotal = document.getElementById('modalTotal');
const modalWhatsApp = document.getElementById('modalWhatsApp');
const modalClient = document.getElementById('modalClient');

document.addEventListener('click', (e) => {
    const viewBtn = e.target.closest('.view-quote');
    if (!viewBtn) return;

    const quoteId = parseInt(viewBtn.dataset.quoteId);
    const q = getQuotes().find(o => o.id === quoteId);
    if (!q) return;

    const phoneDigits = (q.telefone || '').replace(/\D/g, '');
    const items = Array.isArray(q.itens) ? q.itens : [];

    modalQuoteId.textContent = '#' + q.id;
    modalTotal.textContent = formatPrice(q.total);
    modalWhatsApp.href = `https://wa.me/55${phoneDigits}`;

    modalClient.innerHTML = `
        <div class="client-avatar-sm"><i class="fas fa-user"></i></div>
        <div>
            <span class="client-name">${escapeHtml4(q.nome_cliente)}</span>
            <span class="client-contact"><i class="fab fa-whatsapp"></i> ${escapeHtml4(q.telefone)}</span>
        </div>
    `;

    modalProducts.innerHTML = items.map(p => {
        const code = p.codigo ? `CÓD ${escapeHtml4(p.codigo)}` : '';
        return `
        <div class="product-row">
            <div class="product-details">
                <span class="product-name">${code ? code + ' | ' : ''}${escapeHtml4(p.nome)}</span>
                <span class="product-qty">Qtd: ${p.quantidade}x ${formatPrice(p.preco)}</span>
            </div>
            <span class="product-price">${formatPrice(p.subtotal)}</span>
        </div>`;
    }).join('');

    quoteModal.classList.add('active');
    document.body.style.overflow = 'hidden';
});

// Close modal
modalClose.addEventListener('click', () => closeModal());
quoteModal.addEventListener('click', (e) => {
    if (e.target === quoteModal) closeModal();
});

document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
        if (quoteModal.classList.contains('active')) closeModal();
        const cqModal = document.getElementById('clientQuotesModal');
        if (cqModal && cqModal.classList.contains('active')) closeModal('clientQuotesModal');
        if (quoteEditModal.classList.contains('active')) {
            quoteEditModal.classList.remove('active');
            document.body.style.overflow = '';
        }
    }
});

function closeModal(id) {
    if (id) {
        const modal = document.getElementById(id);
        if (modal) modal.classList.remove('active');
    } else {
        quoteModal.classList.remove('active');
    }
    document.body.style.overflow = '';
}

// ===========================
// Quote Edit Modal
// ===========================
const quoteEditModal = document.getElementById('quoteEditModal');
let editQuoteData = null;
let editQuoteItems = [];

function formatEditPrice(v) {
    return Number(v || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function parseEditPrice(str) {
    return parseFloat(String(str).replace(/\./g, '').replace(',', '.')) || 0;
}

function renderEditQuoteItems() {
    const container = document.getElementById('editQuoteItems');
    container.innerHTML = editQuoteItems.map((item, i) => `
        <div class="edit-quote-item" data-idx="${i}">
            <div class="edit-quote-item-name">${escapeHtml4(item.nome)}</div>
            <input type="number" value="${item.quantidade}" min="1" data-field="qty" data-idx="${i}">
            <input type="text" value="${formatEditPrice(item.preco)}" data-field="price" data-idx="${i}">
            <button class="btn-remove-item" data-idx="${i}" title="Remover"><i class="fas fa-trash"></i></button>
        </div>
    `).join('');

    container.querySelectorAll('input').forEach(input => {
        input.addEventListener('input', (e) => {
            const idx = parseInt(e.target.dataset.idx);
            const field = e.target.dataset.field;
            if (field === 'qty') {
                editQuoteItems[idx].quantidade = Math.max(1, parseInt(e.target.value) || 1);
            } else if (field === 'price') {
                editQuoteItems[idx].preco = parseEditPrice(e.target.value);
            }
            editQuoteItems[idx].subtotal = editQuoteItems[idx].quantidade * editQuoteItems[idx].preco;
            recalcEditTotal();
            renderEditQuoteItems();
        });
    });

    container.querySelectorAll('.btn-remove-item').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const idx = parseInt(btn.dataset.idx);
            editQuoteItems.splice(idx, 1);
            renderEditQuoteItems();
            recalcEditTotal();
        });
    });
}

function recalcEditTotal() {
    const total = editQuoteItems.reduce((sum, item) => sum + (item.quantidade * item.preco), 0);
    document.getElementById('editQuoteTotal').value = formatEditPrice(total);
}

document.addEventListener('click', (e) => {
    const editBtn = e.target.closest('.edit-quote');
    if (!editBtn) return;

    const quoteId = parseInt(editBtn.dataset.quoteId);
    const quote = getQuotes().find(q => q.id === quoteId);
    if (!quote) return;

    editQuoteData = quote;
    editQuoteItems = JSON.parse(JSON.stringify(quote.itens || []));

    document.getElementById('editQuoteId').textContent = `#${quote.id}`;

    const phoneDigits = (quote.telefone || '').replace(/\D/g, '');
    document.getElementById('editQuoteClient').innerHTML = `
        <div class="client-avatar-sm"><i class="fas fa-user"></i></div>
        <div>
            <span class="client-name">${quote.nome_cliente || 'Cliente'}</span>
            <span class="client-contact"><i class="fab fa-whatsapp"></i> ${quote.telefone || ''}</span>
        </div>
    `;

    renderEditQuoteItems();
    recalcEditTotal();

    quoteEditModal.classList.add('active');
    document.body.style.overflow = 'hidden';
});

document.getElementById('quoteEditClose').addEventListener('click', () => {
    quoteEditModal.classList.remove('active');
    document.body.style.overflow = '';
});
document.getElementById('editQuoteCancel').addEventListener('click', () => {
    quoteEditModal.classList.remove('active');
    document.body.style.overflow = '';
});
quoteEditModal.addEventListener('click', (e) => {
    if (e.target === quoteEditModal) {
        quoteEditModal.classList.remove('active');
        document.body.style.overflow = '';
    }
});

document.getElementById('editAddItem').addEventListener('click', () => {
    editQuoteItems.push({ codigo: '', nome: 'Novo produto', quantidade: 1, preco: 0, subtotal: 0 });
    renderEditQuoteItems();
    recalcEditTotal();
});

document.getElementById('editQuoteTotal').addEventListener('input', () => {
    // Manual total override — user can type directly
});

document.getElementById('editQuoteSave').addEventListener('click', async () => {
    if (!editQuoteData) return;

    const totalInput = parseEditPrice(document.getElementById('editQuoteTotal').value);
    const calculatedTotal = editQuoteItems.reduce((sum, item) => sum + (item.quantidade * item.preco), 0);
    const finalTotal = totalInput || calculatedTotal;

    try {
        const { error } = await db
            .from(SUPABASE_QUOTES_TABLE)
            .update({
                itens: editQuoteItems.map(item => ({
                    codigo: item.codigo,
                    nome: item.nome,
                    quantidade: item.quantidade,
                    preco: item.preco,
                    subtotal: item.quantidade * item.preco,
                    categoria: item.categoria || ''
                })),
                total: finalTotal,
                updated_at: new Date().toISOString()
            })
            .eq('id', editQuoteData.id);

        if (error) throw error;

        const idx = _quotesCache.findIndex(q => q.id === editQuoteData.id);
        if (idx !== -1) {
            _quotesCache[idx].itens = editQuoteItems;
            _quotesCache[idx].total = finalTotal;
        }

        renderQuotes(document.getElementById('statusFilter')?.value || 'all');
        updateCharts('30d');

        quoteEditModal.classList.remove('active');
        document.body.style.overflow = '';
        showToast('Orçamento atualizado com sucesso!');
    } catch (e) {
        console.error('Erro ao salvar orçamento:', e);
        showToast('Erro ao salvar: ' + e.message);
    }
});

// ===========================
// Manual Quote Modal
// ===========================
let mqItems = [];

function renderMqItems() {
    const list = document.getElementById('mqItemsList');
    if (!list) return;
    if (mqItems.length === 0) {
        list.innerHTML = '<div style="text-align:center;color:var(--text-muted);padding:16px;font-size:0.85rem;">Nenhum item adicionado</div>';
        return;
    }
    list.innerHTML = mqItems.map((item, i) => `
        <div class="edit-quote-item" style="display:grid;grid-template-columns:1fr 80px 100px 100px 36px;gap:8px;align-items:center;margin-bottom:8px;">
            <input type="text" value="${item.nome || ''}" placeholder="Nome do produto" class="mq-item-nome" data-idx="${i}" style="padding:6px 10px;border:1px solid var(--border);border-radius:6px;font-size:0.85rem;">
            <input type="text" value="${item.quantidade || 1}" class="mq-item-qty" data-idx="${i}" style="padding:6px 10px;border:1px solid var(--border);border-radius:6px;font-size:0.85rem;text-align:center;">
            <input type="text" value="${item.preco ? item.preco.toFixed(2).replace('.', ',') : ''}" placeholder="Preço" class="mq-item-price" data-idx="${i}" style="padding:6px 10px;border:1px solid var(--border);border-radius:6px;font-size:0.85rem;text-align:right;">
            <span style="font-size:0.85rem;text-align:right;color:var(--text-muted);">${item.subtotal ? 'R$ ' + item.subtotal.toFixed(2).replace('.', ',') : ''}</span>
            <button class="btn-remove-item" onclick="mqRemoveItem(${i})" style="background:none;border:none;color:var(--danger,#ef4444);cursor:pointer;font-size:1rem;"><i class="fas fa-trash"></i></button>
        </div>
    `).join('');

    list.querySelectorAll('.mq-item-nome').forEach(el => {
        el.addEventListener('input', (e) => { mqItems[parseInt(e.target.dataset.idx)].nome = e.target.value; });
    });
    list.querySelectorAll('.mq-item-qty').forEach(el => {
        el.addEventListener('input', (e) => { mqItems[parseInt(e.target.dataset.idx)].quantidade = parseInt(e.target.value) || 1; recalcMqTotal(); });
    });
    list.querySelectorAll('.mq-item-price').forEach(el => {
        el.addEventListener('input', (e) => {
            const idx = parseInt(e.target.dataset.idx);
            const v = e.target.value.replace('.', '').replace(',', '.');
            mqItems[idx].preco = parseFloat(v) || 0;
            mqItems[idx].subtotal = mqItems[idx].preco * mqItems[idx].quantidade;
            recalcMqTotal();
            renderMqItems();
        });
    });
    recalcMqTotal();
}

function recalcMqTotal() {
    const total = mqItems.reduce((sum, item) => sum + (item.preco || 0) * (item.quantidade || 1), 0);
    document.getElementById('mqTotal').value = total.toFixed(2).replace('.', ',');
}

window.mqRemoveItem = function(idx) {
    mqItems.splice(idx, 1);
    renderMqItems();
};

document.getElementById('mqAddItem').addEventListener('click', () => {
    mqItems.push({ codigo: '', nome: '', quantidade: 1, preco: 0, subtotal: 0 });
    renderMqItems();
    const list = document.getElementById('mqItemsList');
    const lastInput = list.querySelector('.mq-item-nome:last-child');
    if (lastInput) lastInput.focus();
});

document.getElementById('btnNewQuoteManual').addEventListener('click', () => {
    mqItems = [];
    document.getElementById('mqName').value = '';
    document.getElementById('mqPhone').value = '';
    document.getElementById('mqTotal').value = '0,00';
    renderMqItems();
    document.getElementById('manualQuoteModal').classList.add('active');
    document.body.style.overflow = 'hidden';
});

document.getElementById('mqSave').addEventListener('click', async () => {
    const name = document.getElementById('mqName').value.trim();
    const phone = document.getElementById('mqPhone').value.trim();
    if (!name) { showToast('Informe o nome do cliente'); return; }
    if (!phone) { showToast('Informe o telefone'); return; }

    const itens = mqItems.filter(item => item.nome).map(item => ({
        codigo: item.codigo || '',
        nome: item.nome,
        quantidade: item.quantidade || 1,
        preco: item.preco || 0,
        subtotal: (item.preco || 0) * (item.quantidade || 1)
    }));
    if (itens.length === 0) { showToast('Adicione pelo menos um item'); return; }

    const totalStr = document.getElementById('mqTotal').value.replace('.', '').replace(',', '.');
    const total = parseFloat(totalStr) || itens.reduce((s, i) => s + i.subtotal, 0);

    try {
        const code = generateClientCode(phone);
        const { error } = await adminDb(SUPABASE_QUOTES_TABLE).insert({
            nome_cliente: name,
            telefone: phone,
            codigo_cliente: code,
            itens: itens,
            total: total,
            status: 'recebido',
            status_entrega: 'pendente'
        });
        if (error) throw error;

        await loadQuotes();
        renderQuotes(document.getElementById('statusFilter')?.value || 'all');
        updateQuoteBadges();
        closeModal('manualQuoteModal');
        showToast('Orçamento criado com sucesso!');
    } catch (e) {
        console.error('Erro ao criar orçamento:', e);
        showToast('Erro ao salvar: ' + e.message);
    }
});

// Phone mask for manual quote
document.getElementById('mqPhone')?.addEventListener('input', function() {
    let v = this.value.replace(/\D/g, '').substring(0, 11);
    if (v.length > 6) v = `(${v.substring(0,2)}) ${v.substring(2,7)}-${v.substring(7)}`;
    else if (v.length > 2) v = `(${v.substring(0,2)}) ${v.substring(2)}`;
    else if (v.length > 0) v = `(${v}`;
    this.value = v;
});

// ===========================
// Status Filter
// ===========================
const statusFilter = document.getElementById('statusFilter');
if (statusFilter) {
    statusFilter.addEventListener('change', () => {
        renderQuotes(statusFilter.value);
    });
}

// ===========================
// Toast Notification
// ===========================
function showToast(message, duration = 2500) {
    const existing = document.querySelector('.toast');
    if (existing) existing.remove();

    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.innerHTML = `<i class="fas fa-info-circle"></i> ${message}`;
    toast.style.cssText = `
        position: fixed;
        bottom: 24px;
        left: 50%;
        transform: translateX(-50%);
        background: var(--bg-card);
        border: 1px solid var(--accent);
        color: var(--text-primary);
        padding: 12px 24px;
        border-radius: 12px;
        font-size: 0.88rem;
        display: flex;
        align-items: center;
        gap: 10px;
        z-index: 3000;
        box-shadow: 0 8px 30px rgba(0, 153, 204, 0.2);
        animation: slideUp 0.3s ease-out;
        max-width: 90vw;
        text-align: left;
        line-height: 1.5;
    `;
    document.body.appendChild(toast);

    setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transform = 'translateX(-50%) translateY(10px)';
        toast.style.transition = 'all 0.3s ease-out';
        setTimeout(() => toast.remove(), 300);
    }, duration);
}

function formatPrice(v) {
    return 'R$ ' + Number(v).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

// ===========================
// Product Management
// ===========================
let _productsCache = [];
let _productsLoaded = false;

let _productsTotalCount = 0;

async function loadProductCount() {
    const { count, error } = await db
        .from(SUPABASE_PRODUCTS_TABLE)
        .select('id', { count: 'exact', head: true });
    if (!error) _productsTotalCount = count || 0;
    return _productsTotalCount;
}

function getProductCount() {
    return _productsTotalCount;
}

async function fetchAllProducts() {
    const PAGE_SIZE = 1000;
    let all = [];
    let from = 0;
    while (true) {
        const { data, error } = await db
            .from(SUPABASE_PRODUCTS_TABLE)
            .select('id, codigo, nome, marca, categoria, subcategoria, preco, unidade, estoque, visivel, imagens, palavraschave')
            .order('id', { ascending: true })
            .range(from, from + PAGE_SIZE - 1);
        if (error) { console.error('Erro ao carregar produtos:', error); break; }
        if (!data || data.length === 0) break;
        all = all.concat(data.map(p => ({ ...p, imagens: normalizeImagesField(p.imagens) })));
        if (data.length < PAGE_SIZE) break;
        from += PAGE_SIZE;
    }
    return all;
}

async function fetchProductFull(id) {
    const { data, error } = await db
        .from(SUPABASE_PRODUCTS_TABLE)
        .select('*')
        .eq('id', id)
        .single();
    if (error) { console.error('Erro ao carregar produto completo:', error); return null; }
    if (data && data.imagens) data.imagens = normalizeImagesField(data.imagens);
    return data;
}

async function loadProducts() {
    const [data, count] = await Promise.all([fetchAllProducts(), loadProductCount()]);
    _productsCache = data;
    _productsLoaded = true;
    return _productsCache;
}

function getProducts() {
    return _productsCache;
}

async function saveProducts(products) {
    _productsCache = products;
}

async function upsertProduct(productData) {
    const toSend = { ...productData };
    delete toSend.id;
    const { data, error } = await adminDb(SUPABASE_PRODUCTS_TABLE)
        .upsert(toSend, { onConflict: 'codigo' })
        .select();
    if (error) throw error;
    return data[0];
}

async function insertProduct(productData) {
    const { data, error } = await adminDb(SUPABASE_PRODUCTS_TABLE)
        .insert(productData)
        .select();
    if (error) throw error;
    return data[0];
}

async function deleteProductDB(id) {
    const { error } = await adminDb(SUPABASE_PRODUCTS_TABLE)
        .delete()
        .eq('id', id);
    if (error) throw error;
}

async function updateProductDB(id, updates) {
    const { data, error } = await adminDb(SUPABASE_PRODUCTS_TABLE)
        .update(updates)
        .eq('id', id)
        .select();
    if (error) throw error;
    return data[0];
}

async function bulkUpsertProducts(rows) {
    const { data, error } = await adminDb
        .from(SUPABASE_PRODUCTS_TABLE)
        .upsert(rows, { onConflict: 'codigo' })
        .select();
    if (error) throw error;
    return data || [];
}

function getNextProductId() {
    const products = getProducts();
    if (products.length === 0) return 1;
    return Math.max(...products.map(p => p.id)) + 1;
}

async function filterProducts(query) {
    const products = getProducts();
    const tbody = document.getElementById('productsTableBody');
    const empty = document.getElementById('productsEmpty');
    const table = document.getElementById('productsTable');
    const badge = document.getElementById('productCountBadge');

    const totalCount = getProductCount() || products.length;
    const photosBadge = document.getElementById('productPhotosBadge');
    if (photosBadge) {
        const photoCount = products.filter(p => p.imagens && p.imagens.length > 0).length;
        photosBadge.textContent = `${photoCount} com foto`;
    }
    if (!query) {
        if (badge) badge.textContent = `${totalCount} produto${totalCount !== 1 ? 's' : ''}`;
        if (totalCount === 0) {
            table.style.display = 'none';
            empty.style.display = 'block';
            return;
        }
        table.style.display = '';
        empty.style.display = 'none';
    }

    const filtered = query ? products.filter(p =>
        p.codigo.toLowerCase().includes(query) ||
        p.nome.toLowerCase().includes(query) ||
        p.unidade.toLowerCase().includes(query) ||
        p.marca.toLowerCase().includes(query) ||
        p.categoria.toLowerCase().includes(query) ||
        (p.preco.toFixed(2)).includes(query) ||
        (p.palavraschave || p.palavrasChave || []).some(k => k.toLowerCase().includes(query))
    ) : products;

    if (query && badge) badge.textContent = `${filtered.length} de ${totalCount} produto${totalCount !== 1 ? 's' : ''}`;

    if (_productSortKey) {
        const key = _productSortKey;
        const dir = _productSortDir;
        const hasImage = (p) => {
            const imgs = Array.isArray(p.imagens) ? p.imagens.filter(Boolean) : [];
            return imgs.length > 0 ? 1 : 0;
        };
        filtered.sort((a, b) => {
            if (key === 'imagem') {
                return (hasImage(a) - hasImage(b)) * dir;
            }
            const va = a[key];
            const vb = b[key];
            if (typeof va === 'number' && typeof vb === 'number') {
                return (va - vb) * dir;
            }
            const sa = va == null ? '' : String(va);
            const sb = vb == null ? '' : String(vb);
            return sa.localeCompare(sb, 'pt-BR', { numeric: true, sensitivity: 'base' }) * dir;
        });
    }

    if (query !== _productLastQuery) {
        _productLastQuery = query;
        _productPage = 1;
    }
    _productFilteredTotal = filtered.length;
    const pageCount = Math.max(1, Math.ceil(_productFilteredTotal / _productPageSize));
    if (_productPage > pageCount) _productPage = pageCount;
    const pageItems = filtered.slice((_productPage - 1) * _productPageSize, _productPage * _productPageSize);

    if (filtered.length === 0) {
        table.style.display = '';
        empty.style.display = 'none';
        tbody.innerHTML = `<tr><td colspan="11" style="text-align:center;padding:40px;color:var(--text-muted);">Nenhum produto encontrado</td></tr>`;
        updatePaginationUI();
        return;
    }

    table.style.display = '';
    empty.style.display = 'none';

    tbody.innerHTML = pageItems.map(p => {
        const estoqueClass = p.estoque > 20 ? 'high' : p.estoque > 5 ? 'medium' : 'low';
        const img = (p.imagens && p.imagens.length > 0) ? p.imagens[0].replace('.webp', '_thumb.webp') : '';
        const thumb = img
            ? `<img src="${img}" class="product-thumb product-thumb-click" loading="lazy" onclick="editProduct(${p.id})" title="Clique para editar" onerror="this.onerror=null;this.src=this.src.replace('_thumb.webp','.webp')">`
            : `<div class="product-thumb product-thumb-empty product-thumb-click" onclick="editProduct(${p.id})" title="Clique para adicionar foto"><i class="fas fa-image"></i></div>`;
        const isVisivel = p.visivel !== false;
        const eyeIcon = isVisivel ? 'fa-eye' : 'fa-eye-slash';
        const eyeClass = isVisivel ? 'vis-btn-on' : 'vis-btn-off';
        const eyeTitle = isVisivel ? 'Visível no site — clique para ocultar' : 'Oculto no site — clique para tornar visível';
        const kw = (p.palavraschave || p.palavrasChave || []).filter(k => !/^tag:/i.test(String(k)));
        const segTags = getProductTags(p);
        return `
        <tr data-id="${p.id}" ${!isVisivel ? 'style="opacity:0.45;"' : ''}>
            <td class="col-check"><input type="checkbox" class="row-check" data-id="${p.id}" ${_productSelection.has(p.id) ? 'checked' : ''}></td>
            <td>${thumb}</td>
            <td><span class="stock-badge" style="background:rgba(0,153,204,0.1);color:var(--accent);">${escapeHtml4(p.codigo)}</span></td>
            <td>${escapeHtml4(p.nome)}</td>
            <td>${escapeHtml4(p.unidade)}</td>
            <td>${escapeHtml4(p.marca)}</td>
            <td>${escapeHtml4(p.categoria)}</td>
            <td>${segTags.length ? segTags.map(t => `<span style="display:inline-block;margin:2px 4px 2px 0;padding:3px 9px;border-radius:50px;font-size:.72rem;font-weight:600;background:rgba(245,196,81,.12);color:var(--accent);border:1px solid rgba(245,196,81,.3);">${escapeHtml4(t)}</span>`).join('') : '<span style="color:var(--text-muted)">—</span>'}</td>
            <td>R$ ${p.preco.toFixed(2).replace('.', ',')}</td>
            <td><span class="stock-badge ${estoqueClass}">${p.estoque}</span></td>
            <td>${kw.length > 0 ? kw.join(', ') : '<span style="color:var(--text-muted)">—</span>'}</td>
            <td>
                <div style="display:flex;gap:6px;">
                    <button class="action-btn ${eyeClass}" onclick="toggleProductVisibility(${p.id})" title="${eyeTitle}"><i class="fas ${eyeIcon}"></i></button>
                    <button class="action-btn edit-btn" onclick="editProduct(${p.id})" title="Editar"><i class="fas fa-pen"></i></button>
                    <button class="action-btn delete-btn" onclick="deleteProduct(${p.id})" title="Excluir"><i class="fas fa-trash"></i></button>
                </div>
            </td>
        </tr>`;
    }).join('');

    updatePaginationUI();
    syncCheckAllState();
}

function updatePaginationUI() {
    const pag = document.getElementById('productPagination');
    const info = document.getElementById('productPageInfo');
    const prev = document.getElementById('btnProductsPrev');
    const next = document.getElementById('btnProductsNext');
    if (!pag || !info || !prev || !next) return;
    if (_productFilteredTotal <= _productPageSize) {
        pag.style.display = 'none';
        return;
    }
    pag.style.display = 'flex';
    const pageCount = Math.max(1, Math.ceil(_productFilteredTotal / _productPageSize));
    const start = (_productPage - 1) * _productPageSize + 1;
    const end = Math.min(_productFilteredTotal, _productPage * _productPageSize);
    info.textContent = `${start}–${end} de ${_productFilteredTotal} (página ${_productPage}/${pageCount})`;
    prev.disabled = _productPage <= 1;
    next.disabled = _productPage >= pageCount;
}

function changeProductsPage(delta) {
    const pageCount = Math.max(1, Math.ceil(_productFilteredTotal / _productPageSize));
    const next = Math.min(pageCount, Math.max(1, _productPage + delta));
    if (next !== _productPage) {
        _productPage = next;
        renderProducts();
    }
}

document.getElementById('btnProductsPrev')?.addEventListener('click', () => changeProductsPage(-1));
document.getElementById('btnProductsNext')?.addEventListener('click', () => changeProductsPage(1));

function getCurrentSearchQuery() {
    const el = document.getElementById('productSearch');
    return el ? el.value.toLowerCase().trim() : '';
}

// Tags de segmento (teste) — gravadas em palavraschave como "tag:Nome"
const SEGMENT_TAGS = ['Azulejista', 'Borracheiro', 'Calheiro', 'Carpinteiro', 'Eletricista', 'Encanador', 'Funileiro', 'Gesseiro', 'Jardineiro', 'Marceneiro', 'Mecânico', 'Pedreiro', 'Pintor', 'Serralheiro', 'Vidraceiro'];
const SEGMENT_TAG_CATS = {
    Marceneiro: ['Ferramentas Manuais', 'Brocas', 'Discos & Serras', 'Ferragens', 'Lixas', 'Verniz', 'Serras & Discos'],
    Pintor: ['Pintura'],
    Eletricista: ['Elétrica', 'Conectores e Plugs', 'Conectores & Plugs', 'Ferramentas Elétricas', 'Fitas Adesivas'],
    Encanador: ['Hidráulica', 'Torneiras', 'Mangueiras', 'Bombas Submersas', 'Bombas'],
    Pedreiro: ['Argamassas e Rejuntes', 'Argamassas & Rejuntes', 'Massas e Rejuntes', 'Impermeabilizantes', 'Escadas', 'EPI'],
    Serralheiro: ['Solda', 'Ferragens', 'Discos & Serras', 'Lixas', 'Parafusos', 'Brocas'],
    Mecânico: ['Ferramentas Manuais', 'Ferramentas Elétricas', 'Parafusos', 'Lubrificantes'],
    Carpinteiro: ['Ferramentas Manuais', 'Brocas', 'Discos & Serras', 'Ferragens', 'Lixas', 'Verniz', 'Serras & Discos'],
    Borracheiro: [],
    Funileiro: [],
    Calheiro: [],
    Vidraceiro: [],
    Gesseiro: [],
    Azulejista: []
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
    Azulejista: [['azulejo'], ['azulejista'], ['rejunte'], ['argamassa'], ['pastilha'], ['porcelanato'], ['ceramica'], ['cerâmica']],
    Mecânico: [['mecanico'], ['mecânico'], ['oficina'], ['automotivo']],
    Funileiro: [['funilaria'], ['funileiro'], ['lataria'], ['automotivo']],
    Calheiro: [['calha'], ['calheiro'], ['rufo'], ['rufos']],
    Borracheiro: [['pneu'], ['borracharia'], ['borracheiro'], ['camara', 'ar'], ['câmara', 'ar'], ['remendo'], ['vipal']],
    Vidraceiro: [['vidro'], ['vidraceiro'], ['esquadria'], ['aluminio'], ['alumínio'], ['silicone']],
    Gesseiro: [['gesso'], ['gesseiro'], ['drywall'], ['sanca'], ['moldura'], ['forro']]
};

// Regras extras por marca.
const SEGMENT_TAG_BRANDS = {
    Marceneiro: ['sayerlack'],
    Borracheiro: ['vipal']
};

function normTagCat(s) {
    return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
}

function getProductTags(p) {
    if (!p) return [];
    const kws = p.palavraschave || p.palavrasChave || [];
    const explicit = kws
        .filter(k => /^tag:/i.test(String(k)))
        .map(k => String(k).slice(4).trim())
        .filter(Boolean);
    if (explicit.length) return [...new Set(explicit)];

    // fallback legado: inferir uma tag quando não houver tag explícita
    const nome = normTagCat(p.nome);
    const marca = normTagCat(p.marca);
    const cat = normTagCat(p.categoria);
    const inferred = [];
    for (const tag of SEGMENT_TAGS) {
        const rules = SEGMENT_TAG_NAMES[tag] || [];
        if (rules.some(words => words.every(w => nome.includes(normTagCat(w))))) { inferred.push(tag); continue; }
        const brands = SEGMENT_TAG_BRANDS[tag] || [];
        if (brands.some(b => marca.includes(normTagCat(b)))) { inferred.push(tag); continue; }
        if ((SEGMENT_TAG_CATS[tag] || []).some(c => normTagCat(c) === cat)) { inferred.push(tag); }
    }
    return [...new Set(inferred)];
}

function getProductTag(p) {
    return getProductTags(p)[0] || '';
}

function keywordsWithTag(kws, tags) {
    const limpos = (kws || []).filter(k => !/^tag:/i.test(String(k)));
    const list = Array.isArray(tags) ? tags : (tags ? [tags] : []);
    const cleanTags = [...new Set(list.map(t => String(t || '').trim()).filter(Boolean))];
    return [...limpos, ...cleanTags.map(t => 'tag:' + t)];
}

function renderProducts() {
    filterProducts(getCurrentSearchQuery());
}

// ===========================
// Product Sorting & Bulk Selection
// ===========================
let _productSortKey = null;
let _productSortDir = 1;
let _productPage = 1;
let _productPageSize = 50;
let _productFilteredTotal = 0;
let _productLastQuery = null;
const _productSelection = new Set();

function sortProductsBy(key) {
    if (_productSortKey === key) {
        _productSortDir *= -1;
    } else {
        _productSortKey = key;
        _productSortDir = key === 'preco' ? -1 : 1;
    }
    updateSortIndicators();
    renderProducts();
}

function updateSortIndicators() {
    const map = { codigo: 'thSortCodigo', nome: 'thSortNome', preco: 'thSortPreco' };
    for (const [key, id] of Object.entries(map)) {
        const th = document.getElementById(id);
        if (!th) continue;
        const indicator = th.querySelector('.sort-indicator');
        if (indicator) {
            indicator.textContent = _productSortKey === key ? (_productSortDir > 0 ? ' ▲' : ' ▼') : '';
        }
    }
}

function getSelectedProductIds() {
    return Array.from(_productSelection);
}

function updateBulkBar() {
    const bar = document.getElementById('productsBulkBar');
    const count = document.getElementById('productsBulkCount');
    const n = _productSelection.size;
    if (!bar || !count) return;
    bar.style.display = n > 0 ? 'flex' : 'none';
    count.textContent = `${n} produto${n !== 1 ? 's' : ''} selecionado${n !== 1 ? 's' : ''}`;
    syncCheckAllState();
}

function syncCheckAllState() {
    const checkAll = document.getElementById('checkAllProducts');
    if (!checkAll) return;
    const boxes = Array.from(document.querySelectorAll('#productsTableBody .row-check'));
    if (boxes.length === 0) {
        checkAll.checked = false;
        checkAll.indeterminate = false;
        return;
    }
    const checked = boxes.filter(b => b.checked).length;
    checkAll.checked = checked === boxes.length;
    checkAll.indeterminate = checked > 0 && checked < boxes.length;
}

async function deleteProductsDB(ids) {
    const { error } = await db
        .from(SUPABASE_PRODUCTS_TABLE)
        .delete()
        .in('id', ids);
    if (error) throw error;
}

document.getElementById('thSortCodigo')?.addEventListener('click', () => sortProductsBy('codigo'));
document.getElementById('thSortNome')?.addEventListener('click', () => sortProductsBy('nome'));
document.getElementById('thSortPreco')?.addEventListener('click', () => sortProductsBy('preco'));
document.getElementById('thSortImagem')?.addEventListener('click', () => sortProductsBy('imagem'));

document.getElementById('checkAllProducts')?.addEventListener('change', (e) => {
    const checked = e.target.checked;
    document.querySelectorAll('#productsTableBody .row-check').forEach(b => {
        b.checked = checked;
        const id = Number(b.dataset.id);
        if (checked) _productSelection.add(id);
        else _productSelection.delete(id);
    });
    updateBulkBar();
});

document.getElementById('productsTableBody').addEventListener('change', (e) => {
    if (!e.target.classList.contains('row-check')) return;
    const id = Number(e.target.dataset.id);
    if (e.target.checked) _productSelection.add(id);
    else _productSelection.delete(id);
    updateBulkBar();
});

document.getElementById('btnBulkDelete').addEventListener('click', async () => {
    const ids = getSelectedProductIds();
    if (ids.length === 0) return;
    if (!confirm(`Excluir ${ids.length} produto(s) selecionado(s)?`)) return;
    try {
        await deleteProductsDB(ids);
        _productsCache = _productsCache.filter(p => !ids.includes(p.id));
        _productsTotalCount = Math.max(0, _productsTotalCount - ids.length);
        ids.forEach(id => _productSelection.delete(id));
        updateBulkBar();
        renderProducts();
        showToast(`${ids.length} produto(s) excluído(s) com sucesso!`);
    } catch(e) {
        showToast('Erro ao excluir: ' + e.message);
    }
});

document.getElementById('btnBulkClear').addEventListener('click', () => {
    _productSelection.clear();
    updateBulkBar();
    renderProducts();
});

// ===========================
// Select products by codes (upload file with one column)
// ===========================
document.getElementById('btnSelectByCodes').addEventListener('click', () => {
    document.getElementById('codesFileInput').click();
});

function codesMatch(dbCode, fileCode) {
    const a = String(dbCode).trim().toLowerCase();
    const b = String(fileCode).trim().toLowerCase();
    if (a === b) return true;
    const na = Number(a);
    const nb = Number(b);
    if (!isNaN(na) && !isNaN(nb) && String(na) === String(nb)) return true;
    return false;
}

function readCodesFile(file) {
    return new Promise((resolve, reject) => {
        const ext = file.name.split('.').pop().toLowerCase();
        const finish = (lines) => {
            const codes = [];
            for (let i = 0; i < lines.length; i++) {
                const s = String(lines[i]).trim().replace(/^"|"$/g, '').trim();
                if (!s) continue;
                if (i === 0 && /^(c[oó]digo|code|sku)$/i.test(s)) continue;
                codes.push(s);
            }
            resolve(codes);
        };
        if (ext === 'xlsx') {
            if (typeof XLSX === 'undefined') {
                reject(new Error('Biblioteca XLSX não carregada. Recarregue a página.'));
                return;
            }
            const reader = new FileReader();
            reader.onload = (ev) => {
                try {
                    const wb = XLSX.read(new Uint8Array(ev.target.result), { type: 'array' });
                    const ws = wb.Sheets[wb.SheetNames[0]];
                    const json = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' });
                    finish(json.map(row => row[0]));
                } catch (err) { reject(err); }
            };
            reader.onerror = () => reject(new Error('Erro ao ler o ficheiro'));
            reader.readAsArrayBuffer(file);
        } else {
            const reader = new FileReader();
            reader.onload = (ev) => finish(String(ev.target.result).split(/\r?\n/));
            reader.onerror = () => reject(new Error('Erro ao ler o ficheiro'));
            reader.readAsText(file, 'UTF-8');
        }
    });
}

document.getElementById('codesFileInput').addEventListener('change', async (e) => {
    const input = e.target;
    const file = input.files[0];
    input.value = '';
    if (!file) return;

    let codes;
    try {
        codes = await readCodesFile(file);
    } catch (err) {
        showToast('Erro ao ler o ficheiro: ' + err.message);
        return;
    }
    if (codes.length === 0) {
        showToast('Nenhum código encontrado no ficheiro.');
        return;
    }
    if (!_productsLoaded) await loadProducts();

    const products = getProducts();
    const uniqueCodes = [...new Set(codes)];
    const found = new Set();
    const matchedCodes = new Set();
    for (const p of products) {
        const pc = String(p.codigo == null ? '' : p.codigo).trim();
        if (!pc) continue;
        for (const c of uniqueCodes) {
            if (codesMatch(pc, c)) {
                found.add(p.id);
                matchedCodes.add(c);
            }
        }
    }
    const notFound = uniqueCodes.filter(c => !matchedCodes.has(c));

    found.forEach(id => _productSelection.add(id));
    const search = document.getElementById('productSearch');
    if (search) search.value = '';
    updateBulkBar();
    renderProducts();

    if (notFound.length > 0) {
        showToast(`${found.size} produto(s) selecionado(s). ${notFound.length} código(s) não encontrado(s).`);
        console.warn('Códigos não encontrados:', notFound);
    } else {
        showToast(`${found.size} produto(s) selecionado(s) por código.`);
    }
});

// ===========================
// Product Modal (Add/Edit)
// ===========================
const productModal = document.getElementById('productModal');
const productForm = document.getElementById('productForm');
const productModalTitle = document.getElementById('productModalTitle');
const productSubmitText = document.getElementById('productSubmitText');
const productIdInput = document.getElementById('productId');

document.getElementById('btnNewProduct').addEventListener('click', () => {
    productModalTitle.textContent = 'Novo Produto';
    productSubmitText.textContent = 'Salvar';
    productIdInput.value = '';
    productForm.reset();
    document.querySelectorAll('input[name="prodTag"]').forEach(cb => { cb.checked = false; });
    updateSubcategorySelects();
    document.getElementById('prodDescricao').innerHTML = '';
    document.getElementById('promoPriceGroup').style.display = 'none';
    document.getElementById('saldoPriceGroup').style.display = 'none';
    const saldoChk = document.getElementById('prodSaldo'); if (saldoChk) saldoChk.checked = false;
    const pSaldo = document.getElementById('prodPrecoSaldo'); if (pSaldo) pSaldo.value = '';
    const pPct = document.getElementById('prodSaldoPercent'); if (pPct) pPct.value = '';
    updateSaldoPreview();
    pendingUploadedImages = [];
    renderImagePreviews();
    pendingTags = [];
    renderTags();
    urlInputs.forEach(({ input, preview }) => {
        document.getElementById(input).value = '';
        showUrlPreview(input, preview);
    });
    const prodProblemasGroup = document.getElementById('prodProblemasGroup');
    if (prodProblemasGroup) prodProblemasGroup.style.display = 'none';
    productModal.classList.add('active');
    document.body.style.overflow = 'hidden';
});

document.getElementById('productModalClose').addEventListener('click', closeProductModal);
document.getElementById('productCancel').addEventListener('click', closeProductModal);
productModal.addEventListener('click', (e) => {
    if (e.target === productModal) closeProductModal();
});

function closeProductModal() {
    productModal.classList.remove('active');
    document.body.style.overflow = '';
    pendingUploadedImages = [];
    renderImagePreviews();
    urlInputs.forEach(({ input, preview }) => {
        document.getElementById(input).value = '';
        showUrlPreview(input, preview);
    });
}

// ===========================
// Rich Text Editor Toolbar
// ===========================
document.querySelectorAll('#richtextToolbar button[data-cmd]').forEach(btn => {
    btn.addEventListener('mousedown', (e) => {
        e.preventDefault();
        document.execCommand(btn.dataset.cmd, false, null);
    });
});

// ===========================
// Image Upload System
// ===========================
let pendingUploadedImages = [];
let pendingUploadedStorageUrls = [];
const IMG_MAX_DIM = 600;
const IMG_QUALITY = 0.65;
const IMG_THUMB_DIM = 300;

const imgUploadZone = document.getElementById('imgUploadZone');
const imgFileInput = document.getElementById('imgFileInput');
const imgPreviewList = document.getElementById('imgPreviewList');
const imgUploadPlaceholder = document.getElementById('imgUploadPlaceholder');

function compressImage(file) {
    return new Promise((resolve) => {
        const reader = new FileReader();
        reader.onload = (e) => {
            const img = new Image();
            img.onload = () => {
                function resize(maxDim) {
                    const canvas = document.createElement('canvas');
                    let w = img.width, h = img.height;
                    if (w > maxDim || h > maxDim) {
                        if (w > h) { h = Math.round(h * maxDim / w); w = maxDim; }
                        else { w = Math.round(w * maxDim / h); h = maxDim; }
                    }
                    canvas.width = w;
                    canvas.height = h;
                    canvas.getContext('2d').drawImage(img, 0, 0, w, h);
                    return canvas.toDataURL('image/webp', IMG_QUALITY);
                }
                resolve({ main: resize(IMG_MAX_DIM), thumb: resize(IMG_THUMB_DIM) });
            };
            img.src = e.target.result;
        };
        reader.readAsDataURL(file);
    });
}

function renderImagePreviews() {
    imgPreviewList.innerHTML = '';
    imgUploadPlaceholder.style.display = pendingUploadedImages.length > 0 ? 'none' : '';
    pendingUploadedImages.forEach((item, i) => {
        const div = document.createElement('div');
        div.className = 'img-preview-item';
        const src = typeof item === 'string' ? item : (item.thumb || item.main || item);
        div.innerHTML = `<img src="${src}"><button class="img-preview-remove" data-idx="${i}"><i class="fas fa-times"></i></button>`;
        imgPreviewList.appendChild(div);
    });
    imgPreviewList.querySelectorAll('.img-preview-remove').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            pendingUploadedImages.splice(parseInt(btn.dataset.idx), 1);
            renderImagePreviews();
        });
    });
}

function handleImageFiles(files) {
    Array.from(files).forEach(async (file) => {
        if (!file.type.startsWith('image/')) return;
        if (pendingUploadedImages.length >= 5) {
            showToast('Maximo de 5 imagens.');
            return;
        }
        const { main, thumb } = await compressImage(file);
        pendingUploadedImages.push({ main, thumb });
        renderImagePreviews();
    });
}

// ===========================
// Supabase Storage Image Upload
// ===========================
function base64ToBlob(base64) {
    const parts = base64.split(',');
    const mime = parts[0].match(/:(.*?);/)[1];
    const b64 = parts[1];
    const byteChars = atob(b64);
    const byteArr = new Uint8Array(byteChars.length);
    for (let i = 0; i < byteChars.length; i++) byteArr[i] = byteChars.charCodeAt(i);
    return new Blob([byteArr], { type: mime });
}

async function computeImageHash(base64) {
    const raw = atob(base64.split(',')[1]);
    const bytes = new Uint8Array(raw.length);
    for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
    const hashBuffer = await crypto.subtle.digest('SHA-256', bytes);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

function ensureWebp(dataUrl) {
    return new Promise((resolve) => {
        if (!dataUrl || /^data:image\/webp;/.test(dataUrl)) { resolve(dataUrl); return; }
        const img = new Image();
        img.onload = () => {
            try {
                const canvas = document.createElement('canvas');
                canvas.width = img.width;
                canvas.height = img.height;
                canvas.getContext('2d').drawImage(img, 0, 0);
                const out = canvas.toDataURL('image/webp', 0.8);
                resolve(out.startsWith('data:image/webp') ? out : dataUrl);
            } catch (e) { resolve(dataUrl); }
        };
        img.onerror = () => resolve(dataUrl);
        img.src = dataUrl;
    });
}

async function uploadImageToR2(base64Main, base64Thumb) {
    const mainWebp = await ensureWebp(base64Main);
    const thumbWebp = await ensureWebp(base64Thumb);
    const hash = await computeImageHash(mainWebp);

    const form = new FormData();
    form.append('main', base64ToBlob(mainWebp), `${hash}.webp`);
    form.append('thumb', base64ToBlob(thumbWebp), `${hash}_thumb.webp`);
    form.append('hash', hash);

    const headers = {};
    const sToken = getAdminToken();
    if (sToken) headers['Authorization'] = `Bearer ${sToken}`;

    const resp = await fetch(`${R2_WORKER_URL}/upload`, { method: 'POST', body: form, headers });
    if (!resp.ok) {
        let msg = `Erro no upload R2 (${resp.status})`;
        try { const j = await resp.json(); if (j.error) msg = j.error; } catch(e) {}
        throw new Error(msg);
    }
    const j = await resp.json();
    if (!j.keys || j.keys.length < 2) throw new Error('Resposta R2 invalida');
    return {
        main: `${R2_PUBLIC_BASE_URL}/${j.keys[0]}`,
        thumb: `${R2_PUBLIC_BASE_URL}/${j.keys[1]}`
    };
}

async function uploadImageToStorage(base64Main, base64Thumb, codigo, index) {
    if (R2_WORKER_URL && R2_PUBLIC_BASE_URL) {
        return await uploadImageToR2(base64Main, base64Thumb);
    }

    const hash = await computeImageHash(base64Main);

    const { data: existing } = await db.storage
        .from(SUPABASE_STORAGE_BUCKET)
        .list('produtos', { search: `${hash}.webp` });

    if (existing && existing.length > 0) {
        const { data: urlMain } = db.storage.from(SUPABASE_STORAGE_BUCKET).getPublicUrl(`produtos/${hash}.webp`);
        const { data: urlThumb } = db.storage.from(SUPABASE_STORAGE_BUCKET).getPublicUrl(`produtos/${hash}_thumb.webp`);
        return { main: urlMain?.publicUrl || null, thumb: urlThumb?.publicUrl || null };
    }

    const blobMain = base64ToBlob(base64Main);
    const blobThumb = base64ToBlob(base64Thumb);

    const { error: errMain } = await db.storage.from(SUPABASE_STORAGE_BUCKET).upload(`produtos/${hash}.webp`, blobMain, { contentType: 'image/webp', upsert: false });
    if (errMain) { console.error('Erro upload main:', errMain); return null; }

    const { error: errThumb } = await db.storage.from(SUPABASE_STORAGE_BUCKET).upload(`produtos/${hash}_thumb.webp`, blobThumb, { contentType: 'image/webp', upsert: false });
    if (errThumb) console.warn('Erro upload thumb:', errThumb);

    const { data: urlMain } = db.storage.from(SUPABASE_STORAGE_BUCKET).getPublicUrl(`produtos/${hash}.webp`);
    const { data: urlThumb } = db.storage.from(SUPABASE_STORAGE_BUCKET).getPublicUrl(`produtos/${hash}_thumb.webp`);
    return { main: urlMain?.publicUrl || null, thumb: urlThumb?.publicUrl || null };
}

function isSupabaseStorageUrl(url) {
    return typeof url === 'string' && url.includes('/storage/v1/object/public/');
}

async function migrateSupabaseUrlsToR2(urls) {
    const files = [];
    const relList = [];
    for (const u of urls) {
        if (!isSupabaseStorageUrl(u)) continue;
        const marker = '/storage/v1/object/public/';
        const idx = u.indexOf(marker);
        const rel = u.substring(idx + marker.length);
        const mainName = rel.split('/').pop();
        if (!/\.webp$/.test(mainName)) continue;
        const dir = rel.substring(0, rel.lastIndexOf('/'));
        const thumbName = mainName.replace('.webp', '_thumb.webp');
        relList.push({ dir, mainName, thumbName });
        files.push({ sourceUrl: u, destPath: `${dir}/${mainName}` });
        files.push({ sourceUrl: u.replace(mainName, thumbName), destPath: `${dir}/${thumbName}` });
    }
    if (files.length === 0) return [];

    const headers = { 'Content-Type': 'application/json' };
    const sToken2 = getAdminToken();
    if (sToken2) headers['Authorization'] = `Bearer ${sToken2}`;

    const resp = await fetch(`${R2_WORKER_URL}/migrate`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ files })
    });
    if (!resp.ok) {
        let msg = `Erro na migracao R2 (${resp.status})`;
        try { const j = await resp.json(); if (j.error) msg = j.error; } catch(e) {}
        throw new Error(msg);
    }
    const j = await resp.json();
    const results = Array.isArray(j.results) ? j.results : [];
    const byDest = {};
    for (const r of results) byDest[r.destPath] = r;

    const out = [];
    for (const item of relList) {
        const mainOk = byDest[`${item.dir}/${item.mainName}`]?.ok;
        if (!mainOk) continue;
        const mainUrl = `${R2_PUBLIC_BASE_URL}/${item.dir}/${item.mainName}`;
        const thumbOk = byDest[`${item.dir}/${item.thumbName}`]?.ok;
        out.push({ main: mainUrl, thumb: thumbOk ? `${R2_PUBLIC_BASE_URL}/${item.dir}/${item.thumbName}` : mainUrl });
    }
    return out;
}

function normalizeImagesField(v) {
    if (Array.isArray(v)) return v;
    if (typeof v === 'string') {
        const t = v.trim();
        if (!t) return [];
        try {
            const parsed = JSON.parse(t);
            if (Array.isArray(parsed)) return parsed;
        } catch (e) {}
        return [t];
    }
    if (v && typeof v === 'object' && v.main) return [v.main];
    return [];
}

async function uploadAllImagesToStorage(imagens, codigo) {
    const list = normalizeImagesField(imagens);
    if (!Array.isArray(list)) {
        console.warn('[diagnostico] uploadAllImagesToStorage: nao virou array apos normalize:', typeof list, list);
        return [];
    }
    const results = [];
    let firstError = null;
    for (const item of list) {
        try {
            const img = item && typeof item === 'object' && item.main ? item.main : item;
            if (!img) continue;
            if (img.startsWith('http://') || img.startsWith('https://')) {
                if (isSupabaseStorageUrl(img) && R2_WORKER_URL && R2_PUBLIC_BASE_URL) {
                    const urls = await migrateSupabaseUrlsToR2([img]);
                    if (urls.length > 0) results.push(urls[0]);
                } else {
                    results.push({ main: img, thumb: img });
                }
            } else if (img.startsWith('data:image')) {
                const itemThumb = item && item.thumb ? item.thumb : img;
                const up = await uploadImageToStorage(img, itemThumb, codigo);
                if (up) results.push(up);
            }
        } catch (e) {
            if (!firstError) firstError = e;
            console.error('[diagnostico] erro em uploadAllImagesToStorage item:', e, item);
        }
    }
    if (results.length === 0 && firstError) throw firstError;
    return results;
}

imgUploadZone.addEventListener('click', () => imgFileInput.click());
imgFileInput.addEventListener('change', (e) => {
    handleImageFiles(e.target.files);
    imgFileInput.value = '';
});

// ===========================
// Image Drop Handler (files, links, browser drag)
// ===========================
const urlInputs = [
    { input: 'prodImg1', preview: 'imgPreview1' },
    { input: 'prodImg2', preview: 'imgPreview2' },
    { input: 'prodImg3', preview: 'imgPreview3' },
    { input: 'prodImg4', preview: 'imgPreview4' },
    { input: 'prodImg5', preview: 'imgPreview5' }
];

function addUrlToFirstEmpty(url) {
    const emptySlot = urlInputs.find(({ input }) => !document.getElementById(input)?.value.trim());
    if (emptySlot) {
        document.getElementById(emptySlot.input).value = url;
        showUrlPreview(emptySlot.input, emptySlot.preview);
        showToast('Imagem adicionada!');
        return true;
    }
    showToast('Todos os 5 campos de imagem estao preenchidos.');
    return false;
}

function extractImageUrl(e) {
    const html = e.dataTransfer.getData('text/html');
    if (html) {
        const match = html.match(/<img[^>]+src=["']([^"']+)["']/i);
        if (match && match[1]) return match[1].trim();
    }

    const uriList = e.dataTransfer.getData('text/uri-list');
    if (uriList) {
        const lines = uriList.split('\n').map(l => l.trim()).filter(l => l && !l.startsWith('#'));
        for (const line of lines) {
            if (/^https?:\/\//i.test(line)) return line;
        }
    }

    const plain = e.dataTransfer.getData('text/plain');
    if (plain && /^https?:\/\//i.test(plain.trim())) return plain.trim();

    return null;
}

imgUploadZone.addEventListener('dragover', (e) => {
    e.preventDefault();
    imgUploadZone.classList.add('dragover');
});

imgUploadZone.addEventListener('dragleave', () => {
    imgUploadZone.classList.remove('dragover');
});

imgUploadZone.addEventListener('drop', (e) => {
    e.preventDefault();
    imgUploadZone.classList.remove('dragover');

    const imgUrl = extractImageUrl(e);
    if (imgUrl) {
        addUrlToFirstEmpty(imgUrl);
        return;
    }

    if (e.dataTransfer.files.length > 0) {
        handleImageFiles(e.dataTransfer.files);
    }
});

// ===========================
// URL Image Preview (paste/type)
// ===========================
function showUrlPreview(inputId, previewId) {
    const url = document.getElementById(inputId)?.value.trim();
    const previewEl = document.getElementById(previewId);
    if (!previewEl) return;

    if (!url) {
        previewEl.className = 'img-url-preview';
        previewEl.innerHTML = '';
        return;
    }

    const img = new Image();
    img.onload = () => {
        previewEl.className = 'img-url-preview active';
        previewEl.innerHTML = `<img src="${url}">`;
    };
    img.onerror = () => {
        previewEl.className = 'img-url-preview img-url-error';
        previewEl.innerHTML = '';
    };
    img.src = url;
}

urlInputs.forEach(({ input, preview }) => {
    const el = document.getElementById(input);
    if (!el) return;
    el.addEventListener('input', () => showUrlPreview(input, preview));
    el.addEventListener('paste', () => setTimeout(() => showUrlPreview(input, preview), 100));
});

// Promo toggle
document.getElementById('prodPromocao')?.addEventListener('change', (e) => {
    document.getElementById('promoPriceGroup').style.display = e.target.checked ? '' : 'none';
});

// Saldo toggle
document.getElementById('prodSaldo')?.addEventListener('change', (e) => {
    document.getElementById('saldoPriceGroup').style.display = e.target.checked ? '' : 'none';
    if (e.target.checked) updateSaldoPreview();
});

function _parseMoneyInput(v) {
    return parseFloat(String(v || '').replace(/\./g, '').replace(',', '.')) || 0;
}

function updateSaldoPreview() {
    const preco = _parseMoneyInput(document.getElementById('prodPreco').value);
    const saldo = _parseMoneyInput(document.getElementById('prodPrecoSaldo').value);
    const pct = _parseMoneyInput(document.getElementById('prodSaldoPercent').value);
    const el = document.getElementById('saldoPreview');
    if (!el) return;
    if (preco > 0 && saldo > 0 && saldo < preco) {
        const disc = ((preco - saldo) / preco * 100).toFixed(1).replace('.', ',');
        el.innerHTML = `<strong style="color:#166534;">${disc}% OFF</strong>&nbsp; <span style="color:#888;">de R$ ${preco.toFixed(2).replace('.', ',')} por R$ ${saldo.toFixed(2).replace('.', ',')}</span>`;
    } else if (preco > 0 && pct > 0 && pct < 100) {
        const novo = preco * (1 - pct / 100);
        el.innerHTML = `<strong style="color:#166534;">R$ ${novo.toFixed(2).replace('.', ',')}</strong>&nbsp; <span style="color:#888;">(${pct.toFixed(1).replace('.', ',')}% OFF)</span>`;
    } else {
        el.textContent = 'Informe preço ou %';
    }
}

document.getElementById('prodPrecoSaldo')?.addEventListener('input', (e) => {
    const preco = _parseMoneyInput(document.getElementById('prodPreco').value);
    const saldo = _parseMoneyInput(e.target.value);
    if (preco > 0 && saldo > 0 && saldo < preco) {
        const pct = ((preco - saldo) / preco * 100).toFixed(2).replace('.', ',');
        const pctEl = document.getElementById('prodSaldoPercent');
        if (pctEl && document.activeElement === e.target) pctEl.value = pct;
    }
    updateSaldoPreview();
});

document.getElementById('prodSaldoPercent')?.addEventListener('input', (e) => {
    const preco = _parseMoneyInput(document.getElementById('prodPreco').value);
    const pct = _parseMoneyInput(e.target.value);
    if (preco > 0 && pct > 0 && pct < 100) {
        const novo = (preco * (1 - pct / 100)).toFixed(2).replace('.', ',');
        const saldoEl = document.getElementById('prodPrecoSaldo');
        if (saldoEl && document.activeElement === e.target) saldoEl.value = novo;
    }
    updateSaldoPreview();
});

document.getElementById('prodPreco')?.addEventListener('input', () => {
    if (document.getElementById('prodSaldo')?.checked) updateSaldoPreview();
});

// ===========================
// Tag Input (Palavras-chave)
// ===========================
let pendingTags = [];
const tagInput = document.getElementById('prodKeywords');
const tagList = document.getElementById('tagList');
const tagContainer = document.getElementById('tagInputContainer');

function renderTags() {
    tagList.innerHTML = '';
    pendingTags.forEach((tag, i) => {
        const el = document.createElement('span');
        el.className = 'tag-item';
        el.innerHTML = `${tag} <span class="tag-remove" data-idx="${i}">&times;</span>`;
        tagList.appendChild(el);
    });
    tagList.querySelectorAll('.tag-remove').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            pendingTags.splice(parseInt(btn.dataset.idx), 1);
            renderTags();
        });
    });
}

function addTagFromInput() {
    const val = tagInput.value.trim().toLowerCase();
    if (val && !pendingTags.includes(val)) {
        pendingTags.push(val);
        renderTags();
    }
    tagInput.value = '';
}

if (tagInput) {
    tagInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ',') {
            e.preventDefault();
            addTagFromInput();
        }
        if (e.key === 'Backspace' && !tagInput.value && pendingTags.length > 0) {
            pendingTags.pop();
            renderTags();
        }
    });
    tagContainer.addEventListener('click', () => tagInput.focus());
}

window.editProduct = async function(id) {
    const lite = getProducts().find(p => p.id === id);
    if (!lite) return;

    const product = await fetchProductFull(id);
    if (!product) { showToast('Erro ao carregar produto'); return; }

    productModalTitle.textContent = 'Editar Produto';
    productSubmitText.textContent = 'Atualizar';
    productIdInput.value = product.id;

    document.getElementById('prodCodigo').value = product.codigo;
    document.getElementById('prodNome').value = product.nome;
    document.getElementById('prodUnidade').value = product.unidade;
    document.getElementById('prodMarca').value = product.marca;
    document.getElementById('prodCategoria').value = product.categoria;
    updateSubcategorySelects();
    document.getElementById('prodSubcategoria').value = product.subcategoria || '';
    document.getElementById('prodPreco').value = product.preco.toFixed(2).replace('.', ',');
    document.getElementById('prodEstoque').value = product.estoque;

    // New fields
    document.getElementById('prodDescricao').innerHTML = product.descricao || '';
    pendingTags = (product.palavraschave || product.palavrasChave || []).filter(k => !/^tag:/i.test(String(k)));
    const selectedTags = new Set(getProductTags(product));
    document.querySelectorAll('input[name="prodTag"]').forEach(cb => { cb.checked = selectedTags.has(cb.value); });
    renderTags();
    const imgs = product.imagens || [];
    const urlImgs = imgs.filter(i => !i.startsWith('data:'));
    const base64Imgs = imgs.filter(i => i.startsWith('data:'));
    pendingUploadedImages = [...base64Imgs];
    renderImagePreviews();
    document.getElementById('prodImg1').value = urlImgs[0] || '';
    document.getElementById('prodImg2').value = urlImgs[1] || '';
    document.getElementById('prodImg3').value = urlImgs[2] || '';
    document.getElementById('prodImg4').value = urlImgs[3] || '';
    document.getElementById('prodImg5').value = urlImgs[4] || '';
    urlInputs.forEach(({ input, preview }) => showUrlPreview(input, preview));
    document.getElementById('prodVideo').value = product.video || '';
    document.getElementById('prodDestaque').checked = product.isdestaque || product.isDestaque || false;
    document.getElementById('prodPromocao').checked = product.ispromocao || product.isPromocao || false;
    const promoVal = product.precopromocional || product.precoPromocional || 0;
    document.getElementById('prodPrecoPromo').value = promoVal ? Number(promoVal).toFixed(2).replace('.', ',') : '';
    document.getElementById('promoPriceGroup').style.display = (product.ispromocao || product.isPromocao) ? '' : 'none';

    const isSaldo = product.issaldo || product.isSaldo || false;
    document.getElementById('prodSaldo').checked = isSaldo;
    const saldoVal = parseFloat(product.precosaldo || product.precoSaldo) || 0;
    document.getElementById('prodPrecoSaldo').value = saldoVal ? saldoVal.toFixed(2).replace('.', ',') : '';
    const precoBase = parseFloat(product.preco) || 0;
    if (precoBase > 0 && saldoVal > 0 && saldoVal < precoBase) {
        document.getElementById('prodSaldoPercent').value = (((precoBase - saldoVal) / precoBase) * 100).toFixed(2).replace('.', ',');
    } else {
        document.getElementById('prodSaldoPercent').value = '';
    }
    document.getElementById('saldoPriceGroup').style.display = isSaldo ? '' : 'none';
    updateSaldoPreview();

    await renderProdutoProblemasReadonly(product.id);

    productModal.classList.add('active');
    document.body.style.overflow = 'hidden';
};

window.deleteProduct = async function(id) {
    if (!confirm('Tem certeza que deseja excluir este produto?')) return;
    try {
        await deleteProductDB(id);
        _productSelection.delete(id);
        _productsCache = _productsCache.filter(p => p.id !== id);
        _productsTotalCount = Math.max(0, _productsTotalCount - 1);
        renderProducts();
        showToast('Produto excluído com sucesso!');
    } catch(e) {
        showToast('Erro ao excluir: ' + e.message);
    }
};

window.toggleProductVisibility = async function(id) {
    const product = getProducts().find(p => p.id === id);
    if (!product) return;
    const newVisivel = product.visivel === false ? true : false;
    try {
        await updateProductDB(id, { visivel: newVisivel });
        product.visivel = newVisivel;
        renderProducts();
        showToast(newVisivel ? 'Produto visível no site' : 'Produto ocultado do site');
    } catch(e) {
        showToast('Erro ao atualizar: ' + e.message);
    }
};

productForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    const precoStr = document.getElementById('prodPreco').value.replace('.', '').replace(',', '.');
    const preco = parseFloat(precoStr);
    if (isNaN(preco) || preco <= 0) {
        showToast('Preço inválido!');
        return;
    }

    const estoque = parseInt(document.getElementById('prodEstoque').value);
    if (isNaN(estoque)) {
        showToast('Estoque inválido!');
        return;
    }

    const existingId = productIdInput.value;
    const submitBtn = document.getElementById('productSubmit');
    const productCodigo = document.getElementById('prodCodigo').value.trim();

    const rawImages = normalizeImagesField([
        ...(Array.isArray(pendingUploadedImages) ? pendingUploadedImages : []).map(item => typeof item === 'string' ? item : item.main),
        document.getElementById('prodImg1').value.trim(),
        document.getElementById('prodImg2').value.trim(),
        document.getElementById('prodImg3').value.trim(),
        document.getElementById('prodImg4').value.trim(),
        document.getElementById('prodImg5').value.trim()
    ]).filter(Boolean).slice(0, 5);

    try {
        submitBtn.disabled = true;
        productSubmitText.textContent = 'Enviando imagens...';
        const uploadedImages = await uploadAllImagesToStorage(rawImages, productCodigo);

        const productData = {
            codigo: productCodigo,
            nome: document.getElementById('prodNome').value.trim(),
            unidade: document.getElementById('prodUnidade').value,
            marca: document.getElementById('prodMarca').value.trim(),
            categoria: document.getElementById('prodCategoria').value,
            subcategoria: document.getElementById('prodSubcategoria').value || '',
            preco: preco,
            estoque: estoque,
            descricao: document.getElementById('prodDescricao').innerHTML.trim(),
            palavraschave: keywordsWithTag(pendingTags, Array.from(document.querySelectorAll('input[name="prodTag"]:checked')).map(cb => cb.value)),
            imagens: uploadedImages.map(u => u.main || u),
            video: document.getElementById('prodVideo').value.trim(),
            visivel: true,
            isdestaque: document.getElementById('prodDestaque').checked,
            ispromocao: document.getElementById('prodPromocao').checked,
            precopromocional: document.getElementById('prodPromocao').checked
                ? parseFloat(document.getElementById('prodPrecoPromo').value.replace('.', '').replace(',', '.')) || 0
                : 0,
            issaldo: document.getElementById('prodSaldo')?.checked || false,
            precosaldo: document.getElementById('prodSaldo')?.checked
                ? (parseFloat(document.getElementById('prodPrecoSaldo').value.replace('.', '').replace(',', '.')) || 0)
                : 0
        };

        let savedId = null;
        const saveProduct = async (data, isUpdate, id) => {
            if (isUpdate) return await updateProductDB(id, data);
            return await insertProduct(data);
        };

        if (existingId) {
            const id = parseInt(existingId);
            const existing = getProducts().find(p => p.id === id);
            productData.visivel = existing ? existing.visivel : true;
            delete productData.id;
            try {
                await saveProduct(productData, true, id);
            } catch (err) {
                if (/issaldo|precosaldo/i.test(String(err.message || err.details || ''))) {
                    const { issaldo, precosaldo, ...fallbackData } = productData;
                    await saveProduct(fallbackData, true, id);
                    showToast('Produto salvo, mas falta rodar o SQL de "Produto em Saldo" no Supabase.');
                } else {
                    throw err;
                }
            }
            savedId = id;
            showToast('Produto atualizado com sucesso!');
        } else {
            delete productData.id;
            let inserted = null;
            try {
                inserted = await saveProduct(productData, false, null);
            } catch (err) {
                if (/issaldo|precosaldo/i.test(String(err.message || err.details || ''))) {
                    const { issaldo, precosaldo, ...fallbackData } = productData;
                    inserted = await saveProduct(fallbackData, false, null);
                    showToast('Produto salvo, mas falta rodar o SQL de "Produto em Saldo" no Supabase.');
                } else {
                    throw err;
                }
            }
            if (inserted && inserted.id) savedId = inserted.id;
            showToast('Produto cadastrado com sucesso!');
        }

        if (savedId) {
            const idx = _productsCache.findIndex(p => p.id === savedId);
            if (idx >= 0) {
                _productsCache[idx] = { ..._productsCache[idx], ...productData, id: savedId };
            } else {
                _productsCache.unshift({ ...productData, id: savedId, visivel: true });
                _productsTotalCount += 1;
            }
        }

        renderProducts();
        closeProductModal();
    } catch(e) {
        console.error('Erro ao salvar produto:', e);
        console.warn('[diagnostico] rawImages:', Array.isArray(rawImages) ? 'array' : typeof rawImages, rawImages);
        showToast('Erro ao salvar: ' + e.message);
    } finally {
        submitBtn.disabled = false;
        productSubmitText.textContent = existingId ? 'Atualizar' : 'Salvar';
    }
});

// ===========================
// CSV Import
// ===========================
const csvModal = document.getElementById('csvModal');
const csvDropZone = document.getElementById('csvDropZone');
const csvFileInput = document.getElementById('csvFileInput');
const csvStep1 = document.getElementById('csvStep1');
const csvStep2 = document.getElementById('csvStep2');
let csvParsedData = [];
let csvMissingCategories = [];
let csvMissingSubcategories = [];

document.getElementById('btnImportCSV').addEventListener('click', () => {
    csvStep1.style.display = '';
    csvStep2.style.display = 'none';
    csvParsedData = [];
    csvFileInput.value = '';
    csvModal.classList.add('active');
    document.body.style.overflow = 'hidden';
});

// ===========================
// Export Modal
// ===========================
const exportModal = document.getElementById('exportModal');
const exportCategoryGroup = document.getElementById('exportCategoryGroup');
const exportBrandGroup = document.getElementById('exportBrandGroup');
const exportCategorySelect = document.getElementById('exportCategorySelect');
const exportBrandSelect = document.getElementById('exportBrandSelect');
const exportCount = document.getElementById('exportCount');

function getExportFilteredProducts() {
    const filter = document.querySelector('input[name="exportFilter"]:checked')?.value || 'all';
    const products = getProducts();
    if (filter === 'category') {
        const cat = exportCategorySelect.value;
        return cat ? products.filter(p => p.categoria === cat) : products;
    }
    if (filter === 'brand') {
        const brand = exportBrandSelect.value;
        return brand ? products.filter(p => p.marca === brand) : products;
    }
    return products;
}

function updateExportCount() {
    const count = getExportFilteredProducts().length;
    exportCount.textContent = `${count} produto${count !== 1 ? 's' : ''} será${count !== 1 ? 'ão' : ''} exportado${count !== 1 ? 's' : ''}`;
}

function openExportModal() {
    const products = getProducts();
    if (products.length === 0) {
        showToast('Nenhum produto para exportar');
        return;
    }

    const cats = [...new Set(products.map(p => p.categoria).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'pt-BR'));
    exportCategorySelect.innerHTML = '<option value="">Selecione...</option>' + cats.map(c => `<option value="${c}">${c}</option>`).join('');

    const brands = [...new Set(products.map(p => p.marca).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'pt-BR'));
    exportBrandSelect.innerHTML = '<option value="">Selecione...</option>' + brands.map(b => `<option value="${b}">${b}</option>`).join('');

    document.querySelector('input[name="exportFilter"][value="all"]').checked = true;
    document.querySelectorAll('.export-radio').forEach(r => r.classList.remove('active'));
    document.querySelector('.export-radio[data-filter="all"]').classList.add('active');
    exportCategoryGroup.style.display = 'none';
    exportBrandGroup.style.display = 'none';
    exportCategorySelect.value = '';
    exportBrandSelect.value = '';

    updateExportCount();
    exportModal.classList.add('active');
    document.body.style.overflow = 'hidden';
}

function closeExportModal() {
    exportModal.classList.remove('active');
    document.body.style.overflow = '';
}

document.querySelectorAll('.export-radio').forEach(radio => {
    radio.addEventListener('click', () => {
        document.querySelectorAll('.export-radio').forEach(r => r.classList.remove('active'));
        radio.classList.add('active');
        radio.querySelector('input').checked = true;
        const val = radio.dataset.filter;
        exportCategoryGroup.style.display = val === 'category' ? '' : 'none';
        exportBrandGroup.style.display = val === 'brand' ? '' : 'none';
        updateExportCount();
    });
});

exportCategorySelect.addEventListener('change', updateExportCount);
exportBrandSelect.addEventListener('change', updateExportCount);
document.getElementById('exportModalClose').addEventListener('click', closeExportModal);
document.getElementById('exportCancel').addEventListener('click', closeExportModal);
exportModal.addEventListener('click', (e) => { if (e.target === exportModal) closeExportModal(); });

document.getElementById('btnExportXLSX').addEventListener('click', openExportModal);

document.getElementById('exportConfirm').addEventListener('click', () => {
    const products = getExportFilteredProducts();
    if (products.length === 0) {
        showToast('Nenhum produto para exportar com o filtro selecionado');
        return;
    }

    const headers = ['Código', 'Descrição', 'Unidade', 'Marca', 'Categoria', 'Sub-Categoria', 'Preço', 'Estoque', 'Palavras Chaves - (separar com virgula)'];

    const rows = products.map(p => [
        p.codigo || '',
        p.nome || '',
        p.unidade || '',
        p.marca || '',
        p.categoria || '',
        p.subcategoria || '',
        String(p.preco || 0).replace('.', ','),
        p.estoque != null ? p.estoque : '',
        Array.isArray(p.palavrasChave) ? p.palavrasChave.join(', ') : (p.palavrasChave || '')
    ]);

    const ws = XLSX.utils.aoa_to_sheet([headers, ...rows]);

    for (let r = 1; r <= rows.length; r++) {
        const addr = XLSX.utils.encode_cell({ r, c: 6 });
        if (ws[addr]) {
            ws[addr].t = 's';
            ws[addr].z = '@';
        }
    }

    ws['!cols'] = [
        { wch: 15 },
        { wch: 45 },
        { wch: 10 },
        { wch: 20 },
        { wch: 20 },
        { wch: 20 },
        { wch: 12 },
        { wch: 10 },
        { wch: 50 }
    ];

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Produtos');
    XLSX.writeFile(wb, 'catalogo_cabral.xlsx');
    closeExportModal();
    showToast(`${products.length} produto(s) exportado(s) com sucesso!`);
});

document.getElementById('csvModalClose').addEventListener('click', closeCSVModal);
csvModal.addEventListener('click', (e) => {
    if (e.target === csvModal) closeCSVModal();
});

function closeCSVModal() {
    csvModal.classList.remove('active');
    document.body.style.overflow = '';
}

csvDropZone.addEventListener('click', () => csvFileInput.click());
document.getElementById('csvSelectFile').addEventListener('click', (e) => {
    e.stopPropagation();
    csvFileInput.click();
});

csvDropZone.addEventListener('dragover', (e) => {
    e.preventDefault();
    csvDropZone.classList.add('dragover');
});

csvDropZone.addEventListener('dragleave', () => {
    csvDropZone.classList.remove('dragover');
});

csvDropZone.addEventListener('drop', (e) => {
    e.preventDefault();
    csvDropZone.classList.remove('dragover');
    const files = e.dataTransfer.files;
    if (files.length > 0) {
        const ext = files[0].name.split('.').pop().toLowerCase();
        if (ext === 'csv' || ext === 'xlsx') {
            processCSVFile(files[0]);
        } else {
            showToast('Formato não suportado. Use CSV ou XLSX.');
        }
    }
});

csvFileInput.addEventListener('change', (e) => {
    if (e.target.files.length > 0) {
        processCSVFile(e.target.files[0]);
    }
});

function processCSVFile(file) {
    const ext = file.name.split('.').pop().toLowerCase();

    if (ext === 'xlsx') {
        if (typeof XLSX === 'undefined') {
            showToast('Erro: biblioteca XLSX não carregada. Recarregue a página.');
            return;
        }
        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const data = new Uint8Array(e.target.result);
                const wb = XLSX.read(data, { type: 'array' });
                const ws = wb.Sheets[wb.SheetNames[0]];
                const json = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' });
                const csvText = json.map(row => row.map(cell => {
                    if (typeof cell === 'number') {
                        return String(cell);
                    }
                    const s = String(cell ?? '');
                    return s.includes(',') || s.includes('"') ? `"${s.replace(/"/g, '""')}"` : s;
                }).join(',')).join('\n');
                parseAndValidateCSV(csvText, file.name);
            } catch (err) {
                console.error('XLSX parse error:', err);
                showToast('Erro ao ler ficheiro XLSX: ' + err.message);
            }
        };
        reader.onerror = () => showToast('Erro ao ler o ficheiro');
        reader.readAsArrayBuffer(file);
    } else if (ext === 'csv') {
        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                parseAndValidateCSV(e.target.result, file.name);
            } catch (err) {
                console.error('CSV parse error:', err);
                showToast('Erro ao ler ficheiro CSV: ' + err.message);
            }
        };
        reader.onerror = () => showToast('Erro ao ler o ficheiro');
        reader.readAsText(file, 'UTF-8');
    } else {
        showToast('Formato não suportado. Use CSV ou XLSX.');
    }
}

function parsePreco(str) {
    if (!str) return NaN;
    const s = String(str).trim();
    const hasDot = s.includes('.');
    const hasComma = s.includes(',');
    if (hasDot && hasComma) {
        return parseFloat(s.replace(/\./g, '').replace(',', '.'));
    }
    if (hasComma) {
        return parseFloat(s.replace(',', '.'));
    }
    if (hasDot) {
        const parts = s.split('.');
        if (parts.length > 2 || parts[parts.length - 1].length > 2) {
            return parseFloat(s.replace(/\./g, ''));
        }
        return parseFloat(s);
    }
    return parseFloat(s);
}

function parseAndValidateCSV(text, fileName) {
    const cleaned = text.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');
    const lines = cleaned.split('\n').map(l => l.trim()).filter(l => l.length > 0);
    if (lines.length < 2) {
        showToast('O ficheiro está vazio ou não tem dados');
        return;
    }

    const header = parseCSVLine(lines[0]);
    const mandatoryHeaders = ['Código', 'Descrição', 'Unidade', 'Marca', 'Categoria', 'Preço', 'Estoque', 'Palavras Chaves - (separar com virgula)'];
    const expectedHeaders = ['Código', 'Descrição', 'Unidade', 'Marca', 'Categoria', 'Sub-Categoria', 'Preço', 'Estoque', 'Palavras Chaves - (separar com virgula)'];

    function normalizeStr(s) {
        return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
    }

    const normHeader = header.map(normalizeStr);
    const normExpected = mandatoryHeaders.map(normalizeStr);

    const headerMatch = normExpected.every(h => normHeader.includes(h));
    if (!headerMatch) {
        showToast(`Cabeçalho inválido. Colunas encontradas: ${header.join(' | ')}`);
        return;
    }

    const headerMap = {};
    expectedHeaders.forEach((h, i) => {
        const normH = normalizeStr(h);
        const idx = normHeader.indexOf(normH);
        headerMap[h] = idx;
    });

    const existingProducts = getProducts();
    const existingByCodigo = {};
    existingProducts.forEach(p => { existingByCodigo[p.codigo] = p; });
    const cats = getCategories();
    const existingCatNames = new Set(cats.map(c => c.nome.toLowerCase()));
    const subs = getSubcategories();
    const existingSubKeys = new Set(subs.map(s => `${(s.categoria || '').toLowerCase()}|${s.nome.toLowerCase()}`));
    const missingCategories = new Set();
    const missingSubcategories = new Set();
    const seenCodes = new Set();
    csvParsedData = [];
    let errorCount = 0;

    const dataLines = lines.slice(1, 1501); // até 1500 produtos
    const kwColIndex = headerMap['Palavras Chaves - (separar com virgula)'];

    for (let i = 0; i < dataLines.length; i++) {
        const values = kwColIndex !== undefined ? parseCSVLineWithKeywords(dataLines[i], kwColIndex) : parseCSVLine(dataLines[i]);
        const row = {
            line: i + 2,
            codigo: values[headerMap['Código']] || '',
            nome: values[headerMap['Descrição']] || '',
            unidade: values[headerMap['Unidade']] || '',
            marca: values[headerMap['Marca']] || '',
            categoria: values[headerMap['Categoria']] || '',
            subcategoria: values[headerMap['Sub-Categoria']] || '',
            preco: values[headerMap['Preço']] || '',
            estoque: values[headerMap['Estoque']] || '',
            palavrasChave: (values[headerMap['Palavras Chaves - (separar com virgula)']] || '').split(',').map(k => k.trim().toLowerCase()).filter(Boolean),
            errors: [],
            warnings: [],
            changes: [],
            isUpdate: false
        };

        const allEmpty = !row.codigo && !row.nome && !row.unidade && !row.marca && !row.categoria && !row.subcategoria && !row.preco && !row.estoque;
        if (allEmpty) continue;

        if (!row.codigo) row.errors.push('Código vazio');
        if (!row.nome) row.errors.push('Descrição vazia');
        if (!row.unidade) row.errors.push('Unidade vazia');
        if (!row.marca) row.errors.push('Marca vazia');
        if (!row.categoria) row.errors.push('Categoria vazia');

        if (row.categoria && !existingCatNames.has(row.categoria.toLowerCase())) {
            row.warnings.push('Categoria não cadastrada');
            missingCategories.add(row.categoria);
        }

        if (row.subcategoria) {
            const subKey = `${row.categoria.toLowerCase()}|${row.subcategoria.toLowerCase()}`;
            if (!existingSubKeys.has(subKey)) {
                row.warnings.push('Sub-Categoria não cadastrada');
                missingSubcategories.add(`${row.categoria}|${row.subcategoria}`);
            }
        }

        const precoNum = parsePreco(row.preco);
        if (isNaN(precoNum) || precoNum <= 0) {
            row.errors.push('Preço inválido');
        } else {
            row.precoNum = precoNum;
        }

        const estoqueNum = parseInt(row.estoque);
        if (isNaN(estoqueNum)) {
            row.errors.push('Estoque inválido');
        } else {
            row.estoqueNum = estoqueNum;
        }

        if (seenCodes.has(row.codigo)) {
            row.errors.push('Código duplicado no CSV');
        } else {
            seenCodes.add(row.codigo);
        }

        if (existingByCodigo[row.codigo]) {
            row.isUpdate = true;
            const existing = existingByCodigo[row.codigo];
            const changeFields = [];

            if (existing.nome !== row.nome) changeFields.push('Descrição');
            if (existing.marca !== row.marca) changeFields.push('Marca');
            if (existing.categoria !== row.categoria) changeFields.push('Categoria');
            if ((existing.subcategoria || '') !== row.subcategoria) changeFields.push('Sub-Categoria');
            if (existing.unidade !== row.unidade) changeFields.push('Unidade');

            if (existing.preco !== precoNum) {
                changeFields.push(`Preço (${formatPrice(existing.preco)} → ${formatPrice(precoNum)})`);
            }

            if (existing.estoque !== estoqueNum) {
                changeFields.push(`Estoque (${existing.estoque} → ${estoqueNum})`);
            }

            const existingKW = (existing.palavrasChave || []).sort().join(',');
            const newKW = row.palavrasChave.sort().join(',');
            if (existingKW !== newKW) changeFields.push('Palavras-chave');

            if (changeFields.length > 0) {
                row.changes = changeFields;
                row.warnings.push(`${changeFields.length} campo(s) alterado(s)`);
            } else {
                row.isUnchanged = true;
            }
        }

        if (row.errors.length > 0) errorCount++;
        csvParsedData.push(row);
    }

    csvMissingCategories = [...missingCategories];
    csvMissingSubcategories = [...missingSubcategories];

    if (csvParsedData.length === 0) {
        showToast('Nenhum produto encontrado no CSV');
        return;
    }

    showCSVPreview(fileName, errorCount);
}

function parseCSVLine(line) {
    const result = [];
    let current = '';
    let inQuotes = false;

    for (let i = 0; i < line.length; i++) {
        const char = line[i];
        if (char === '"') {
            inQuotes = !inQuotes;
        } else if (char === ',' && !inQuotes) {
            result.push(current.trim());
            current = '';
        } else {
            current += char;
        }
    }
    result.push(current.trim());
    return result;
}

function parseCSVLineWithKeywords(line, kwColIndex) {
    const result = [];
    let current = '';
    let inQuotes = false;

    for (let i = 0; i < line.length; i++) {
        const char = line[i];
        if (char === '"') {
            inQuotes = !inQuotes;
        } else if (char === ',' && !inQuotes) {
            if (result.length === kwColIndex) {
                result.push(line.substring(i + 1).trim());
                return result;
            }
            result.push(current.trim());
            current = '';
        } else {
            current += char;
        }
    }
    result.push(current.trim());
    return result;
}

function showCSVPreview(fileName, errorCount) {
    csvStep1.style.display = 'none';
    csvStep2.style.display = '';

    document.getElementById('csvFileName').textContent = fileName;
    document.getElementById('csvRowCount').textContent = `${csvParsedData.length} registo(s)`;

    const unchangedCount = csvParsedData.filter(r => r.isUnchanged).length;
    const updateCount = csvParsedData.filter(r => r.isUpdate && !r.isUnchanged).length;
    const newCount = csvParsedData.filter(r => !r.isUpdate && r.errors.length === 0).length;

    const statusEl = document.getElementById('csvPreviewStatus');
    let statusHTML = '';
    if (errorCount > 0) {
        statusHTML += `<span class="csv-status-badge error"><i class="fas fa-exclamation-circle"></i> ${errorCount} erro(s)</span>`;
    }
    if (updateCount > 0) {
        statusHTML += `<span class="csv-status-badge" style="background:rgba(0,153,204,0.1);color:#0099cc;"><i class="fas fa-sync-alt"></i> ${updateCount} atualizar</span>`;
    }
    if (unchangedCount > 0) {
        statusHTML += `<span class="csv-status-badge" style="background:rgba(160,160,180,0.1);color:#a0a0b4;"><i class="fas fa-minus-circle"></i> ${unchangedCount} existente(s)</span>`;
    }
    if (newCount > 0) {
        statusHTML += `<span class="csv-status-badge success"><i class="fas fa-plus-circle"></i> ${newCount} novo(s)</span>`;
    }
    if (!statusHTML) {
        statusHTML = `<span class="csv-status-badge success"><i class="fas fa-check-circle"></i> Sem erros</span>`;
    }
    if (csvMissingCategories.length > 0) {
        statusHTML += `<span class="csv-status-badge error" style="background:rgba(255,165,2,0.1);color:#ffa502;"><i class="fas fa-exclamation-triangle"></i> ${csvMissingCategories.length} categoria(s) não cadastrada(s)</span>`;
    }
    if (csvMissingSubcategories.length > 0) {
        statusHTML += `<span class="csv-status-badge error" style="background:rgba(255,165,2,0.1);color:#ffa502;"><i class="fas fa-exclamation-triangle"></i> ${csvMissingSubcategories.length} sub-categoria(s) não cadastrada(s)</span>`;
    }
    statusEl.innerHTML = statusHTML;

    const tbody = document.getElementById('csvPreviewBody');
    const previewRows = [...csvParsedData].sort((a, b) => {
        const ea = a.errors && a.errors.length ? 0 : 1;
        const eb = b.errors && b.errors.length ? 0 : 1;
        if (ea !== eb) return ea - eb;
        return (a.line || 0) - (b.line || 0);
    });
    tbody.innerHTML = previewRows.map(row => {
        const hasError = row.errors.length > 0;
        const hasChanges = row.changes && row.changes.length > 0;
        const isUnchanged = row.isUnchanged;
        const rowClass = hasError ? 'row-error' : (hasChanges ? 'row-update' : (isUnchanged ? 'row-unchanged' : 'row-valid'));

        let statusText = '';
        let statusClass = '';
        if (hasError) {
            statusText = row.errors.join(', ');
            statusClass = 'err';
        } else if (hasChanges) {
            statusText = row.changes.join(', ');
            statusClass = 'update';
        } else if (isUnchanged) {
            statusText = 'Produto Existente';
            statusClass = 'unchanged';
        } else {
            statusText = 'Novo';
            statusClass = 'ok';
        }

        let badge = '';
        if (isUnchanged) {
            badge = '<span class="cat-badge-exists">existente</span>';
        } else if (row.isUpdate) {
            badge = '<span class="cat-badge-update">atualizar</span>';
        } else {
            badge = '<span class="cat-badge-new">novo</span>';
        }

        return `
        <tr class="${rowClass}">
            <td>${row.line}</td>
            <td>${escapeHtml4(row.codigo)}</td>
            <td>${escapeHtml4(row.nome)}</td>
            <td>${escapeHtml4(row.unidade)}</td>
            <td>${escapeHtml4(row.marca)}</td>
            <td>${escapeHtml4(row.categoria)}${row.warnings.some(w => w.includes('não cadastrada') && w.includes('Categoria')) ? ' <span class="cat-badge-warn">nova</span>' : ''}</td>
            <td>${row.subcategoria ? `${escapeHtml4(row.subcategoria)}${row.warnings.some(w => w.includes('Sub-Categoria não cadastrada')) ? ' <span class="cat-badge-warn">nova</span>' : ''}` : '<span style="color:var(--text-muted)">—</span>'}</td>
            <td>${row.preco}</td>
            <td>${row.estoque}</td>
            <td>${row.palavrasChave.length > 0 ? row.palavrasChave.join(', ') : '<span style="color:var(--text-muted)">—</span>'}</td>
            <td>${badge}</td>
            <td><span class="row-status ${statusClass}">${statusText}</span></td>
        </tr>`;
    }).join('');

    const confirmBtn = document.getElementById('csvConfirmImport');
    confirmBtn.disabled = errorCount > 0;
}

document.getElementById('csvBack').addEventListener('click', () => {
    csvStep1.style.display = '';
    csvStep2.style.display = 'none';
    const csvFileInput = document.getElementById('csvFileInput');
    if (csvFileInput) csvFileInput.value = '';
});

document.getElementById('csvConfirmImport').addEventListener('click', async () => {
  const btn = document.getElementById('csvConfirmImport');
  if (btn) { btn.disabled = true; btn.dataset.loading = '1'; }
  try {
    const validRows = csvParsedData.filter(r => r.errors.length === 0);
    if (validRows.length === 0) {
        showToast('Nenhum registo válido para importar');
        return;
    }

    if (csvMissingCategories.length > 0) {
        let cats = getCategories();
        for (const name of csvMissingCategories) {
            if (!cats.some(c => c.nome.toLowerCase() === name.toLowerCase())) {
                try {
const { data } = await adminDb
                .from(SUPABASE_CATEGORIES_TABLE)
                .insert({ nome: name })
                .select();
                    if (data && data[0]) cats.push(data[0]);
                } catch(e) { console.error('Erro ao criar categoria:', e); }
            }
        }
        _categoriesCache = cats;
        renderCategories();
        updateCategorySelects();
        showToast(`${csvMissingCategories.length} categoria(s) criada(s) automaticamente!`);
    }

    if (csvMissingSubcategories.length > 0) {
        let subs = getSubcategories();
        const existingKeys = new Set(subs.map(s => `${(s.categoria || '').toLowerCase()}|${s.nome.toLowerCase()}`));
        for (const key of csvMissingSubcategories) {
            const sep = key.indexOf('|');
            const catName = sep >= 0 ? key.slice(0, sep) : '';
            const subName = sep >= 0 ? key.slice(sep + 1) : key;
            if (subName && !existingKeys.has(`${catName.toLowerCase()}|${subName.toLowerCase()}`)) {
                try {
                    const { data } = await adminDb
                        .from(SUPABASE_SUBCATEGORIES_TABLE)
                        .insert({ nome: subName, categoria: catName })
                        .select();
                    if (data && data[0]) subs.push(data[0]);
                } catch(e) { console.error('Erro ao criar sub-categoria:', e); }
            }
        }
        _subcategoriesCache = subs;
        renderSubcategories();
        updateSubcategorySelects();
        showToast(`${csvMissingSubcategories.length} sub-categoria(s) criada(s) automaticamente!`);
    }

    const rowsToInsert = [];
    const rowsToUpdate = [];
    let addedCount = 0;
    let updatedCount = 0;
    const changeSummary = [];

    validRows.forEach((row) => {
        const existing = getProducts().find(p => p.codigo === row.codigo);

        if (existing) {
            if (row.isUnchanged) return;

            const fieldChanges = [];
            if (existing.nome !== row.nome) fieldChanges.push('Descrição');
            if (existing.marca !== row.marca) fieldChanges.push('Marca');
            if (existing.categoria !== row.categoria) fieldChanges.push('Categoria');
            if (existing.unidade !== row.unidade) fieldChanges.push('Unidade');
            if (existing.preco !== row.precoNum) fieldChanges.push('Preço');
            if (existing.estoque !== row.estoqueNum) fieldChanges.push('Estoque');

            const existingKW = (existing.palavraschave || existing.palavrasChave || []).sort().join(',');
            const newKW = row.palavrasChave.sort().join(',');
            if (existingKW !== newKW) fieldChanges.push('Palavras-chave');

            if (fieldChanges.length > 0) {
                updatedCount++;
                changeSummary.push({ codigo: row.codigo, nome: row.nome, fields: fieldChanges });
                rowsToUpdate.push({
                    id: existing.id,
                    data: {
                        nome: row.nome,
                        unidade: row.unidade,
                        marca: row.marca,
                        categoria: row.categoria,
                        subcategoria: row.subcategoria || '',
                        preco: row.precoNum,
                        estoque: row.estoqueNum,
                        palavraschave: [...row.palavrasChave]
                    }
                });
            }
        } else {
            rowsToInsert.push({
                codigo: row.codigo,
                nome: row.nome,
                unidade: row.unidade,
                marca: row.marca,
                categoria: row.categoria,
                subcategoria: row.subcategoria || '',
                preco: row.precoNum,
                estoque: row.estoqueNum,
                palavraschave: [...row.palavrasChave],
                visivel: true
            });
            addedCount++;
        }
    });

    if (rowsToInsert.length > 0) {
        const BATCH_SIZE = 50;
        for (let i = 0; i < rowsToInsert.length; i += BATCH_SIZE) {
            const batch = rowsToInsert.slice(i, i + BATCH_SIZE);
            const { error } = await adminDb(SUPABASE_PRODUCTS_TABLE).insert(batch);
            if (error) {
                console.error('Erro ao importar lote:', error);
                showToast(`Erro no lote ${Math.floor(i / BATCH_SIZE) + 1}: ${error.message}`);
                break;
            }
        }
    }
    for (const row of rowsToUpdate) {
        await adminDb(SUPABASE_PRODUCTS_TABLE).update(row.data).eq('id', row.id);
    }

    await loadProducts();
    renderProducts();
    closeCSVModal();

    if (addedCount === 0 && updatedCount === 0) {
        showToast('Nenhuma alteração — todos os produtos já existem no catálogo');
    } else {
        let msg = '';
        if (addedCount > 0) msg += `${addedCount} novo(s) adicionado(s)`;
        if (updatedCount > 0) msg += `${msg ? ', ' : ''}${updatedCount} atualizado(s)`;
        showToast(msg);

        if (changeSummary.length > 0) {
            setTimeout(() => {
                const detailMsg = changeSummary.map(c => `<strong>${escapeHtml4(c.codigo)}</strong> — ${escapeHtml4(c.fields.join(', '))}`).join('<br>');
                showToast(`Alterações:<br>${detailMsg}`, 6000);
            }, 500);
        }
    }
  } catch (err) {
    console.error('Erro na importação:', err);
    showToast('Erro ao importar: ' + (err && (err.message || err.error_description) || err), 6000);
  } finally {
    const btn = document.getElementById('csvConfirmImport');
    if (btn) { btn.disabled = false; btn.dataset.loading = ''; }
  }
});

document.getElementById('csvDownloadTemplate').addEventListener('click', () => {
    const headers = ['Código', 'Descrição', 'Unidade', 'Marca', 'Categoria', 'Sub-Categoria', 'Preço', 'Estoque', 'Palavras Chaves - (separar com virgula)'];
    const sheetData = [
        headers,
        ['P001', 'Furadeira Bosch GSB 20-2RE', 'UN', 'Bosch', 'Elétricas', 'Furadeiras', '489,90', '48', 'furadeira, bosch, elétrica, parafusar']
    ];

    for (let i = 0; i < 1499; i++) {
        sheetData.push(['', '', '', '', '', '', '', '', '']);
    }

    const ws = XLSX.utils.aoa_to_sheet(sheetData);

    for (let r = 1; r <= 1500; r++) {
        const addr = XLSX.utils.encode_cell({ r, c: 6 });
        if (ws[addr]) {
            ws[addr].t = 's';
            ws[addr].z = '@';
        }
    }

    ws['!cols'] = [
        { wch: 12 },
        { wch: 40 },
        { wch: 10 },
        { wch: 15 },
        { wch: 20 },
        { wch: 20 },
        { wch: 12 },
        { wch: 10 },
        { wch: 45 }
    ];

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Produtos');
    XLSX.writeFile(wb, 'template_produtos.xlsx');
});

// Initialize products on load
renderProducts();

// ===========================
// Product Search
// ===========================
let _searchDebounce = null;
document.getElementById('productSearch').addEventListener('input', (e) => {
    clearTimeout(_searchDebounce);
    _searchDebounce = setTimeout(() => {
        filterProducts(e.target.value.toLowerCase().trim());
    }, 200);
});

// ===========================
// Sync to Site — now reloads from Supabase
// ===========================
document.getElementById('btnSyncSite').addEventListener('click', async () => {
    await loadProducts();
    renderProducts();
    showToast(`${getProducts().length} produto(s) recarregado(s) do banco!`);
});

document.getElementById('btnSyncCat').addEventListener('click', async () => {
    await loadProducts();
    renderProducts();
    showToast(`${getProducts().length} produto(s) recarregado(s) do banco!`);
});

// ===========================
// Category Management
// ===========================
let _categoriesCache = [];

async function loadCategories() {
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
    _categoriesCache = all;
    return _categoriesCache;
}

function getCategories() {
    return _categoriesCache;
}

function getNextCategoryId() {
    const cats = getCategories();
    if (cats.length === 0) return 1;
    return Math.max(...cats.map(c => c.id)) + 1;
}

function countProductsByCategory(catName) {
    const products = getProducts();
    return products.filter(p => p.categoria === catName).length;
}

async function renderCategories() {
    if (!_productsLoaded) {
        try { await loadProducts(); } catch (e) { console.error('Erro ao carregar produtos para categorias:', e); }
    }
    const cats = [...getCategories()].sort((a, b) => (a.nome || '').localeCompare(b.nome || '', 'pt-BR'));
    const tbody = document.getElementById('categoryTableBody');
    const empty = document.getElementById('categoryListEmpty');
    const table = tbody.closest('.table-container').querySelector('.data-table');

    if (cats.length === 0) {
        tbody.innerHTML = '';
        table.style.display = 'none';
        empty.style.display = '';
        return;
    }

    table.style.display = '';
    empty.style.display = 'none';

    tbody.innerHTML = cats.map((c, i) => {
        const count = countProductsByCategory(c.nome);
        return `
        <tr data-id="${c.id}">
            <td style="color: var(--text-muted); font-size: 0.8rem;">${i + 1}</td>
            <td><span style="font-weight:500;">${escapeHtml4(c.nome)}</span></td>
            <td style="color: var(--text-muted); font-size: 0.85rem;">${count} produto${count !== 1 ? 's' : ''}</td>
            <td>
                <div style="display:flex; gap:6px;">
                    <button class="action-btn edit-btn" onclick="editCategory(${c.id})" title="Editar"><i class="fas fa-pen"></i></button>
                    <button class="action-btn delete-btn" onclick="deleteCategory(${c.id})" title="Excluir"><i class="fas fa-trash"></i></button>
                </div>
            </td>
        </tr>`;
    }).join('');
}

const categoryForm = document.getElementById('categoryForm');
const catIdInput = document.getElementById('catId');
const catFormTitle = document.getElementById('catFormTitle');
const catSubmitBtn = document.getElementById('catSubmitBtn');
const catCancelBtn = document.getElementById('catCancelBtn');

catCancelBtn.addEventListener('click', () => {
    categoryForm.reset();
    catIdInput.value = '';
    catFormTitle.textContent = 'Nova Categoria';
    catSubmitBtn.querySelector('span').textContent = 'Salvar';
    catCancelBtn.style.display = 'none';
});

categoryForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = document.getElementById('catName').value.trim();
    if (!name) return;

    const existingId = catIdInput.value;

    if (existingId) {
        const oldCat = getCategories().find(c => c.id === parseInt(existingId));
        const oldName = oldCat ? oldCat.nome : '';

        try {
            await adminDb
                .from(SUPABASE_CATEGORIES_TABLE)
                .update({ nome: name })
                .eq('id', parseInt(existingId));
        } catch(e) { console.error(e); }

        if (oldName && oldName !== name) {
            if (!_productsLoaded) await loadProducts();
            const products = getProducts().filter(p => p.categoria === oldName);
            for (const p of products) {
                await updateProductDB(p.id, { categoria: name });
            }
            await loadProducts();
            try {
                await adminDb(SUPABASE_SUBCATEGORIES_TABLE).update({ categoria: name }).eq('categoria', oldName);
            } catch(e) { console.error(e); }
            await loadSubcategories();
            renderSubcategories();
            updateSubcategorySelects();
        }

        showToast('Categoria atualizada!');
    } else {
        if (getCategories().some(c => c.nome.toLowerCase() === name.toLowerCase())) {
            showToast('Categoria já existe!');
            return;
        }

        try {
            const { data } = await db
                .from(SUPABASE_CATEGORIES_TABLE)
                .insert({ nome: name })
                .select();
            if (data && data[0]) _categoriesCache.push(data[0]);
        } catch(e) { console.error(e); }

        showToast('Categoria criada!');
    }

    await loadCategories();
    renderCategories();
    updateCategorySelects();
    categoryForm.reset();
    catIdInput.value = '';
    catFormTitle.textContent = 'Nova Categoria';
    catSubmitBtn.querySelector('span').textContent = 'Salvar';
    catCancelBtn.style.display = 'none';
});

window.editCategory = function(id) {
    const cats = getCategories();
    const cat = cats.find(c => c.id === id);
    if (!cat) return;

    catIdInput.value = cat.id;
    document.getElementById('catName').value = cat.nome;
    catFormTitle.textContent = 'Editar Categoria';
    catSubmitBtn.querySelector('span').textContent = 'Atualizar';
    catCancelBtn.style.display = '';
    document.getElementById('catName').focus();
};

window.deleteCategory = async function(id) {
    const cats = getCategories();
    const cat = cats.find(c => c.id === id);
    if (!cat) return;

    const count = countProductsByCategory(cat.nome);
    const msg = count > 0
        ? `"${cat.nome}" tem ${count} produto(s). Excluir vai desvincular os produtos. Continuar?`
        : `Excluir categoria "${cat.nome}"?`;

    if (!confirm(msg)) return;

    if (count > 0) {
        if (!_productsLoaded) await loadProducts();
        const products = getProducts().filter(p => p.categoria === cat.nome);
        for (const p of products) {
            await updateProductDB(p.id, { categoria: '' });
        }
        await loadProducts();
    }

    try {
        await adminDb(SUPABASE_CATEGORIES_TABLE).delete().eq('id', id);
    } catch(e) { console.error(e); }

    try {
        await adminDb(SUPABASE_SUBCATEGORIES_TABLE).delete().eq('categoria', cat.nome);
    } catch(e) { console.error(e); }

    await loadCategories();
    renderCategories();
    updateCategorySelects();
    await loadSubcategories();
    renderSubcategories();
    updateSubcategorySelects();
    showToast('Categoria excluída!');
};

function updateCategorySelects() {
    const cats = [...getCategories()].sort((a, b) => (a.nome || '').localeCompare(b.nome || '', 'pt-BR'));
    const selects = document.querySelectorAll('#prodCategoria, #prodCategoriaFilter');
    selects.forEach(sel => {
        const current = sel.value;
        const firstOption = sel.querySelector('option[value=""]');
        sel.innerHTML = '';
        if (firstOption) sel.appendChild(firstOption);
        cats.forEach(c => {
            const opt = document.createElement('option');
            opt.value = c.nome;
            opt.textContent = c.nome;
            sel.appendChild(opt);
        });
        sel.value = current;
    });
}

renderCategories();
updateCategorySelects();

// ===========================
// Sub-Category Management
// ===========================
let _subcategoriesCache = [];

async function loadSubcategories() {
    const PAGE_SIZE = 1000;
    let all = [];
    let from = 0;
    while (true) {
        const { data, error } = await db
            .from(SUPABASE_SUBCATEGORIES_TABLE)
            .select('id, nome, categoria')
            .order('id', { ascending: true })
            .range(from, from + PAGE_SIZE - 1);
        if (error) { console.error('Erro ao carregar sub-categorias:', error); break; }
        if (!data || data.length === 0) break;
        all = all.concat(data);
        if (data.length < PAGE_SIZE) break;
        from += PAGE_SIZE;
    }
    _subcategoriesCache = all;
    return _subcategoriesCache;
}

function getSubcategories() {
    return _subcategoriesCache;
}

function countProductsBySubcategory(sub) {
    const products = getProducts();
    return products.filter(p => p.subcategoria === sub.nome && p.categoria === sub.categoria).length;
}

function renderSubcategories() {
    const subs = [...getSubcategories()].sort((a, b) => {
        const catCmp = (a.categoria || '').localeCompare(b.categoria || '', 'pt-BR');
        return catCmp !== 0 ? catCmp : (a.nome || '').localeCompare(b.nome || '', 'pt-BR');
    });
    const tbody = document.getElementById('subcategoryTableBody');
    const empty = document.getElementById('subcategoryListEmpty');
    const table = tbody.closest('.table-container').querySelector('.data-table');

    if (subs.length === 0) {
        tbody.innerHTML = '';
        table.style.display = 'none';
        empty.style.display = '';
        return;
    }

    table.style.display = '';
    empty.style.display = 'none';

    tbody.innerHTML = subs.map((s, i) => {
        const count = countProductsBySubcategory(s);
        return `
        <tr data-id="${s.id}">
            <td style="color: var(--text-muted); font-size: 0.8rem;">${i + 1}</td>
            <td><span style="font-weight:500;">${s.categoria || ''}</span></td>
            <td><span style="font-weight:500;">${escapeHtml4(s.nome)}</span></td>
            <td style="color: var(--text-muted); font-size: 0.85rem;">${count} produto${count !== 1 ? 's' : ''}</td>
            <td>
                <div style="display:flex; gap:6px;">
                    <button class="action-btn edit-btn" onclick="editSubcategory(${s.id})" title="Editar"><i class="fas fa-pen"></i></button>
                    <button class="action-btn delete-btn" onclick="deleteSubcategory(${s.id})" title="Excluir"><i class="fas fa-trash"></i></button>
                </div>
            </td>
        </tr>`;
    }).join('');
}

const subcategoryForm = document.getElementById('subcategoryForm');
const subcatIdInput = document.getElementById('subcatId');
const subcatFormTitle = document.getElementById('subcatFormTitle');
const subcatSubmitBtn = document.getElementById('subcatSubmitBtn');
const subcatCancelBtn = document.getElementById('subcatCancelBtn');

subcatCancelBtn.addEventListener('click', () => {
    subcategoryForm.reset();
    subcatIdInput.value = '';
    subcatFormTitle.textContent = 'Nova Sub-Categoria';
    subcatSubmitBtn.querySelector('span').textContent = 'Salvar';
    subcatCancelBtn.style.display = 'none';
});

subcategoryForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = document.getElementById('subcatName').value.trim();
    const catName = document.getElementById('subcatCategoria').value;
    if (!name || !catName) return;

    const existingId = subcatIdInput.value;

    if (existingId) {
        const oldSub = getSubcategories().find(s => s.id === parseInt(existingId));
        const oldName = oldSub ? oldSub.nome : '';
        const oldCat = oldSub ? oldSub.categoria : '';

        try {
            await db
                .from(SUPABASE_SUBCATEGORIES_TABLE)
                .update({ nome: name, categoria: catName })
                .eq('id', parseInt(existingId));
        } catch(e) { console.error(e); }

        if ((oldName && oldName !== name) || (oldCat && oldCat !== catName)) {
            if (!_productsLoaded) await loadProducts();
            const products = getProducts().filter(p => p.subcategoria === oldName && p.categoria === oldCat);
            for (const p of products) {
                await updateProductDB(p.id, { subcategoria: name });
            }
            await loadProducts();
        }

        showToast('Sub-categoria atualizada!');
    } else {
        if (getSubcategories().some(s => s.nome.toLowerCase() === name.toLowerCase() && s.categoria === catName)) {
            showToast('Sub-categoria já existe nesta categoria!');
            return;
        }

        try {
            const { data } = await adminDb
                .from(SUPABASE_SUBCATEGORIES_TABLE)
                .insert({ nome: name, categoria: catName })
                .select();
            if (data && data[0]) _subcategoriesCache.push(data[0]);
        } catch(e) { console.error(e); }

        showToast('Sub-categoria criada!');
    }

    await loadSubcategories();
    renderSubcategories();
    updateSubcategorySelects();
    subcategoryForm.reset();
    subcatIdInput.value = '';
    subcatFormTitle.textContent = 'Nova Sub-Categoria';
    subcatSubmitBtn.querySelector('span').textContent = 'Salvar';
    subcatCancelBtn.style.display = 'none';
});

window.editSubcategory = function(id) {
    const subs = getSubcategories();
    const sub = subs.find(s => s.id === id);
    if (!sub) return;

    subcatIdInput.value = sub.id;
    document.getElementById('subcatCategoria').value = sub.categoria;
    document.getElementById('subcatName').value = sub.nome;
    subcatFormTitle.textContent = 'Editar Sub-Categoria';
    subcatSubmitBtn.querySelector('span').textContent = 'Atualizar';
    subcatCancelBtn.style.display = '';
    document.getElementById('subcatName').focus();
};

window.deleteSubcategory = async function(id) {
    const subs = getSubcategories();
    const sub = subs.find(s => s.id === id);
    if (!sub) return;

    const count = countProductsBySubcategory(sub);
    const msg = count > 0
        ? `"${sub.nome}" tem ${count} produto(s). Excluir vai desvincular os produtos. Continuar?`
        : `Excluir sub-categoria "${sub.nome}"?`;

    if (!confirm(msg)) return;

    if (count > 0) {
        if (!_productsLoaded) await loadProducts();
        const products = getProducts().filter(p => p.subcategoria === sub.nome && p.categoria === sub.categoria);
        for (const p of products) {
            await updateProductDB(p.id, { subcategoria: '' });
        }
        await loadProducts();
    }

    try {
        await adminDb(SUPABASE_SUBCATEGORIES_TABLE).delete().eq('id', id);
    } catch(e) { console.error(e); }

    await loadSubcategories();
    renderSubcategories();
    updateSubcategorySelects();
    showToast('Sub-categoria excluída!');
};

function updateSubcategorySelects() {
    const cats = [...getCategories()].sort((a, b) => (a.nome || '').localeCompare(b.nome || '', 'pt-BR'));

    const subcatCatSel = document.getElementById('subcatCategoria');
    if (subcatCatSel) {
        const current = subcatCatSel.value;
        subcatCatSel.innerHTML = '<option value="">Selecione a categoria</option>' + cats.map(c => `<option value="${escapeHtml4(c.nome)}">${escapeHtml4(c.nome)}</option>`).join('');
        subcatCatSel.value = current;
    }

    const prodCat = document.getElementById('prodCategoria');
    const prodSub = document.getElementById('prodSubcategoria');
    if (prodSub) {
        const current = prodSub.value;
        const parentCat = prodCat ? prodCat.value : '';
        const subs = getSubcategories()
            .filter(s => !parentCat || s.categoria === parentCat)
            .sort((a, b) => (a.nome || '').localeCompare(b.nome || '', 'pt-BR'));
        prodSub.innerHTML = '<option value="">Nenhuma</option>' + subs.map(s => `<option value="${escapeHtml4(s.nome)}">${escapeHtml4(s.nome)}</option>`).join('');
        if (current && subs.some(s => s.nome === current)) {
            prodSub.value = current;
        }
    }
}

document.getElementById('btnSyncSubcat').addEventListener('click', async () => {
    await loadProducts();
    renderProducts();
    showToast(`${getProducts().length} produto(s) recarregado(s) do banco!`);
});

renderSubcategories();
updateSubcategorySelects();

// ===========================
// Category Warning in Product Form
// ===========================
const catSelect = document.getElementById('prodCategoria');
const catWarning = document.getElementById('categoryWarning');
const btnCreateInline = document.getElementById('btnCreateCategoryInline');

catSelect.addEventListener('change', () => {
    const val = catSelect.value;
    if (!val) {
        catWarning.style.display = 'none';
        updateSubcategorySelects();
        return;
    }
    const cats = getCategories();
    const exists = cats.some(c => c.nome.toLowerCase() === val.toLowerCase());
    catWarning.style.display = exists ? 'none' : 'flex';
    updateSubcategorySelects();
});

btnCreateInline.addEventListener('click', async () => {
    const name = catSelect.value.trim();
    if (!name) return;

    if (!getCategories().some(c => c.nome.toLowerCase() === name.toLowerCase())) {
        try {
            const { data } = await db
                .from(SUPABASE_CATEGORIES_TABLE)
                .insert({ nome: name })
                .select();
            if (data && data[0]) _categoriesCache.push(data[0]);
        } catch(e) { console.error(e); }
        renderCategories();
        updateCategorySelects();
        catSelect.value = name;
        catWarning.style.display = 'none';
        showToast(`Categoria "${name}" criada!`);
    }
});

// ===========================
// Delivery Configuration
// ===========================
const DELIVERY_STORAGE_KEY = 'cabral_delivery_config';

function getDeliveryConfig() {
    const data = localStorage.getItem(DELIVERY_STORAGE_KEY);
    if (data) return JSON.parse(data);
    return {
        pricePerKm: 0,
        minKm: 0,
        maxKm: 50,
        tiers: [],
        freeEnabled: false,
        freeThreshold: 0,
        freeMaxKm: 10
    };
}

function saveDeliveryConfig(cfg) {
    localStorage.setItem(DELIVERY_STORAGE_KEY, JSON.stringify(cfg));
}

function renderTiers() {
    const cfg = getDeliveryConfig();
    const container = document.getElementById('deliveryTiers');

    if (cfg.tiers.length === 0) {
        container.innerHTML = '<div style="text-align:center;color:var(--text-muted);font-size:0.82rem;padding:12px 0;">Nenhuma faixa configurada</div>';
        return;
    }

    container.innerHTML = cfg.tiers.map((t, i) => `
        <div class="tier-row">
            <input type="number" step="1" min="0" value="${t.from}" placeholder="De (km)" data-idx="${i}" data-field="from">
            <span class="tier-sep">até</span>
            <input type="number" step="1" min="0" value="${t.to}" placeholder="Até (km)" data-idx="${i}" data-field="to">
            <div class="input-prefix" style="flex:1;">
                <span>R$</span>
                <input type="number" step="0.01" min="0" value="${t.price}" placeholder="0,00" data-idx="${i}" data-field="price">
            </div>
            <button class="btn-remove-tier" onclick="removeTier(${i})"><i class="fas fa-trash"></i></button>
        </div>
    `).join('');
}

window.removeTier = function(idx) {
    const cfg = getDeliveryConfig();
    cfg.tiers.splice(idx, 1);
    saveDeliveryConfig(cfg);
    renderTiers();
};

document.getElementById('btnAddTier').addEventListener('click', () => {
    const cfg = getDeliveryConfig();
    const lastTier = cfg.tiers[cfg.tiers.length - 1];
    cfg.tiers.push({ from: lastTier ? lastTier.to : 0, to: lastTier ? lastTier.to + 10 : 10, price: 0 });
    saveDeliveryConfig(cfg);
    renderTiers();
});

function loadDeliveryConfig() {
    const cfg = getDeliveryConfig();
    document.getElementById('deliveryPricePerKm').value = cfg.pricePerKm || '';
    document.getElementById('deliveryMinKm').value = cfg.minKm || '';
    document.getElementById('deliveryMaxKm').value = cfg.maxKm || '';
    document.getElementById('deliveryFreeEnabled').checked = cfg.freeEnabled;
    document.getElementById('deliveryFreeThreshold').value = cfg.freeThreshold || '';
    document.getElementById('deliveryFreeMaxKm').value = cfg.freeMaxKm || '';
    renderTiers();
}

document.getElementById('btnSaveDelivery').addEventListener('click', () => {
    const cfg = {
        pricePerKm: parseFloat(document.getElementById('deliveryPricePerKm').value) || 0,
        minKm: parseInt(document.getElementById('deliveryMinKm').value) || 0,
        maxKm: parseInt(document.getElementById('deliveryMaxKm').value) || 50,
        tiers: [],
        freeEnabled: document.getElementById('deliveryFreeEnabled').checked,
        freeThreshold: parseFloat(document.getElementById('deliveryFreeThreshold').value) || 0,
        freeMaxKm: parseInt(document.getElementById('deliveryFreeMaxKm').value) || 10
    };

    document.querySelectorAll('#deliveryTiers .tier-row').forEach(row => {
        const from = parseInt(row.querySelector('[data-field="from"]').value) || 0;
        const to = parseInt(row.querySelector('[data-field="to"]').value) || 0;
        const price = parseFloat(row.querySelector('[data-field="price"]').value) || 0;
        cfg.tiers.push({ from, to, price });
    });

    saveDeliveryConfig(cfg);
    showToast('Configuração de entregas salva!');
});

document.getElementById('btnSimulate').addEventListener('click', () => {
    const km = parseFloat(document.getElementById('simKm').value) || 0;
    const value = parseFloat(document.getElementById('simValue').value) || 0;
    const cfg = getDeliveryConfig();
    const result = document.getElementById('simResult');
    const resultValue = document.getElementById('simResultValue');
    const resultDetail = document.getElementById('simResultDetail');

    if (km <= 0) {
        showToast('Informe a distância em km');
        return;
    }

    if (cfg.freeEnabled && value >= cfg.freeThreshold && km <= cfg.freeMaxKm) {
        result.style.display = '';
        resultValue.textContent = 'R$ 0,00 (Grátis)';
        resultDetail.textContent = `Pedido acima de R$ ${cfg.freeThreshold.toFixed(2)} e distância até ${cfg.freeMaxKm} km`;
        return;
    }

    let fee = 0;
    let matchedTier = null;

    for (const tier of cfg.tiers) {
        if (km >= tier.from && km <= tier.to) {
            fee = tier.price;
            matchedTier = tier;
            break;
        }
    }

    if (!matchedTier) {
        fee = km * cfg.pricePerKm;
    }

    result.style.display = '';
    resultValue.textContent = `R$ ${fee.toFixed(2)}`;
    resultDetail.textContent = matchedTier
        ? `Faixa: ${matchedTier.from}–${matchedTier.to} km = R$ ${matchedTier.price.toFixed(2)}`
        : `${km} km × R$ ${cfg.pricePerKm.toFixed(2)}/km`;
});

loadDeliveryConfig();

// ===========================
// Coupon Management
// ===========================
const COUPONS_STORAGE_KEY = 'cabral_coupons';
let _couponsCache = null;

function getCoupons() {
    if (_couponsCache) return _couponsCache;
    const data = localStorage.getItem(COUPONS_STORAGE_KEY);
    if (data) return JSON.parse(data);
    return [];
}

function writeCouponsLocal(coupons) {
    _couponsCache = coupons;
    localStorage.setItem(COUPONS_STORAGE_KEY, JSON.stringify(coupons));
}

function toDbCoupon(c) {
    return {
        id: c.id,
        code: c.code,
        descricao: c.desc,
        type: c.type,
        value: c.value || 0,
        expiry: c.expiry || null,
        active: c.active,
        min_purchase: c.minPurchase || 0,
        max_uses: c.maxUses || 0,
        current_uses: c.currentUses || 0
    };
}

function fromDbCoupon(r) {
    return {
        id: r.id,
        code: r.code,
        desc: r.descricao,
        type: r.type,
        value: Number(r.value) || 0,
        minPurchase: Number(r.min_purchase) || 0,
        expiry: r.expiry,
        maxUses: Number(r.max_uses) || 0,
        currentUses: Number(r.current_uses) || 0,
        active: r.active
    };
}

async function loadCoupons() {
    try {
        const { data, error } = await adminDb
            .from(SUPABASE_COUPONS_TABLE)
            .select('*')
            .order('id', { ascending: true });
        if (error) throw error;
        const coupons = (data || []).map(fromDbCoupon);
        writeCouponsLocal(coupons);
        return coupons;
    } catch (e) {
        console.error('Erro ao carregar cupons do Supabase:', e);
        return getCoupons();
    }
}

async function saveCoupons(coupons) {
    writeCouponsLocal(coupons);
    try {
        const rows = coupons.map(toDbCoupon);
        const { error } = await adminDb(SUPABASE_COUPONS_TABLE).upsert(rows, { onConflict: 'id' });
        if (error) throw error;
        return true;
    } catch (e) {
        console.error('Erro ao salvar cupons no Supabase:', e);
        return false;
    }
}

async function deleteCouponDB(id) {
    const { error } = await adminDb(SUPABASE_COUPONS_TABLE).delete().eq('id', id);
    if (error) throw error;
}

function getNextCouponId() {
    const coupons = getCoupons();
    return coupons.length > 0 ? Math.max(...coupons.map(c => c.id)) + 1 : 1;
}

function renderCoupons() {
    const coupons = getCoupons();
    const tbody = document.getElementById('couponTableBody');
    const empty = document.getElementById('couponListEmpty');
    const table = tbody.closest('.table-container').querySelector('.data-table');

    if (coupons.length === 0) {
        tbody.innerHTML = '';
        table.style.display = 'none';
        empty.style.display = '';
        return;
    }

    table.style.display = '';
    empty.style.display = 'none';

    tbody.innerHTML = coupons.map((c, i) => {
        const discount = c.type === 'percent' ? `${c.value}%` : `R$ ${c.value.toFixed(2)}`;
        const expiry = c.expiry ? new Date(c.expiry + 'T23:59:59').toLocaleDateString('pt-BR') : 'Sem validade';
        const uses = c.maxUses > 0 ? `${c.currentUses}/${c.maxUses}` : `${c.currentUses}/∞`;
        const status = c.active
            ? '<span class="coupon-status-active"><i class="fas fa-circle-check"></i> Ativo</span>'
            : '<span class="coupon-status-inactive"><i class="fas fa-circle-xmark"></i> Inativo</span>';

        return `
        <tr>
            <td style="color:var(--text-muted);font-size:0.8rem;">${i + 1}</td>
            <td><span style="font-weight:600;font-family:'Rajdhani',sans-serif;letter-spacing:0.5px;color:var(--accent);">${c.code}</span></td>
            <td style="color:var(--text-secondary);font-size:0.85rem;">${c.desc || '—'}</td>
            <td><span style="font-weight:600;">${discount}</span></td>
            <td style="font-size:0.85rem;">${c.minPurchase > 0 ? `R$ ${c.minPurchase.toFixed(2)}` : '—'}</td>
            <td style="font-size:0.85rem;">${expiry}</td>
            <td style="font-size:0.85rem;">${uses}</td>
            <td>${status}</td>
            <td>
                <div style="display:flex;gap:6px;">
                    <button class="action-btn edit-btn" onclick="editCoupon(${c.id})" title="Editar"><i class="fas fa-pen"></i></button>
                    <button class="action-btn delete-btn" onclick="deleteCoupon(${c.id})" title="Excluir"><i class="fas fa-trash"></i></button>
                </div>
            </td>
        </tr>`;
    }).join('');
}

const couponFormCard = document.getElementById('couponFormCard');
const couponForm = document.getElementById('couponForm');
const couponFormTitle = document.getElementById('couponFormTitle');
const couponSubmitLabel = document.getElementById('couponSubmitLabel');
const couponIdInput = document.getElementById('couponId');
const couponValuePrefix = document.getElementById('couponValuePrefix');
const couponTypeSelect = document.getElementById('couponType');

couponTypeSelect.addEventListener('change', () => {
    couponValuePrefix.textContent = couponTypeSelect.value === 'percent' ? '%' : 'R$';
});

document.getElementById('btnNewCoupon').addEventListener('click', () => {
    couponForm.reset();
    couponIdInput.value = '';
    couponFormTitle.textContent = 'Novo Cupom';
    couponSubmitLabel.textContent = 'Salvar';
    couponTypeSelect.dispatchEvent(new Event('change'));
    document.getElementById('couponActive').checked = true;
    couponFormCard.classList.remove('hidden');
    couponFormCard.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
});

document.getElementById('btnCancelCoupon').addEventListener('click', () => {
    couponFormCard.classList.add('hidden');
    couponForm.reset();
});

couponForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const coupons = getCoupons();
    const id = couponIdInput.value ? parseInt(couponIdInput.value) : null;
    const code = document.getElementById('couponCode').value.trim().toUpperCase();

    if (coupons.some(c => c.code === code && c.id !== id)) {
        showToast('Já existe um cupom com este código');
        return;
    }

    const coupon = {
        id: id || getNextCouponId(),
        code,
        desc: document.getElementById('couponDesc').value.trim(),
        type: couponTypeSelect.value,
        value: parseFloat(document.getElementById('couponValue').value) || 0,
        minPurchase: parseFloat(document.getElementById('couponMinPurchase').value) || 0,
        expiry: document.getElementById('couponExpiry').value,
        maxUses: parseInt(document.getElementById('couponMaxUses').value) || 0,
        currentUses: id ? (coupons.find(c => c.id === id)?.currentUses || 0) : 0,
        active: document.getElementById('couponActive').checked
    };

    if (id) {
        const idx = coupons.findIndex(c => c.id === id);
        if (idx !== -1) coupons[idx] = coupon;
    } else {
        coupons.push(coupon);
    }

    await saveCoupons(coupons);
    renderCoupons();
    couponFormCard.classList.add('hidden');
    couponForm.reset();
    showToast(id ? 'Cupom atualizado!' : 'Cupom criado!');
});

window.editCoupon = function(id) {
    const coupons = getCoupons();
    const c = coupons.find(c => c.id === id);
    if (!c) return;

    couponIdInput.value = c.id;
    document.getElementById('couponCode').value = c.code;
    document.getElementById('couponDesc').value = c.desc || '';
    couponTypeSelect.value = c.type;
    couponTypeSelect.dispatchEvent(new Event('change'));
    document.getElementById('couponValue').value = c.value;
    document.getElementById('couponMinPurchase').value = c.minPurchase || '';
    document.getElementById('couponExpiry').value = c.expiry || '';
    document.getElementById('couponMaxUses').value = c.maxUses || '';
    document.getElementById('couponActive').checked = c.active;

    couponFormTitle.textContent = 'Editar Cupom';
    couponSubmitLabel.textContent = 'Atualizar';
    couponFormCard.classList.remove('hidden');
    couponFormCard.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
};

window.deleteCoupon = async function(id) {
    if (!confirm('Excluir este cupom?')) return;
    try {
        await deleteCouponDB(id);
    } catch (e) {
        console.error('Erro ao excluir cupom no Supabase:', e);
        showToast('Erro ao excluir cupom');
        return;
    }
    const coupons = getCoupons().filter(c => c.id !== id);
    writeCouponsLocal(coupons);
    renderCoupons();
    showToast('Cupom excluído');
};

renderCoupons();
(async () => {
    await loadCoupons();
    renderCoupons();
})();

// ===========================
// Configurações / Settings
// ===========================
const SETTINGS_STORAGE_KEY = 'cabral_settings';

function getSettings() {
    const data = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (data) return JSON.parse(data);
    return {
        store: {
            name: 'Cabral Ferramentas',
            address: '',
            cnpj: '',
            phone: '',
            email: '',
            instagram: '',
            user: 'admin',
            pass: ''
        },
        hours: {
            seg: { ini: '08:00', fim: '18:00', on: true },
            ter: { ini: '08:00', fim: '18:00', on: true },
            qua: { ini: '08:00', fim: '18:00', on: true },
            qui: { ini: '08:00', fim: '18:00', on: true },
            sex: { ini: '08:00', fim: '18:00', on: true },
            sab: { ini: '08:00', fim: '13:00', on: true },
            dom: { ini: '08:00', fim: '18:00', on: false }
        },
        whatsapp: { code: '55', number: '' },
        ai: {
            greeting: 'Olá! 👋 Sou o assistente virtual da Cabral Ferramentas.',
            quickHelp: 'Como posso te ajudar hoje? Você pode me perguntar sobre:\n• Qual produto ideal para seu projeto\n• Comparação entre marcas e modelos\n• Disponibilidade e preços\n• Dicas técnicas de uso',
            defaultReply: 'Obrigado pela sua pergunta! Vou conectar você com um especialista pelo WhatsApp.',
            bye: 'Obrigado por visitar a Cabral Ferramentas! Até mais! 👋',
            theme: {
                chatBg: '#1a1a2e',
                msgAIBg: '#16213e',
                msgUserBg: '#0f3460',
                fontColor: '#e0e0e0',
                accent: '#0099cc',
                headerBg: '#0f3460'
            }
        },
        siteTheme: {
            accent: '#0099cc',
            bg: '#0a0a0a',
            fontColor: '#ffffff'
        }
    };
}

function saveSettings(cfg) {
    localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(cfg));
}

function loadSettings() {
    const cfg = getSettings();
    const s = cfg.store;
    document.getElementById('cfgStoreName').value = s.name || '';
    document.getElementById('cfgStoreAddress').value = s.address || '';
    document.getElementById('cfgStoreCNPJ').value = s.cnpj || '';
    document.getElementById('cfgStorePhone').value = s.phone || '';
    document.getElementById('cfgStoreEmail').value = s.email || '';
    document.getElementById('cfgStoreInstagram').value = s.instagram || '';
    document.getElementById('cfgStoreUser').value = s.user || '';
    document.getElementById('cfgStorePass').value = s.pass || '';

    const days = ['seg','ter','qua','qui','sex','sab','dom'];
    days.forEach(d => {
        const h = cfg.hours[d] || {};
        const iniInput = document.getElementById('cfgHora' + d.charAt(0).toUpperCase() + d.slice(1) + 'Ini');
        const fimInput = document.getElementById('cfgHora' + d.charAt(0).toUpperCase() + d.slice(1) + 'Fim');
        const toggle = document.querySelector(`[data-day="${d}"]`);
        if (iniInput && h.ini) iniInput.value = h.ini;
        if (fimInput && h.fim) fimInput.value = h.fim;
        if (toggle) toggle.checked = h.on !== false;
        if (iniInput) iniInput.disabled = !h.on;
        if (fimInput) fimInput.disabled = !h.on;
    });

    document.getElementById('cfgWppCode').value = cfg.whatsapp.code || '55';
    document.getElementById('cfgWppNumber').value = cfg.whatsapp.number || '';
    updateWhatsAppPreview();

    const ai = cfg.ai;
    document.getElementById('cfgAIGreeting').value = ai.greeting || '';
    document.getElementById('cfgAIQuickHelp').value = ai.quickHelp || '';
    document.getElementById('cfgAIDefault').value = ai.defaultReply || '';
    document.getElementById('cfgAIBye').value = ai.bye || '';

    const t = ai.theme;
    setThemeInput('cfgChatBg', 'cfgChatBgHex', t.chatBg);
    setThemeInput('cfgMsgAIBg', 'cfgMsgAIBgHex', t.msgAIBg);
    setThemeInput('cfgMsgUserBg', 'cfgMsgUserBgHex', t.msgUserBg);
    setThemeInput('cfgChatFontColor', 'cfgChatFontColorHex', t.fontColor);
    setThemeInput('cfgChatAccent', 'cfgChatAccentHex', t.accent);
    setThemeInput('cfgChatHeader', 'cfgChatHeaderHex', t.headerBg);
    updatePreview();
}

function setThemeInput(colorId, hexId, val) {
    const colorEl = document.getElementById(colorId);
    const hexEl = document.getElementById(hexId);
    if (colorEl) colorEl.value = val || '#000000';
    if (hexEl) hexEl.value = val || '#000000';
}

function updateWhatsAppPreview() {
    const code = document.getElementById('cfgWppCode').value || '55';
    const num = document.getElementById('cfgWppNumber').value || '00000000000';
    document.getElementById('whatsappLinkPreview').textContent = `https://wa.me/${code}${num}`;
}

document.getElementById('cfgWppNumber').addEventListener('input', updateWhatsAppPreview);
document.getElementById('cfgWppCode').addEventListener('input', updateWhatsAppPreview);

// Hours day toggles
document.querySelectorAll('.hours-row .toggle-switch input').forEach(toggle => {
    toggle.addEventListener('change', () => {
        const day = toggle.dataset.day;
        const row = toggle.closest('.hours-row');
        const ini = row.querySelector('input[type="time"]:first-of-type');
        const fim = row.querySelector('input[type="time"]:last-of-type');
        ini.disabled = !toggle.checked;
        fim.disabled = !toggle.checked;
    });
});

// Save Store
document.getElementById('btnSaveStore').addEventListener('click', () => {
    const cfg = getSettings();
    cfg.store = {
        name: document.getElementById('cfgStoreName').value.trim(),
        address: document.getElementById('cfgStoreAddress').value.trim(),
        cnpj: document.getElementById('cfgStoreCNPJ').value.trim(),
        phone: document.getElementById('cfgStorePhone').value.trim(),
        email: document.getElementById('cfgStoreEmail').value.trim(),
        instagram: document.getElementById('cfgStoreInstagram').value.trim(),
        user: document.getElementById('cfgStoreUser').value.trim(),
        pass: document.getElementById('cfgStorePass').value
    };

    const days = ['seg','ter','qua','qui','sex','sab','dom'];
    days.forEach(d => {
        const iniEl = document.getElementById('cfgHora' + d.charAt(0).toUpperCase() + d.slice(1) + 'Ini');
        const fimEl = document.getElementById('cfgHora' + d.charAt(0).toUpperCase() + d.slice(1) + 'Fim');
        const toggle = document.querySelector(`[data-day="${d}"]`);
        cfg.hours[d] = {
            ini: iniEl ? iniEl.value : '08:00',
            fim: fimEl ? fimEl.value : '18:00',
            on: toggle ? toggle.checked : true
        };
    });

    saveSettings(cfg);
    showToast('Dados da loja salvos!');
});

// Save WhatsApp
document.getElementById('btnSaveWhatsApp').addEventListener('click', () => {
    const cfg = getSettings();
    cfg.whatsapp = {
        code: document.getElementById('cfgWppCode').value.trim(),
        number: document.getElementById('cfgWppNumber').value.trim()
    };
    saveSettings(cfg);

    const fullNumber = cfg.whatsapp.code + cfg.whatsapp.number;
    localStorage.setItem('cabral_whatsapp_number', fullNumber);

    showToast('WhatsApp configurado!');
});

// AI Tabs
document.querySelectorAll('.ai-tab').forEach(tab => {
    tab.addEventListener('click', () => {
        document.querySelectorAll('.ai-tab').forEach(t => t.classList.remove('active'));
        document.querySelectorAll('.ai-tab-panel').forEach(p => p.classList.add('hidden'));
        tab.classList.add('active');
        document.getElementById(tab.dataset.tab).classList.remove('hidden');
    });
});

// Theme preview update
function updatePreview() {
    const chatBg = document.getElementById('cfgChatBg').value;
    const msgAI = document.getElementById('cfgMsgAIBg').value;
    const msgUser = document.getElementById('cfgMsgUserBg').value;
    const font = document.getElementById('cfgChatFontColor').value;
    const accent = document.getElementById('cfgChatAccent').value;
    const header = document.getElementById('cfgChatHeader').value;

    document.getElementById('previewHeader').style.background = header;
    document.getElementById('previewBody').style.background = chatBg;
    document.querySelectorAll('.theme-preview-msg.ai .theme-preview-text').forEach(el => el.style.background = msgAI);
    document.querySelectorAll('.theme-preview-msg.user .theme-preview-text').forEach(el => el.style.background = msgUser);
    document.querySelectorAll('.theme-preview-text').forEach(el => el.style.color = font);
    document.getElementById('previewSend').style.color = accent;
    document.querySelector('.theme-preview-msg.ai .theme-preview-avatar').style.background = accent + '26';
    document.querySelector('.theme-preview-msg.ai .theme-preview-avatar').style.color = accent;
}

// Sync color picker <-> hex input
function syncColorInputs(colorId, hexId) {
    const colorEl = document.getElementById(colorId);
    const hexEl = document.getElementById(hexId);
    if (!colorEl || !hexEl) return;

    colorEl.addEventListener('input', () => {
        hexEl.value = colorEl.value;
        updatePreview();
    });
    hexEl.addEventListener('input', () => {
        if (/^#[0-9a-f]{6}$/i.test(hexEl.value)) {
            colorEl.value = hexEl.value;
            updatePreview();
        }
    });
}

['cfgChatBg','cfgMsgAIBg','cfgMsgUserBg','cfgChatFontColor','cfgChatAccent','cfgChatHeader'].forEach(id => {
    syncColorInputs(id, id + 'Hex');
});

// Save AI Settings
document.getElementById('btnSaveAI').addEventListener('click', () => {
    const cfg = getSettings();
    cfg.ai.greeting = document.getElementById('cfgAIGreeting').value.trim();
    cfg.ai.quickHelp = document.getElementById('cfgAIQuickHelp').value.trim();
    cfg.ai.defaultReply = document.getElementById('cfgAIDefault').value.trim();
    cfg.ai.bye = document.getElementById('cfgAIBye').value.trim();
    cfg.ai.theme = {
        chatBg: document.getElementById('cfgChatBg').value,
        msgAIBg: document.getElementById('cfgMsgAIBg').value,
        msgUserBg: document.getElementById('cfgMsgUserBg').value,
        fontColor: document.getElementById('cfgChatFontColor').value,
        accent: document.getElementById('cfgChatAccent').value,
        headerBg: document.getElementById('cfgChatHeader').value
    };
    saveSettings(cfg);

    localStorage.setItem('cabral_ai_responses', JSON.stringify({
        greeting: cfg.ai.greeting,
        quickHelp: cfg.ai.quickHelp,
        defaultReply: cfg.ai.defaultReply,
        bye: cfg.ai.bye
    }));
    localStorage.setItem('cabral_ai_theme', JSON.stringify(cfg.ai.theme));

    showToast('Assistente IA configurado!');
});

// Reset theme
document.getElementById('btnResetTheme').addEventListener('click', () => {
    const defaults = {
        chatBg: '#1a1a2e', msgAIBg: '#16213e', msgUserBg: '#0f3460',
        fontColor: '#e0e0e0', accent: '#0099cc', headerBg: '#0f3460'
    };
    setThemeInput('cfgChatBg', 'cfgChatBgHex', defaults.chatBg);
    setThemeInput('cfgMsgAIBg', 'cfgMsgAIBgHex', defaults.msgAIBg);
    setThemeInput('cfgMsgUserBg', 'cfgMsgUserBgHex', defaults.msgUserBg);
    setThemeInput('cfgChatFontColor', 'cfgChatFontColorHex', defaults.fontColor);
    setThemeInput('cfgChatAccent', 'cfgChatAccentHex', defaults.accent);
    setThemeInput('cfgChatHeader', 'cfgChatHeaderHex', defaults.headerBg);
    updatePreview();
    showToast('Cores restauradas ao padrao');
});

loadSettings();

document.getElementById('btnMigrateImages').addEventListener('click', async () => {
    if (!confirm('Isto vai transferir as imagens (base64 + Supabase Storage) para o Cloudflare R2.\n\nContinuar?')) return;
    await migrateImagesToR2();
});

// ===========================
// Client Classification
// ===========================
function classifyClient(quotes) {
    const now = new Date();
    const totalQuotes = quotes.length;
    const lastQuote = quotes.reduce((a, b) => saleDate(a) > saleDate(b) ? a : b);
    const lastDate = saleDate(lastQuote);
    const daysSinceLast = Math.floor((now - lastDate) / 86400000);
    const thisMonth = quotes.filter(q => {
        const d = saleDate(q);
        return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    });

    if (thisMonth.length > 10) return { label: 'VIP', color: '#7b3fbf', bg: 'rgba(138,43,226,0.15)' };
    if (totalQuotes <= 1) return { label: 'Novo', color: '#0099cc', bg: 'rgba(0,153,204,0.1)' };
    if (daysSinceLast > 90) return { label: 'Inativo', color: '#ff4757', bg: 'rgba(255,71,87,0.1)' };
    if (daysSinceLast > 30) return { label: 'Atenção', color: '#ffa502', bg: 'rgba(255,165,2,0.1)' };
    return { label: 'Ativo', color: '#2ed573', bg: 'rgba(46,213,115,0.1)' };
}

function generateClientCode(telefone) {
    const digits = (telefone || '').replace(/\D/g, '');
    const hash = digits.split('').reduce((sum, d) => sum + parseInt(d), 0);
    const suffix = digits.slice(-4).padStart(4, '0');
    const code = (hash * 7 + parseInt(suffix.slice(0, 2)) * 3) % 9999;
    return 'C-' + String(code).padStart(4, '0');
}

function getClients() {
    const quotes = getQuotes();
    const clientMap = {};
    quotes.forEach(q => {
        const key = q.nome_cliente + '|' + q.telefone;
        if (!clientMap[key]) {
            clientMap[key] = { nome: q.nome_cliente, telefone: q.telefone, quotes: [], totalSpent: 0 };
        }
        clientMap[key].quotes.push(q);
        clientMap[key].totalSpent += Number(q.total) || 0;
    });
    return Object.values(clientMap).map(c => {
        const cls = classifyClient(c.quotes);
        const lastQuote = c.quotes.reduce((a, b) => saleDate(a) > saleDate(b) ? a : b);
        const lastDate = saleDate(lastQuote);
        const firstQuote = c.quotes.reduce((a, b) => saleDate(a) < saleDate(b) ? a : b);
        return {
            ...c,
            code: generateClientCode(c.telefone),
            classification: cls,
            lastPurchase: lastDate.toLocaleDateString('pt-BR'),
            quoteCount: c.quotes.length,
            firstQuoteDate: saleDate(firstQuote)
        };
    }).sort((a, b) => a.firstQuoteDate - b.firstQuoteDate)
      .map((c, i) => ({ ...c, sequentialCode: 'C-' + String(i + 1).padStart(4, '0') }))
      .sort((a, b) => b.totalSpent - a.totalSpent);
}

function renderClients(filter = 'all', search = '') {
    const tbody = document.getElementById('clientTableBody');
    const empty = document.getElementById('clientListEmpty');
    if (!tbody) return;

    let clients = getClients();
    if (filter !== 'all') {
        clients = clients.filter(c => c.classification.label.toLowerCase() === filter);
    }
    if (search) {
        const term = search.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
        clients = clients.filter(c => c.nome.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').includes(term));
    }

    if (clients.length === 0) {
        tbody.innerHTML = '';
        if (empty) empty.style.display = '';
        return;
    }
    if (empty) empty.style.display = 'none';

    tbody.innerHTML = clients.map(c => {
        const phoneDigits = (c.telefone || '').replace(/\D/g, '');
        return `
        <tr>
            <td><span class="client-code" onclick="openClientQuotes('${encodeURIComponent(c.nome)}', '${encodeURIComponent(c.telefone)}')">${escapeHtml4(c.sequentialCode)}</span></td>
            <td><strong style="cursor:pointer;color:var(--accent);" onclick="openClientQuotes('${encodeURIComponent(c.nome)}', '${encodeURIComponent(c.telefone)}')">${escapeHtml4(c.nome)}</strong></td>
            <td><i class="fab fa-whatsapp" style="color:#25d366;margin-right:4px;"></i>${escapeHtml4(c.telefone)}</td>
            <td>${c.lastPurchase}</td>
            <td><strong>${formatPrice(c.totalSpent)}</strong></td>
            <td>${c.quoteCount}</td>
            <td><span style="color:${c.classification.color};background:${c.classification.bg};padding:3px 10px;border-radius:6px;font-size:0.75rem;font-weight:600;">${c.classification.label}</span></td>
        </tr>`;
    }).join('');
}

// Client filter + search
const clientFilter = document.getElementById('clientFilter');
const clientSearch = document.getElementById('clientSearch');

function updateClientList() {
    renderClients(clientFilter?.value || 'all', clientSearch?.value || '');
}

if (clientFilter) clientFilter.addEventListener('change', updateClientList);
if (clientSearch) clientSearch.addEventListener('input', updateClientList);

// ===========================
// AI Search Log
// ===========================
let _aiSearchLog = [];
let _aiSearchLogLoaded = false;

async function loadAiSearchLog() {
    const tbody = document.getElementById('aiSearchLogBody');
    const empty = document.getElementById('aiSearchLogEmpty');
    if (tbody) tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;padding:40px;color:var(--text-muted);"><i class="fas fa-spinner fa-spin" style="font-size:1.5rem;display:block;margin-bottom:8px;"></i>Carregando buscas...</td></tr>';

    const PAGE_SIZE = 1000;
    let all = [];
    let from = 0;
    while (true) {
        const { data, error } = await adminDb(SUPABASE_AI_SEARCHES_TABLE)
            .select('id, termo, categoria, resultado, created_at')
            .order('created_at', { ascending: false })
            .range(from, from + PAGE_SIZE - 1);
        if (error) { console.error('Erro ao carregar buscas IA:', error); break; }
        if (!data || data.length === 0) break;
        all = all.concat(data);
        if (data.length < PAGE_SIZE) break;
        from += PAGE_SIZE;
    }
    _aiSearchLog = all;
    _aiSearchLogLoaded = true;
    renderAiSearchLog();
}

function renderAiSearchLog(search = '') {
    const tbody = document.getElementById('aiSearchLogBody');
    const empty = document.getElementById('aiSearchLogEmpty');
    if (!tbody) return;

    let rows = _aiSearchLog;
    if (search) {
        const term = search.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
        rows = rows.filter(r => String(r.termo || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').includes(term));
    }

    if (rows.length === 0) {
        tbody.innerHTML = '';
        if (empty) empty.style.display = '';
        return;
    }
    if (empty) empty.style.display = 'none';

    tbody.innerHTML = rows.map(r => {
        const dt = new Date(r.created_at);
        const dateStr = dt.toLocaleDateString('pt-BR');
        const timeStr = dt.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
        return `
        <tr>
            <td>${dateStr}</td>
            <td>${timeStr}</td>
            <td><strong>${escapeHtml4(r.termo || '')}</strong></td>
            <td>${escapeHtml4(r.resultado || '')}</td>
        </tr>`;
    }).join('');
}

function escapeHtml4(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

const aiSearchLogSearch = document.getElementById('aiSearchLogSearch');
if (aiSearchLogSearch) aiSearchLogSearch.addEventListener('input', () => renderAiSearchLog(aiSearchLogSearch.value));

const btnClearAiSearchLog = document.getElementById('btnClearAiSearchLog');
if (btnClearAiSearchLog) btnClearAiSearchLog.addEventListener('click', async () => {
    if (!confirm('Limpar todo o log de buscas IA? Esta ação não pode ser desfeita.')) return;
    try {
        await adminDb(SUPABASE_AI_SEARCHES_TABLE).delete().gte('id', 0);
        _aiSearchLog = [];
        renderAiSearchLog();
        showToast('Log de buscas IA limpo');
    } catch (e) {
        console.error('Erro ao limpar buscas IA:', e);
        showToast('Erro ao limpar log');
    }
});

const btnAiSearchPdf = document.getElementById('btnAiSearchPdf');
if (btnAiSearchPdf) btnAiSearchPdf.addEventListener('click', generateAiSearchPdf);

function generateAiSearchPdf() {
    if (typeof window.jspdf === 'undefined') {
        showToast('Biblioteca de PDF não carregada. Tente novamente.');
        return;
    }

    const search = aiSearchLogSearch?.value || '';
    let rows = _aiSearchLog;
    if (search) {
        const term = search.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
        rows = rows.filter(r => String(r.termo || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').includes(term));
    }

    if (rows.length === 0) {
        showToast('Nenhuma busca para gerar PDF');
        return;
    }

    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();
    const now = new Date();

    // Header
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(16);
    doc.setTextColor(0, 153, 204);
    doc.text('Log de Buscas do Assistente IA', 14, 20);
    doc.setFontSize(10);
    doc.setTextColor(100);
    doc.setFont('helvetica', 'normal');
    doc.text(`Gerado em: ${now.toLocaleDateString('pt-BR')} ${now.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`, 14, 27);
    doc.text(`Total de registros: ${rows.length}`, 14, 33);
    if (search) {
        doc.text(`Filtro: "${search}"`, 14, 39);
    }

    // Table headers
    let y = 45;
    const lineHeight = 7;
    doc.setFontSize(10);
    doc.setFillColor(0, 153, 204);
    doc.setTextColor(255);
    doc.setFont('helvetica', 'bold');
    doc.rect(14, y - 5, 182, 7, 'F');
    doc.text('Data', 16, y);
    doc.text('Hora', 42, y);
    doc.text('Termo Digitado', 62, y);
    doc.text('Resultado', 130, y);
    y += lineHeight;

    doc.setTextColor(60);
    doc.setFont('helvetica', 'normal');

    rows.forEach(r => {
        if (y > 282) {
            doc.addPage();
            y = 18;
        }
        const dt = new Date(r.created_at);
        const dateStr = dt.toLocaleDateString('pt-BR');
        const timeStr = dt.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
        doc.text(String(dateStr), 16, y);
        doc.text(String(timeStr), 42, y);
        doc.text(String(r.termo || ''), 62, y);
        doc.text(String(r.resultado || ''), 130, y);
        y += lineHeight;
    });

    doc.save(`log-buscas-ia-${now.toISOString().slice(0, 10)}.pdf`);
    showToast('PDF gerado com sucesso!');
}

// Open client quotes modal
window.openClientQuotes = function(nome, telefone) {
    nome = decodeURIComponent(nome || '');
    telefone = decodeURIComponent(telefone || '');
    const quotes = getQuotes().filter(q => q.nome_cliente === nome && q.telefone === telefone);
    const modal = document.getElementById('clientQuotesModal');
    const body = document.getElementById('clientQuotesBody');
    const title = document.getElementById('clientQuotesTitle');
    const subtitle = document.getElementById('clientQuotesSubtitle');
    const stats = document.getElementById('clientQuotesStats');
    const header = document.getElementById('clientQuotesHeader');

    if (!modal || !body) return;

    const sorted = [...quotes].sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    const totalSpent = quotes.reduce((sum, q) => sum + (Number(q.total) || 0), 0);
    const clientCode = generateClientCode(telefone);
    const seqCode = (getClients().find(c => c.nome === nome && c.telefone === telefone) || {}).sequentialCode || clientCode;

    title.textContent = nome;
    subtitle.textContent = `${seqCode} | ${telefone}`;

    const statusColors = {
        recebido: '#0099cc', analise: '#ffa502', aprovado: '#2ed573', entregue: '#2ed573', cancelado: '#ff4757'
    };
    const statusLabels = {
        recebido: 'Recebido', analise: 'Em Analise', aprovado: 'Aprovado', entregue: 'Entregue', cancelado: 'Cancelado'
    };

    stats.innerHTML = `
        <div class="cq-stat">
            <span class="cq-stat-value">${quotes.length}</span>
            <span class="cq-stat-label">Orcamentos</span>
        </div>
        <div class="cq-stat">
            <span class="cq-stat-value">${formatPrice(totalSpent)}</span>
            <span class="cq-stat-label">Total Gasto</span>
        </div>
        <div class="cq-stat">
            <span class="cq-stat-value">${quotes.filter(q => q.status !== 'cancelado').length}</span>
            <span class="cq-stat-label">Ativos</span>
        </div>
    `;

    if (quotes.length === 0) {
        body.innerHTML = '<div class="cq-empty"><i class="fas fa-file-invoice"></i><p>Nenhum orcamento encontrado</p></div>';
    } else {
        body.innerHTML = sorted.map(q => {
            const date = new Date(q.created_at).toLocaleDateString('pt-BR');
            const time = new Date(q.created_at).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
            const items = Array.isArray(q.itens) ? q.itens : [];
            const color = statusColors[q.status] || '#888';
            const statusLabel = statusLabels[q.status] || q.status;
            const isCancelled = q.status === 'cancelado';

            return `
            <div class="cq-card${isCancelled ? ' cq-cancelled' : ''}">
                <div class="cq-card-header">
                    <div class="cq-card-id">
                        <span class="cq-card-hash">#${q.id}</span>
                        <span class="cq-card-date">${date} | ${time}</span>
                    </div>
                    <div class="cq-card-right">
                        <span class="cq-card-status" style="color:${color};border-color:${color};">${statusLabel}</span>
                        <span class="cq-card-total">${formatPrice(q.total)}</span>
                    </div>
                </div>
                ${q.cupom ? `<div class="cq-card-cupom"><i class="fas fa-tag"></i> Cupom: ${escapeHtml4(q.cupom)} (-${formatPrice(q.desconto || 0)})</div>` : ''}
                <div class="cq-card-items">
                    ${items.map(item => `
                        <div class="cq-item">
                            <span class="cq-item-name">${item.codigo ? '<code>' + escapeHtml4(item.codigo) + '</code> ' : ''}${escapeHtml4(item.nome)}</span>
                            <span class="cq-item-qty">${item.quantidade}x ${formatPrice(item.preco)}</span>
                            <span class="cq-item-sub">${formatPrice(item.subtotal)}</span>
                        </div>
                    `).join('')}
                </div>
            </div>`;
        }).join('');
    }

    modal.classList.add('active');
    document.body.style.overflow = 'hidden';
};

// ===========================
// Metrics: Most Accessed, Most Sold, Recent Clients
// ===========================
function renderMetrics() {
    const now = new Date();

    // Most Accessed Products (from views)
    const views = getViews();
    const viewCounts = {};
    views.forEach(v => {
        const key = v.produto_id + '|' + v.produto_nome;
        viewCounts[key] = (viewCounts[key] || 0) + 1;
    });
    const sortedViews = Object.entries(viewCounts)
        .map(([k, v]) => { const [id, name] = k.split('|'); return { id, name, count: v }; })
        .sort((a, b) => b.count - a.count)
        .slice(0, 5);

    const accessedEl = document.getElementById('mostAccessedList');
    if (accessedEl) {
        if (sortedViews.length === 0) {
            accessedEl.innerHTML = '<div style="padding:24px;text-align:center;color:var(--text-muted);font-size:0.85rem;">Nenhuma visualização registrada</div>';
        } else {
            const maxViews = sortedViews[0].count;
            accessedEl.innerHTML = sortedViews.map((p, i) => `
                <div class="product-rank">
                    <div class="rank-pos views">${i + 1}</div>
                    <div class="rank-info">
                        <span class="rank-name">${p.name}</span>
                        <span class="rank-sales">${p.count} acessos</span>
                    </div>
                    <div class="rank-bar"><div class="rank-bar-fill purple" style="width:${Math.round((p.count / maxViews) * 100)}%"></div></div>
                </div>
            `).join('');
        }
    }

    // Most Sold Products (from entregue quotes)
    const deliveredQuotes = getQuotes().filter(q => q.status === 'entregue');
    const soldCounts = {};
    deliveredQuotes.forEach(q => {
        if (!Array.isArray(q.itens)) return;
        q.itens.forEach(item => {
            const key = (item.codigo || '') + '|' + item.nome;
            if (!soldCounts[key]) soldCounts[key] = { codigo: item.codigo || '', nome: item.nome, count: 0 };
            soldCounts[key].count += item.quantidade || 1;
        });
    });
    const sortedSold = Object.values(soldCounts).sort((a, b) => b.count - a.count).slice(0, 5);

    const soldEl = document.getElementById('mostSoldList');
    if (soldEl) {
        if (sortedSold.length === 0) {
            soldEl.innerHTML = '<div style="padding:24px;text-align:center;color:var(--text-muted);font-size:0.85rem;">Nenhuma venda entregue</div>';
        } else {
            const maxSold = sortedSold[0].count;
            soldEl.innerHTML = sortedSold.map((p, i) => `
                <div class="product-rank">
                    <div class="rank-pos">${i + 1}</div>
                    <div class="rank-info">
                        <span class="rank-name">${p.codigo ? 'CÓD ' + escapeHtml4(p.codigo) + ' | ' : ''}${escapeHtml4(p.nome)}</span>
                        <span class="rank-sales">${p.count} vendas</span>
                    </div>
                    <div class="rank-bar"><div class="rank-bar-fill" style="width:${Math.round((p.count / maxSold) * 100)}%"></div></div>
                </div>
            `).join('');
        }
    }

    // Recent Clients
    const clients = getClients().slice(0, 5);
    const recentEl = document.getElementById('recentClientsList');
    if (recentEl) {
        if (clients.length === 0) {
            recentEl.innerHTML = '<div style="padding:24px;text-align:center;color:var(--text-muted);font-size:0.85rem;">Nenhum cliente registrado</div>';
        } else {
            recentEl.innerHTML = clients.map(c => `
                <div class="product-rank" style="gap:10px;">
                    <div class="client-avatar-sm" style="width:36px;height:36px;border-radius:50%;background:${c.classification.bg};color:${c.classification.color};display:flex;align-items:center;justify-content:center;font-size:0.75rem;font-weight:700;flex-shrink:0;">${escapeHtml4((c.nome.charAt(0) || '').toUpperCase())}</div>
                    <div class="rank-info" style="flex:1;min-width:0;">
                        <span class="rank-name" style="display:flex;align-items:center;gap:6px;">${escapeHtml4(c.nome)} <span style="color:${c.classification.color};background:${c.classification.bg};padding:1px 6px;border-radius:4px;font-size:0.6rem;font-weight:600;">${escapeHtml4(c.classification.label)}</span></span>
                        <span class="rank-sales">${c.quoteCount} orçamento${c.quoteCount > 1 ? 's' : ''} · ${formatPrice(c.totalSpent)}</span>
                    </div>
                </div>
            `).join('');
        }
    }
}

// ===========================
// Popups CRUD
// ===========================
let _popupsCache = [];

async function loadPopups() {
    const { data, error } = await db
        .from(SUPABASE_POPUPS_TABLE)
        .select('*')
        .order('ordem', { ascending: true })
        .range(0, 9999);
    if (error) { console.error('Erro ao carregar popups:', error); return []; }
    _popupsCache = data || [];
    return _popupsCache;
}

function getPopups() {
    return _popupsCache;
}

function renderPopups() {
    const popups = getPopups();
    const tbody = document.getElementById('popupTableBody');
    const empty = document.getElementById('popupListEmpty');
    const table = tbody ? tbody.closest('.table-container').querySelector('.data-table') : null;

    if (!tbody) return;

    if (popups.length === 0) {
        tbody.innerHTML = '';
        if (table) table.style.display = 'none';
        if (empty) empty.style.display = '';
        return;
    }

    if (table) table.style.display = '';
    if (empty) empty.style.display = 'none';

    tbody.innerHTML = popups.map((p, i) => {
        const tipoBadge = p.tipo === 'promocao'
            ? '<span class="popup-type-badge promocao"><i class="fas fa-tag"></i> Promoção</span>'
            : '<span class="popup-type-badge aviso"><i class="fas fa-info-circle"></i> Aviso</span>';

        let detail = '';
        if (p.tipo === 'promocao') {
            detail = `<span class="popup-detail-text">${escapeHtml4(p.produto_codigo || '—')}</span>`;
        } else {
            detail = `<span class="popup-detail-text">${escapeHtml4((p.mensagem || '').substring(0, 40))}${(p.mensagem || '').length > 40 ? '...' : ''}</span>`;
        }
        const formatDateShort = (v) => {
            if (!v) return '';
            const d = new Date(v);
            return isNaN(d.getTime()) ? '' : d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
        };
        const di = formatDateShort(p.data_inicio);
        const df = formatDateShort(p.data_fim);
        if (di || df) {
            detail += `<br><span style="font-size:0.72rem;color:var(--text-muted);"><i class="fas fa-clock" style="font-size:0.65rem;"></i> ${di || 'início'} → ${df || 'sem fim'}</span>`;
        }

        const toggleChecked = p.ativo ? 'checked' : '';

        return `<tr data-id="${p.id}">
            <td style="color:var(--text-muted);font-size:0.8rem;">${i + 1}</td>
            <td>${tipoBadge}</td>
            <td style="font-weight:500;">${escapeHtml4(p.titulo || '')}</td>
            <td>${detail}</td>
            <td>
                <label class="toggle-switch small">
                    <input type="checkbox" ${toggleChecked} onchange="togglePopupAtivo(${p.id}, this.checked)">
                    <span class="toggle-slider"></span>
                </label>
            </td>
            <td>
                <div style="display:flex;gap:6px;">
                    <button class="action-btn edit-btn" onclick="editPopup(${p.id})" title="Editar"><i class="fas fa-pen"></i></button>
                    <button class="action-btn delete-btn" onclick="deletePopup(${p.id})" title="Excluir"><i class="fas fa-trash"></i></button>
                </div>
            </td>
        </tr>`;
    }).join('');
}

window.togglePopupAtivo = async function(id, ativo) {
    await adminDb(SUPABASE_POPUPS_TABLE).update({ ativo }).eq('id', id);
    const p = _popupsCache.find(x => x.id === id);
    if (p) p.ativo = ativo;
    showToast(ativo ? 'Popup ativado' : 'Popup desativado');
};

window.editPopup = function(id) {
    const popup = _popupsCache.find(p => p.id === id);
    if (!popup) return;

    document.getElementById('popupId').value = popup.id;
    document.getElementById('popupModalTitle').innerHTML = '<i class="fas fa-rectangle-ad"></i> Editar Popup';
    document.getElementById('popupTipo').value = popup.tipo || 'aviso';
    document.getElementById('popupOrdem').value = popup.ordem || 0;
    document.getElementById('popupTitulo').value = popup.titulo || '';
    document.getElementById('popupMensagem').value = popup.mensagem || '';
    document.getElementById('popupAtivo').checked = popup.ativo !== false;

    const toLocalDatetime = (val) => {
        if (!val) return '';
        const d = new Date(val);
        if (isNaN(d.getTime())) return '';
        const pad = n => String(n).padStart(2, '0');
        return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
    };
    document.getElementById('popupDataInicio').value = toLocalDatetime(popup.data_inicio);
    document.getElementById('popupDataFim').value = toLocalDatetime(popup.data_fim);

    if (popup.tipo === 'promocao') {
        document.getElementById('popupProdutoCodigo').value = popup.produto_codigo || '';
        document.getElementById('popupPrecoOriginal').value = popup.preco_original || '';
        document.getElementById('popupPrecoPromo').value = popup.preco_promocional || '';
        document.getElementById('popupPromoFields').style.display = '';
        document.getElementById('popupAvisoFields').style.display = 'none';
        lookupPopupProduct(popup.produto_codigo);
    } else {
        document.getElementById('popupImagemUrl').value = popup.imagem_url || '';
        document.getElementById('popupPromoFields').style.display = 'none';
        document.getElementById('popupAvisoFields').style.display = '';
        document.getElementById('popupPromoPreview').style.display = 'none';
    }

    document.getElementById('popupBotaoTexto').value = popup.botao_texto || 'Ver Produto';
    document.getElementById('popupBotaoLink').value = popup.botao_link || '';

    document.getElementById('popupModal').classList.add('active');
};

window.deletePopup = async function(id) {
    if (!confirm('Excluir este popup?')) return;
    await adminDb(SUPABASE_POPUPS_TABLE).delete().eq('id', id);
    await loadPopups();
    renderPopups();
    showToast('Popup excluído!');
};

async function lookupPopupProduct(codigo) {
    if (!codigo) return;
    const preview = document.getElementById('popupPromoPreview');
    const products = getProducts();
    const product = products.find(p => p.codigo && p.codigo.toLowerCase() === codigo.toLowerCase());
    if (product) {
        const img = product.imagens && product.imagens.length > 0 ? product.imagens[0].replace('.webp', '_thumb.webp') : '';
        const popupImg = document.getElementById('popupProdImg');
        popupImg.src = img || 'https://via.placeholder.com/60';
        if (img) popupImg.onerror = function() { this.onerror = null; this.src = product.imagens[0]; };
        document.getElementById('popupProdNome').textContent = product.nome;
        document.getElementById('popupProdPrecoOld').textContent = 'R$ ' + (product.preco || 0).toFixed(2).replace('.', ',');
        document.getElementById('popupProdPrecoNew').textContent = 'R$ ' + (product.precopromocional || product.precoPromocional || product.preco || 0).toFixed(2).replace('.', ',');
        document.getElementById('popupPrecoOriginal').value = product.preco || '';
        if (!document.getElementById('popupPrecoPromo').value) {
            document.getElementById('popupPrecoPromo').value = product.precopromocional || product.precoPromocional || '';
        }
        if (!document.getElementById('popupTitulo').value) {
            document.getElementById('popupTitulo').value = product.nome;
        }
        preview.style.display = 'flex';
    } else {
        preview.style.display = 'none';
    }
}

function initPopupModal() {
    const modal = document.getElementById('popupModal');
    const tipoSelect = document.getElementById('popupTipo');
    const promoFields = document.getElementById('popupPromoFields');
    const avisoFields = document.getElementById('popupAvisoFields');

    function updateTipoFields() {
        if (tipoSelect.value === 'promocao') {
            promoFields.style.display = '';
            avisoFields.style.display = 'none';
        } else {
            promoFields.style.display = 'none';
            avisoFields.style.display = '';
        }
    }
    updateTipoFields();
    tipoSelect.addEventListener('change', updateTipoFields);

    document.getElementById('popupProdutoCodigo').addEventListener('blur', function() {
        lookupPopupProduct(this.value.trim());
    });

    document.getElementById('popupModalClose').addEventListener('click', () => modal.classList.remove('active'));
    document.getElementById('popupCancelBtn').addEventListener('click', () => modal.classList.remove('active'));

    document.getElementById('btnNewPopup').addEventListener('click', () => {
        document.getElementById('popupId').value = '';
        document.getElementById('popupModalTitle').innerHTML = '<i class="fas fa-rectangle-ad"></i> Novo Popup';
        document.getElementById('popupTipo').value = 'aviso';
        document.getElementById('popupOrdem').value = 0;
        document.getElementById('popupTitulo').value = '';
        document.getElementById('popupMensagem').value = '';
        document.getElementById('popupProdutoCodigo').value = '';
        document.getElementById('popupPrecoOriginal').value = '';
        document.getElementById('popupPrecoPromo').value = '';
        document.getElementById('popupImagemUrl').value = '';
        document.getElementById('popupBotaoTexto').value = 'Ver Produto';
        document.getElementById('popupBotaoLink').value = '';
        document.getElementById('popupAtivo').checked = true;
        document.getElementById('popupDataInicio').value = '';
        document.getElementById('popupDataFim').value = '';
        document.getElementById('popupPromoPreview').style.display = 'none';
        updateTipoFields();
        modal.classList.add('active');
    });

    document.getElementById('popupSaveBtn').addEventListener('click', async () => {
        const id = document.getElementById('popupId').value;
        const tipo = tipoSelect.value;
        const titulo = document.getElementById('popupTitulo').value.trim();
        if (!titulo) { showToast('Preencha o título'); return; }

        const dataInicio = document.getElementById('popupDataInicio').value;
        const dataFim = document.getElementById('popupDataFim').value;

        const data = {
            titulo,
            mensagem: document.getElementById('popupMensagem').value.trim(),
            tipo,
            produto_codigo: tipo === 'promocao' ? document.getElementById('popupProdutoCodigo').value.trim() : null,
            preco_original: tipo === 'promocao' ? parseFloat(document.getElementById('popupPrecoOriginal').value) || null : null,
            preco_promocional: tipo === 'promocao' ? parseFloat(document.getElementById('popupPrecoPromo').value) || null : null,
            imagem_url: tipo === 'aviso' ? document.getElementById('popupImagemUrl').value.trim() : null,
            botao_texto: document.getElementById('popupBotaoTexto').value.trim() || 'Ver Produto',
            botao_link: document.getElementById('popupBotaoLink').value.trim() || null,
            ativo: document.getElementById('popupAtivo').checked,
            ordem: parseInt(document.getElementById('popupOrdem').value) || 0,
            data_inicio: dataInicio ? new Date(dataInicio).toISOString() : null,
            data_fim: dataFim ? new Date(dataFim).toISOString() : null
        };

        try {
            let result;
            if (id) {
                result = await adminDb(SUPABASE_POPUPS_TABLE).update(data).eq('id', parseInt(id));
            } else {
                result = await adminDb(SUPABASE_POPUPS_TABLE).insert(data);
            }
            if (result.error) {
                console.error('Erro Supabase popup:', result.error);
                showToast('Erro ao salvar: ' + result.error.message);
                return;
            }
            showToast(id ? 'Popup atualizado!' : 'Popup criado!');
            await loadPopups();
            renderPopups();
            modal.classList.remove('active');
        } catch (e) {
            console.error('Erro ao salvar popup:', e);
            showToast('Erro ao salvar popup');
        }
    });
}

// ===========================
// Migrate Images to Cloudflare R2
// ===========================
async function migrateImagesToR2() {
    const btn = document.getElementById('btnMigrateImages');
    if (btn) { btn.disabled = true; btn.textContent = 'Migrando...'; }
    try {
        if (!R2_WORKER_URL || !R2_PUBLIC_BASE_URL) {
            showToast('Configure o Cloudflare R2 em js/r2-config.js antes de migrar.');
            return;
        }
        btn.textContent = 'Carregando produtos...';
        const products = await loadProducts();
        const toMigrate = products.filter(p => Array.isArray(p.imagens) && p.imagens.some(img =>
            img && (img.startsWith('data:image') || isSupabaseStorageUrl(img))));
        if (toMigrate.length === 0) {
            showToast('Nenhuma imagem para migrar. Tudo ja esta no R2!');
            return;
        }
        let migrated = 0, failed = 0;
        for (const p of toMigrate) {
            const newImagens = await uploadAllImagesToStorage(p.imagens, p.codigo);
            if (newImagens.length > 0) {
                const mainUrls = newImagens.map(u => u.main || u);
                await updateProductDB(p.id, { imagens: mainUrls });
                migrated++;
            } else {
                failed++;
            }
        }
        await loadProducts();
        renderProducts();
        showToast(`Migracao concluida: ${migrated} produto(s) migrado(s), ${failed} falha(s).`);
    } catch(e) {
        console.error('Erro na migracao:', e);
        showToast('Erro na migracao: ' + e.message);
    } finally {
        if (btn) { btn.disabled = false; btn.textContent = 'Migrar imagens para R2'; }
    }
}

// ===========================
// Profissionais CRUD
// ===========================
const PROF_SEGMENTOS = ['Azulejista', 'Borracheiro', 'Calheiro', 'Carpinteiro', 'Eletricista', 'Encanador', 'Funileiro', 'Gesseiro', 'Higienizador de Ar', 'Jardineiro', 'Marceneiro', 'Mecânico', 'Pedreiro', 'Pintor', 'Serralheiro', 'Vidraceiro'];
let _profissionaisCache = [];

async function loadProfissionais() {
    try {
        const { data, error } = await db
            .from(SUPABASE_PROFISSIONAIS_TABLE)
            .select('*')
            .order('ordem', { ascending: true })
            .order('nome', { ascending: true })
            .range(0, 9999);
        if (error) throw error;
        _profissionaisCache = Array.isArray(data) ? data : [];
    } catch (err) {
        console.error('Erro ao carregar profissionais:', err);
        _profissionaisCache = [];
    }
    return _profissionaisCache;
}

function getProfissionais() {
    return _profissionaisCache;
}

function profInitials(nome) {
    const parts = String(nome || '').trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return '?';
    return ((parts[0][0] || '') + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase();
}

function profParseAnos(value) {
    const raw = String(value || '').trim();
    if (!raw) return '';
    const m = raw.match(/(\d+)/);
    if (!m) return '';
    const n = parseInt(m[1], 10);
    return Number.isFinite(n) && n >= 0 ? String(n) : '';
}

function profFormatExperiencia(value) {
    const anos = profParseAnos(value);
    if (anos === '') return '';
    const n = parseInt(anos, 10);
    return n === 1 ? '1 ano de experiência' : `${n} anos de experiência`;
}

function profExperienciaDisplay(value) {
    const anos = profParseAnos(value);
    if (anos === '') return String(value || '').trim();
    const n = parseInt(anos, 10);
    return n === 1 ? '1 ano' : `${n} anos`;
}

function profStars(rating) {
    const r = Math.max(0, Math.min(5, Number(rating) || 0));
    let html = '';
    for (let i = 1; i <= 5; i++) {
        const cls = r >= i - 0.25 ? 'fas fa-star'
            : r >= i - 0.75 ? 'fas fa-star-half-stroke'
            : 'far fa-star';
        html += `<i class="${cls}"></i>`;
    }
    return html;
}

function profErrorMessage(err) {
    const m = (err && err.message) ? err.message : 'Erro ao salvar profissional';
    if (/profissionais|PGRST205/i.test(m)) {
        return 'Tabela de profissionais não encontrada. Rode sql/profissionais.sql no Supabase.';
    }
    return m;
}

function updateProfSegmentFilter() {
    const filter = document.getElementById('profSegmentoFilter');
    const formSelect = document.getElementById('profSegmento');
    const extras = [...new Set(getProfissionais().map(p => (p.segmento || '').trim()).filter(Boolean))]
        .filter(s => !PROF_SEGMENTOS.includes(s));
    const options = PROF_SEGMENTOS.concat(extras);

    if (filter) {
        const current = filter.value || 'all';
        filter.innerHTML = '<option value="all">Todos os segmentos</option>' +
            options.map(s => `<option value="${escapeHtml4(s)}">${escapeHtml4(s)}</option>`).join('');
        filter.value = options.includes(current) || current === 'all' ? current : 'all';
    }

    if (formSelect) {
        const current = formSelect.value || '';
        formSelect.innerHTML = '<option value="">Selecione...</option>' +
            options.map(s => `<option value="${escapeHtml4(s)}">${escapeHtml4(s)}</option>`).join('');
        formSelect.value = options.includes(current) ? current : '';
    }
}

function renderProfissionais() {
    const all = getProfissionais();
    const tbody = document.getElementById('profissionaisTableBody');
    const empty = document.getElementById('profissionaisEmpty');
    const table = document.getElementById('profissionaisTable');
    const search = (document.getElementById('profSearch')?.value || '').trim().toLowerCase();
    const segment = document.getElementById('profSegmentoFilter')?.value || 'all';
    if (!tbody) return;

    const list = all.filter(p => {
        if (segment !== 'all' && p.segmento !== segment) return false;
        if (!search) return true;
        return [p.nome, p.segmento, p.descricao, p.telefone, p.regiao, p.contato, p.experiencia]
            .some(v => String(v || '').toLowerCase().includes(search));
    });

    if (!list.length) {
        tbody.innerHTML = '';
        if (table) table.style.display = 'none';
        if (empty) {
            empty.style.display = '';
            const p = empty.querySelector('p');
            const s = empty.querySelector('span');
            const filtering = search || segment !== 'all';
            if (p) p.textContent = filtering ? 'Nenhum profissional encontrado' : 'Nenhum profissional cadastrado';
            if (s) s.textContent = filtering
                ? 'Ajuste a busca ou o segmento selecionado.'
                : 'Cadastre profissionais para exibir na página pública.';
        }
        return;
    }

    if (table) table.style.display = '';
    if (empty) empty.style.display = 'none';

    tbody.innerHTML = list.map((p, i) => {
        const nome = escapeHtml4(p.nome || '');
        const segmento = escapeHtml4(p.segmento || '—');
        const telefone = escapeHtml4(p.telefone || (p.contato && /^[0-9()+\s-]{10,}$/.test(String(p.contato).trim()) ? p.contato : '—'));
        const regiao = escapeHtml4(p.regiao || '—');
        const experiencia = escapeHtml4(profExperienciaDisplay(p.experiencia) || '—');
        const nota = Math.max(0, Math.min(5, Number(p.avaliacao) || 0));
        const totalAvaliacoes = Math.max(0, parseInt(p.avaliacoes, 10) || 0);
        const notaTexto = nota > 0 ? nota.toFixed(1).replace('.', ',') : '—';
        const destaque = p.destaque ? 'checked' : '';
        const ativo = p.ativo !== false ? 'checked' : '';
        return `<tr data-id="${p.id}">
            <td style="color:var(--text-muted);font-size:0.8rem;">${i + 1}</td>
            <td>
                <div class="prof-cell">
                    <span class="prof-initials">${profInitials(p.nome)}</span>
                    <strong>${nome}</strong>
                </div>
            </td>
            <td><span class="prof-segment-badge">${segmento}</span></td>
            <td>
                <div class="prof-rating" title="${notaTexto} de 5${totalAvaliacoes ? ` · ${totalAvaliacoes} avaliações` : ''}">
                    <span class="prof-rating-stars">${profStars(nota)}</span>
                    <span class="prof-rating-text">${notaTexto}${totalAvaliacoes ? ` (${totalAvaliacoes})` : ''}</span>
                </div>
            </td>
            <td style="font-size:0.82rem;">${telefone}</td>
            <td style="font-size:0.82rem;color:var(--text-secondary);">${regiao}</td>
            <td style="font-size:0.82rem;color:var(--text-secondary);">${experiencia}</td>
            <td>
                <label class="toggle-switch small">
                    <input type="checkbox" ${destaque} onchange="toggleProfDestaque(${p.id}, this.checked)">
                    <span class="toggle-slider"></span>
                </label>
            </td>
            <td>
                <label class="toggle-switch small">
                    <input type="checkbox" ${ativo} onchange="toggleProfAtivo(${p.id}, this.checked)">
                    <span class="toggle-slider"></span>
                </label>
            </td>
            <td>
                <div style="display:flex;gap:6px;">
                    <button class="action-btn" onclick="gerarCartaoProfissional(${p.id})" title="Gerar cartão A4" style="color:#0b7a4f;"><i class="fas fa-id-card"></i></button>
                    <button class="action-btn edit-btn" onclick="editProfissional(${p.id})" title="Editar"><i class="fas fa-pen"></i></button>
                    <button class="action-btn delete-btn" onclick="deleteProfissional(${p.id})" title="Excluir"><i class="fas fa-trash"></i></button>
                </div>
            </td>
        </tr>`;
    }).join('');
}

window.editProfissional = function (id) {
    const p = getProfissionais().find(x => x.id === id);
    if (!p) return;
    document.getElementById('profId').value = p.id;
    document.getElementById('profissionalModalTitle').innerHTML = '<i class="fas fa-helmet-safety"></i> Editar Profissional';
    document.getElementById('profNome').value = p.nome || '';
    document.getElementById('profSegmento').value = p.segmento || '';
    document.getElementById('profDescricao').value = p.descricao || '';
    document.getElementById('profTelefone').value = p.telefone || '';
    document.getElementById('profRegiao').value = p.regiao || '';
    document.getElementById('profContato').value = p.contato || '';
    document.getElementById('profExperiencia').value = profParseAnos(p.experiencia);
    document.getElementById('profAvaliacao').value = Number(p.avaliacao) > 0 ? p.avaliacao : '';
    document.getElementById('profAvaliacoes').value = Number(p.avaliacoes) > 0 ? p.avaliacoes : '';
    document.getElementById('profFoto').value = p.foto_url || '';
    document.getElementById('profOrdem').value = p.ordem || 0;
    document.getElementById('profDestaque').checked = !!p.destaque;
    document.getElementById('profAtivo').checked = p.ativo !== false;
    document.getElementById('profissionalModal').classList.add('active');
};

window.deleteProfissional = async function (id) {
    if (!confirm('Excluir este profissional?')) return;
    const { error } = await adminDb(SUPABASE_PROFISSIONAIS_TABLE).delete().eq('id', id);
    if (error) { showToast('Erro ao excluir: ' + profErrorMessage(error)); return; }
    await loadProfissionais();
    updateProfSegmentFilter();
    renderProfissionais();
    showToast('Profissional excluído!');
};

window.toggleProfDestaque = async function (id, destaque) {
    const { error } = await adminDb(SUPABASE_PROFISSIONAIS_TABLE).update({ destaque }).eq('id', id);
    if (error) { showToast('Erro ao atualizar: ' + profErrorMessage(error)); return; }
    const p = _profissionaisCache.find(x => x.id === id);
    if (p) p.destaque = destaque;
    showToast(destaque ? 'Profissional em destaque' : 'Destaque removido');
};

window.toggleProfAtivo = async function (id, ativo) {
    const { error } = await adminDb(SUPABASE_PROFISSIONAIS_TABLE).update({ ativo }).eq('id', id);
    if (error) { showToast('Erro ao atualizar: ' + profErrorMessage(error)); return; }
    const p = _profissionaisCache.find(x => x.id === id);
    if (p) p.ativo = ativo;
    showToast(ativo ? 'Profissional ativado' : 'Profissional desativado');
};

let _profModalReady = false;

function initProfissionalModal() {
    const modal = document.getElementById('profissionalModal');
    if (!modal || _profModalReady) return;
    _profModalReady = true;

    function openNew() {
        document.getElementById('profId').value = '';
        document.getElementById('profissionalModalTitle').innerHTML = '<i class="fas fa-helmet-safety"></i> Novo Profissional';
        document.getElementById('profNome').value = '';
        document.getElementById('profSegmento').value = '';
        document.getElementById('profDescricao').value = '';
        document.getElementById('profTelefone').value = '';
        document.getElementById('profRegiao').value = '';
        document.getElementById('profContato').value = '';
        document.getElementById('profExperiencia').value = '';
        document.getElementById('profAvaliacao').value = '';
        document.getElementById('profAvaliacoes').value = '';
        document.getElementById('profFoto').value = '';
        document.getElementById('profOrdem').value = 0;
        document.getElementById('profDestaque').checked = false;
        document.getElementById('profAtivo').checked = true;
        modal.classList.add('active');
    }

    document.getElementById('btnNewProfissional')?.addEventListener('click', openNew);
    document.getElementById('profissionalModalClose')?.addEventListener('click', () => modal.classList.remove('active'));
    document.getElementById('profissionalCancelBtn')?.addEventListener('click', () => modal.classList.remove('active'));

    document.getElementById('profSearch')?.addEventListener('input', renderProfissionais);
    document.getElementById('profSegmentoFilter')?.addEventListener('change', renderProfissionais);

    document.getElementById('profissionalSaveBtn')?.addEventListener('click', async () => {
        const id = document.getElementById('profId').value;
        const nome = document.getElementById('profNome').value.trim();
        const segmento = document.getElementById('profSegmento').value.trim();
        if (!nome) { showToast('Preencha o nome do profissional'); return; }
        if (!segmento) { showToast('Selecione o segmento'); return; }

        const data = {
            nome,
            segmento,
            descricao: document.getElementById('profDescricao').value.trim() || null,
            telefone: document.getElementById('profTelefone').value.trim() || null,
            regiao: document.getElementById('profRegiao').value.trim() || null,
            contato: document.getElementById('profContato').value.trim() || null,
            experiencia: profFormatExperiencia(document.getElementById('profExperiencia').value) || null,
            avaliacao: Math.max(0, Math.min(5, parseFloat(document.getElementById('profAvaliacao').value) || 0)),
            avaliacoes: Math.max(0, parseInt(document.getElementById('profAvaliacoes').value, 10) || 0),
            foto_url: document.getElementById('profFoto').value.trim() || null,
            ordem: parseInt(document.getElementById('profOrdem').value, 10) || 0,
            destaque: document.getElementById('profDestaque').checked,
            ativo: document.getElementById('profAtivo').checked
        };

        const btn = document.getElementById('profissionalSaveBtn');
        if (btn) btn.disabled = true;
        try {
            const result = id
                ? await adminDb(SUPABASE_PROFISSIONAIS_TABLE).update(data).eq('id', parseInt(id, 10))
                : await adminDb(SUPABASE_PROFISSIONAIS_TABLE).insert(data);
            if (result.error) {
                showToast('Erro ao salvar: ' + profErrorMessage(result.error));
                return;
            }
            modal.classList.remove('active');
            showToast(id ? 'Profissional atualizado!' : 'Profissional criado!');
            await loadProfissionais();
            updateProfSegmentFilter();
            renderProfissionais();
        } finally {
            if (btn) btn.disabled = false;
        }
    });
}

function _cardRoundRect(ctx, x, y, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
}

function _cardWrapText(ctx, text, x, y, maxWidth, lineHeight, maxLines) {
    const words = String(text || '').trim().split(/\s+/).filter(Boolean);
    if (!words.length) return y;
    let line = '';
    let lines = 0;
    for (let i = 0; i < words.length; i++) {
        const test = line ? line + ' ' + words[i] : words[i];
        if (ctx.measureText(test).width > maxWidth && line) {
            ctx.fillText(line, x, y);
            lines++;
            y += lineHeight;
            line = words[i];
            if (maxLines && lines >= maxLines - 1) {
                // last line: ellipsis if remaining
                const rest = [line].concat(words.slice(i + 1)).join(' ');
                let last = rest;
                while (ctx.measureText(last + '…').width > maxWidth && last.length > 0) {
                    last = last.slice(0, -1).trim();
                }
                ctx.fillText(last + (last !== rest ? '…' : ''), x, y);
                return y + lineHeight;
            }
        } else {
            line = test;
        }
    }
    if (line) { ctx.fillText(line, x, y); y += lineHeight; }
    return y;
}

function _cardStars(ctx, rating, x, y, size) {
    const r = Math.max(0, Math.min(5, Number(rating) || 0));
    ctx.save();
    ctx.font = `900 ${size}px "Font Awesome 6 Free", "Font Awesome 6 Pro"`;
    ctx.textBaseline = 'middle';
    // Fallback drawing if FA font not available in canvas: draw unicode stars
    const full = '★';
    const empty = '☆';
    let text = '';
    for (let i = 1; i <= 5; i++) text += (r >= i - 0.25) ? full : empty;
    ctx.font = `${size}px Arial, sans-serif`;
    ctx.fillStyle = '#d39a00';
    ctx.fillText(text, x, y);
    ctx.restore();
    return ctx.measureText(text).width;
}

function _cardSegmentColor(segmento) {
    const map = {
        marceneiro: ['#a4713c', '#7a4f24'],
        pintor: ['#4b7fa8', '#2f5c80'],
        eletricista: ['#c08a1a', '#8f6108'],
        encanador: ['#2b8a93', '#17646c'],
        pedreiro: ['#7d746a', '#565049'],
        serralheiro: ['#5f6b7a', '#3d4653'],
        mecanico: ['#6b6f7a', '#434750'],
        carpinteiro: ['#8a6a3d', '#624725']
    };
    const key = String(segmento || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
    return map[key] || ['#5d6b63', '#3f4b45'];
}

function buildProfissionalCartao(prof) {
    const W = 1240;
    const H = 1754;
    const canvas = document.getElementById('cartaoProfCanvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');

    const nome = String(prof.nome || 'Profissional').trim();
    const segmento = String(prof.segmento || 'Profissional').trim();
    const desc = String(prof.descricao || '').trim();
    const tel = String(prof.telefone || '').trim() || (/^[0-9()+\s-]{10,}$/.test(String(prof.contato || '').trim()) ? String(prof.contato).trim() : '');
    const regiao = String(prof.regiao || '').trim();
    const exp = String(prof.experiencia || '').trim();
    const nota = Math.max(0, Math.min(5, Number(prof.avaliacao) || 0));
    const total = Math.max(0, parseInt(prof.avaliacoes, 10) || 0);
    const contatoRaw = String(prof.contato || '').trim();

    // Background
    ctx.fillStyle = '#f6f6f2';
    ctx.fillRect(0, 0, W, H);

    // Top dark header
    const headerH = 420;
    const grd = ctx.createLinearGradient(0, 0, 0, headerH);
    grd.addColorStop(0, '#0a3a28');
    grd.addColorStop(1, '#062a1b');
    ctx.fillStyle = grd;
    ctx.fillRect(0, 0, W, headerH);

    // subtle accent line
    ctx.fillStyle = '#f5c451';
    ctx.fillRect(0, headerH - 8, W, 8);

    // Store brand (text logo)
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 46px Arial, Helvetica, sans-serif';
    ctx.fillText('CABRAL', 80, 92);
    ctx.fillStyle = '#f5c451';
    ctx.fillText('FERRAMENTAS', 80, 146);
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.font = '400 24px Arial, Helvetica, sans-serif';
    ctx.fillText('Ferramentas • Ferragens • Soluções', 80, 190);

    // "Profissional parceiro" pill
    ctx.save();
    const pillText = 'PROFISSIONAL PARCEIRO';
    ctx.font = '700 22px Arial, Helvetica, sans-serif';
    const pillW = ctx.measureText(pillText).width + 48;
    _cardRoundRect(ctx, 80, 235, pillW, 48, 24);
    ctx.fillStyle = 'rgba(245,196,81,0.16)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(245,196,81,0.55)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#f5c451';
    ctx.textBaseline = 'middle';
    ctx.fillText(pillText, 104, 259);
    ctx.restore();

    // Decorative circle
    ctx.save();
    ctx.strokeStyle = 'rgba(245,196,81,0.18)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(W - 140, 170, 170, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(W - 140, 170, 120, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();

    // Name
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 72px Arial, Helvetica, sans-serif';
    ctx.textBaseline = 'alphabetic';
    const nameY = 360;
    _cardWrapText(ctx, nome, 80, nameY, W - 160, 82, 2);

    // Main content card
    const cardX = 70;
    const cardY = 480;
    const cardW = W - 140;
    const cardH = 920;
    ctx.save();
    ctx.shadowColor = 'rgba(23,33,28,0.10)';
    ctx.shadowBlur = 24;
    ctx.shadowOffsetY = 8;
    _cardRoundRect(ctx, cardX, cardY, cardW, cardH, 18);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = '#e2e2dc';
    ctx.lineWidth = 2;
    _cardRoundRect(ctx, cardX, cardY, cardW, cardH, 18);
    ctx.stroke();

    // Segment badge
    const segColors = _cardSegmentColor(segmento);
    ctx.font = '700 28px Arial, Helvetica, sans-serif';
    const segText = segmento.toUpperCase();
    const segW = ctx.measureText(segText).width + 56;
    const segX = cardX + 60;
    const segY = cardY + 60;
    const segH = 54;
    const segGrd = ctx.createLinearGradient(segX, segY, segX, segY + segH);
    segGrd.addColorStop(0, segColors[0]);
    segGrd.addColorStop(1, segColors[1]);
    _cardRoundRect(ctx, segX, segY, segW, segH, 10);
    ctx.fillStyle = segGrd;
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.textBaseline = 'middle';
    ctx.fillText(segText, segX + 28, segY + segH / 2 + 1);

    // Rating
    const ratingY = segY + segH + 55;
    if (nota > 0) {
        ctx.font = '42px Arial, sans-serif';
        ctx.fillStyle = '#d39a00';
        const starStr = [1,2,3,4,5].map(i => (nota >= i - 0.25 ? '★' : '☆')).join('');
        ctx.fillText(starStr, segX, ratingY);
        const starW = ctx.measureText(starStr).width;
        ctx.fillStyle = '#17211c';
        ctx.font = '700 30px Arial, Helvetica, sans-serif';
        ctx.fillText(nota.toFixed(1).replace('.', ','), segX + starW + 16, ratingY);
        if (total > 0) {
            ctx.fillStyle = '#78827d';
            ctx.font = '400 26px Arial, Helvetica, sans-serif';
            ctx.fillText(`(${total} avaliações)`, segX + starW + 90, ratingY);
        }
    } else {
        ctx.fillStyle = '#8a938e';
        ctx.font = '400 26px Arial, Helvetica, sans-serif';
        ctx.fillText('Avaliações coletadas pela Cabral Ferramentas', segX, ratingY);
    }

    // Description
    let curY = ratingY + 70;
    if (desc) {
        ctx.fillStyle = '#5a6560';
        ctx.font = '400 34px Arial, Helvetica, sans-serif';
        ctx.textBaseline = 'alphabetic';
        curY = _cardWrapText(ctx, desc, segX, curY, cardW - 120, 48, 4);
        curY += 20;
    }

    // Divider
    curY = Math.max(curY, cardY + 360);
    ctx.strokeStyle = '#ecece7';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(segX, curY);
    ctx.lineTo(cardX + cardW - 60, curY);
    ctx.stroke();
    curY += 55;

    // Info rows
    function drawInfo(icon, label, value) {
        if (!value) return;
        ctx.fillStyle = '#0b7a4f';
        ctx.font = '700 28px Arial, Helvetica, sans-serif';
        ctx.fillText(icon, segX, curY);
        ctx.fillStyle = '#78827d';
        ctx.font = '600 24px Arial, Helvetica, sans-serif';
        ctx.fillText(label.toUpperCase(), segX + 52, curY);
        ctx.fillStyle = '#17211c';
        ctx.font = '400 36px Arial, Helvetica, sans-serif';
        curY = _cardWrapText(ctx, value, segX + 52, curY + 46, cardW - 170, 48, 2);
        curY += 28;
    }

    drawInfo('☎', 'Telefone', tel);
    drawInfo('📍', 'Região de atendimento', regiao);
    drawInfo('★', 'Experiência', exp);

    // Contact CTA block
    const ctaY = cardY + cardH - 170;
    _cardRoundRect(ctx, segX, ctaY, cardW - 120, 110, 12);
    ctx.fillStyle = '#eef7f2';
    ctx.fill();
    ctx.strokeStyle = '#b7d8c8';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#1f5f43';
    ctx.font = '700 28px Arial, Helvetica, sans-serif';
    ctx.textBaseline = 'middle';
    const ctaText = contatoRaw && !/^[0-9()+\s-]{10,}$/.test(contatoRaw) && contatoRaw.includes('@')
        ? `Contato: ${contatoRaw}`
        : (tel ? `Contato: ${tel}` : 'Consulte contato na Cabral Ferramentas');
    ctx.fillText('Precisa desse serviço? Fale com este profissional.', segX + 28, ctaY + 38);
    ctx.fillStyle = '#5a6560';
    ctx.font = '400 26px Arial, Helvetica, sans-serif';
    ctx.fillText(ctaText, segX + 28, ctaY + 76);

    // Footer band
    const footY = 1460;
    ctx.fillStyle = '#17211c';
    ctx.fillRect(0, footY, W, H - footY);
    ctx.fillStyle = '#f5c451';
    ctx.fillRect(0, footY, W, 6);

    ctx.fillStyle = '#ffffff';
    ctx.font = '800 40px Arial, Helvetica, sans-serif';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText('Profissional parceiro Cabral Ferramentas', 80, footY + 90);

    ctx.fillStyle = '#b9c2bd';
    ctx.font = '400 26px Arial, Helvetica, sans-serif';
    ctx.fillText('Indicação de confiança • Taubaté e região', 80, footY + 140);
    ctx.fillText('WhatsApp: (12) 99714-4504  •  www.cabralferramentas.com.br', 80, footY + 182);

    // Footer logo text right
    ctx.textAlign = 'right';
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 34px Arial, Helvetica, sans-serif';
    ctx.fillText('CABRAL', W - 80, footY + 110);
    ctx.fillStyle = '#f5c451';
    ctx.fillText('FERRAMENTAS', W - 80, footY + 152);
    ctx.textAlign = 'left';

    // Bottom note
    ctx.fillStyle = '#7f8a85';
    ctx.font = '400 20px Arial, Helvetica, sans-serif';
    ctx.fillText('A Cabral Ferramentas divulga o contato. Negociação e execução são responsabilidade das partes.', 80, footY + 245);

    return canvas;
}

window.gerarCartaoProfissional = function (id) {
    const prof = getProfissionais().find(p => p.id === id);
    if (!prof) { showToast('Profissional não encontrado'); return; }
    const canvas = buildProfissionalCartao(prof);
    const modal = document.getElementById('cartaoProfModal');
    modal.classList.add('active');

    // wire buttons (idempotent by replacing onclick)
    document.getElementById('cartaoProfModalClose').onclick = () => modal.classList.remove('active');
    document.getElementById('cartaoProfCloseBtn').onclick = () => modal.classList.remove('active');

    document.getElementById('cartaoProfDownloadBtn').onclick = () => {
        const a = document.createElement('a');
        const safe = String(prof.nome || 'profissional').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-+|-+$/g, '').toLowerCase();
        a.download = `cartao-${safe || 'profissional'}.png`;
        a.href = canvas.toDataURL('image/png');
        a.click();
    };

    document.getElementById('cartaoProfPrintBtn').onclick = () => {
        const dataUrl = canvas.toDataURL('image/png');
        const win = window.open('', '_blank');
        if (!win) { showToast('Permita pop-ups para imprimir o cartão.'); return; }
        win.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>Cartão - ${escapeHtml4(prof.nome || 'Profissional')}</title>
<style>
  @page { size: A4 portrait; margin: 0; }
  html, body { margin: 0; padding: 0; background: #fff; }
  body { display:flex; align-items:flex-start; justify-content:center; }
  img { width: 210mm; height: 297mm; display:block; }
  @media print { body { display:block; } img { width:210mm; height:297mm; } }
</style></head><body>
<img src="${dataUrl}" alt="Cartão do profissional">
<script>window.onload=function(){ setTimeout(function(){ window.print(); }, 300); };<' + '/script>
</body></html>`);
        win.document.close();
    };
};

let _avaliacaoModalReady = false;
let _avaliacaoSelecionada = 0;

function paintAvaliacaoStars(value, hoverValue) {
    const v = Math.max(0, Math.min(5, Number(hoverValue || value) || 0));
    document.querySelectorAll('#avaliacaoStarsPicker .avaliacao-star-btn').forEach(btn => {
        const n = Number(btn.dataset.value) || 0;
        const on = n <= v;
        btn.classList.toggle('is-active', on && !hoverValue);
        btn.classList.toggle('is-hover', on && !!hoverValue);
        const icon = btn.querySelector('i');
        if (icon) icon.className = on ? 'fas fa-star' : 'far fa-star';
    });
    const hint = document.getElementById('avaliacaoHint');
    if (hint) {
        hint.textContent = value
            ? `Nota selecionada: ${value} de 5 estrela${value > 1 ? 's' : ''}.`
            : 'Selecione uma nota de 1 a 5 estrelas.';
    }
}

function updateAvaliacaoResumo() {
    const resumo = document.getElementById('avaliacaoResumo');
    const select = document.getElementById('avaliacaoProfissional');
    if (!resumo || !select) return;
    const id = parseInt(select.value, 10);
    const prof = getProfissionais().find(p => p.id === id);
    if (!prof) {
        resumo.style.display = 'none';
        resumo.innerHTML = '';
        return;
    }
    const nota = Math.max(0, Math.min(5, Number(prof.avaliacao) || 0));
    const total = Math.max(0, parseInt(prof.avaliacoes, 10) || 0);
    const notaTexto = nota > 0 ? nota.toFixed(1).replace('.', ',') : 'sem nota';
    const totalTexto = total === 1 ? '1 avaliação' : `${total} avaliações`;
    let proj = '';
    if (_avaliacaoSelecionada > 0) {
        const novoTotal = total + 1;
        const novaNota = ((nota * total) + _avaliacaoSelecionada) / novoTotal;
        proj = `<br><strong>Após salvar:</strong> ${novaNota.toFixed(1).replace('.', ',')} (${novoTotal} ${novoTotal === 1 ? 'avaliação' : 'avaliações'})`;
    }
    resumo.style.display = '';
    resumo.innerHTML = `<strong>${escapeHtml4(prof.nome || 'Profissional')}</strong> (${escapeHtml4(prof.segmento || 'Sem segmento')})<br>Atual: <strong>${notaTexto}</strong> · ${totalTexto}${proj}`;
}

function fillAvaliacaoProfissionais() {
    const select = document.getElementById('avaliacaoProfissional');
    if (!select) return;
    const current = select.value;
    const pros = getProfissionais().slice().sort((a, b) => String(a.nome || '').localeCompare(String(b.nome || ''), 'pt-BR'));
    select.innerHTML = '<option value="">Selecione o profissional...</option>' +
        pros.map(p => {
            const seg = p.segmento ? ` — ${p.segmento}` : '';
            return `<option value="${p.id}">${escapeHtml4((p.nome || 'Profissional') + seg)}</option>`;
        }).join('');
    if (current && pros.some(p => String(p.id) === String(current))) select.value = current;
}

function initAvaliacaoModal() {
    const modal = document.getElementById('avaliacaoModal');
    if (!modal || _avaliacaoModalReady) return;
    _avaliacaoModalReady = true;

    function reset() {
        _avaliacaoSelecionada = 0;
        const select = document.getElementById('avaliacaoProfissional');
        if (select) select.value = '';
        document.getElementById('avaliacaoStarsGroup').style.display = 'none';
        document.getElementById('avaliacaoResumo').style.display = 'none';
        document.getElementById('avaliacaoResumo').innerHTML = '';
        paintAvaliacaoStars(0);
    }

    function open() {
        fillAvaliacaoProfissionais();
        reset();
        modal.classList.add('active');
    }

    function close() { modal.classList.remove('active'); }

    document.getElementById('btnAddAvaliacao')?.addEventListener('click', open);
    document.getElementById('avaliacaoModalClose')?.addEventListener('click', close);
    document.getElementById('avaliacaoCancelBtn')?.addEventListener('click', close);

    document.getElementById('avaliacaoProfissional')?.addEventListener('change', () => {
        const has = !!document.getElementById('avaliacaoProfissional').value;
        document.getElementById('avaliacaoStarsGroup').style.display = has ? '' : 'none';
        _avaliacaoSelecionada = 0;
        paintAvaliacaoStars(0);
        updateAvaliacaoResumo();
    });

    document.querySelectorAll('#avaliacaoStarsPicker .avaliacao-star-btn').forEach(btn => {
        btn.addEventListener('mouseenter', () => paintAvaliacaoStars(_avaliacaoSelecionada, Number(btn.dataset.value) || 0));
        btn.addEventListener('mouseleave', () => paintAvaliacaoStars(_avaliacaoSelecionada));
        btn.addEventListener('click', () => {
            _avaliacaoSelecionada = Number(btn.dataset.value) || 0;
            paintAvaliacaoStars(_avaliacaoSelecionada);
            updateAvaliacaoResumo();
        });
    });

    document.getElementById('avaliacaoSaveBtn')?.addEventListener('click', async () => {
        const id = parseInt(document.getElementById('avaliacaoProfissional').value, 10);
        if (!id) { showToast('Selecione o profissional'); return; }
        if (!_avaliacaoSelecionada) { showToast('Selecione uma nota de 1 a 5 estrelas'); return; }

        const prof = getProfissionais().find(p => p.id === id);
        if (!prof) { showToast('Profissional não encontrado'); return; }

        const notaAtual = Math.max(0, Math.min(5, Number(prof.avaliacao) || 0));
        const totalAtual = Math.max(0, parseInt(prof.avaliacoes, 10) || 0);
        const novoTotal = totalAtual + 1;
        const novaNota = Math.round((((notaAtual * totalAtual) + _avaliacaoSelecionada) / novoTotal) * 10) / 10;

        const btn = document.getElementById('avaliacaoSaveBtn');
        if (btn) btn.disabled = true;
        try {
            const { error } = await adminDb(SUPABASE_PROFISSIONAIS_TABLE)
                .update({ avaliacao: novaNota, avaliacoes: novoTotal })
                .eq('id', id);
            if (error) {
                showToast('Erro ao salvar avaliação: ' + profErrorMessage(error));
                return;
            }
            prof.avaliacao = novaNota;
            prof.avaliacoes = novoTotal;
            renderProfissionais();
            showToast(`Avaliação salva! ${prof.nome} agora tem ${novaNota.toFixed(1).replace('.', ',')} (${novoTotal} ${novoTotal === 1 ? 'avaliação' : 'avaliações'}).`);
            close();
        } finally {
            if (btn) btn.disabled = false;
        }
    });
}

// ===========================
// Problemas (vinculos de produtos para a busca IA)
// ===========================
let _problemasCache = [];
let _problemasLoaded = false;
let _problemaLinks = new Map();       // problema_id -> Set(produto_id)
let _produtoProblemas = new Map();    // produto_id -> Set(problema_id)
let _problemaProdutosCatalog = [];    // { id, codigo, nome }
let _selectedProblemaProdutosPrincipal = [];
let _selectedProblemaProdutosComplementar = [];
const _problemaSelection = new Set();
let _problemaMsgTouched = false;

function gerarMensagemIaProblema(titulo) {
    const t = String(titulo || '').trim();
    if (!t) return '';
    const lower = t.charAt(0).toLowerCase() + t.slice(1);
    return `Aqui estão produtos para ${lower} e itens relacionados para a execução do trabalho.`;
}

const SEED_PROBLEMA_TITULOS = [
    'Furadeira não fura concreto',
    'Tomada não funciona',
    'Porta range ou fecha difícil',
    'Pneu de carrinho furado',
    'Tinta descascando',
    'Parafuso não aperta'
];

function getProblemas() {
    return _problemasCache;
}

function normalizeProblemaText(value) {
    return String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
}

function parseProblemaKeywords(value) {
    return String(value || '')
        .split(',')
        .map(x => x.trim().toLowerCase())
        .filter(Boolean)
        .slice(0, 30);
}

async function loadProblemaProdutosCatalog(force) {
    if (_problemaProdutosCatalog.length && !force) return _problemaProdutosCatalog;
    const PAGE_SIZE = 1000;
    let all = [];
    let from = 0;
    try {
        while (true) {
            const { data, error } = await adminDb(SUPABASE_PRODUCTS_TABLE)
                .select('id, codigo, nome')
                .order('nome', { ascending: true })
                .range(from, from + PAGE_SIZE - 1);
            if (error) { console.error('Erro ao carregar produtos para problemas:', error); break; }
            if (!data || data.length === 0) break;
            all = all.concat(data);
            if (data.length < PAGE_SIZE) break;
            from += PAGE_SIZE;
        }
        _problemaProdutosCatalog = all;
    } catch (e) {
        console.error('Erro ao carregar produtos para problemas:', e);
        _problemaProdutosCatalog = all;
    }
    return _problemaProdutosCatalog;
}

async function loadProblemas(force) {
    if (_problemasLoaded && !force) return _problemasCache;
    _problemasLoaded = false;

    let [problemasRes, linksRes] = await Promise.all([
        adminDb(SUPABASE_PROBLEMS_TABLE).select('*').order('titulo', { ascending: true }),
        adminDb(SUPABASE_PRODUCT_PROBLEMS_TABLE).select('produto_id, problema_id, tipo, ordem')
    ]);
    if (linksRes.error && /tipo|ordem/i.test(String(linksRes.error.message || linksRes.error.details || ''))) {
        // fallback progressivo
        let r = await adminDb(SUPABASE_PRODUCT_PROBLEMS_TABLE).select('produto_id, problema_id, tipo');
        if (r.error) r = await adminDb(SUPABASE_PRODUCT_PROBLEMS_TABLE).select('produto_id, problema_id');
        linksRes = r;
    }
    await loadProblemaProdutosCatalog();

    if (problemasRes.error) {
        showToast('Erro ao carregar problemas: ' + profErrorMessage(problemasRes.error));
        _problemasCache = [];
    } else {
        _problemasCache = (problemasRes.data || []).slice().sort((a, b) =>
            String(a.titulo || '').localeCompare(String(b.titulo || ''), 'pt-BR', { sensitivity: 'base' })
        );
    }

    _problemaLinks = new Map();
    _produtoProblemas = new Map();
    if (!linksRes.error && Array.isArray(linksRes.data)) {
        const sortedLinks = (linksRes.data || []).slice().sort((a,b) => (parseInt(a.ordem,10)||0) - (parseInt(b.ordem,10)||0));
        for (const l of sortedLinks) {
            const pid = parseInt(l.problema_id, 10);
            const prodId = parseInt(l.produto_id, 10);
            if (!pid || !prodId) continue;
            const tipo = String(l.tipo || 'principal').toLowerCase() === 'complementar' ? 'complementar' : 'principal';
            if (!_problemaLinks.has(pid)) _problemaLinks.set(pid, { principal: [], complementar: [] });
            if (!_produtoProblemas.has(prodId)) _produtoProblemas.set(prodId, new Set());
            const arr = _problemaLinks.get(pid)[tipo];
            if (!arr.includes(prodId)) arr.push(prodId);
            _produtoProblemas.get(prodId).add(pid);
        }
    }

    _problemasLoaded = true;
    return _problemasCache;
}

function updateProblemasToolbar() {
    const count = _problemaSelection.size;
    const label = document.getElementById('problemasSelectionCount');
    if (label) label.textContent = count + ' selecionado(s)';

    const editBtn = document.getElementById('problemaEditSelectedBtn');
    const removeBtn = document.getElementById('problemaRemoveSelectedBtn');
    if (editBtn) {
        editBtn.disabled = false;
        editBtn.classList.toggle('is-disabled', count !== 1);
        editBtn.title = count === 1 ? 'Editar problema selecionado' : 'Marque 1 problema para editar';
    }
    if (removeBtn) {
        removeBtn.disabled = false;
        removeBtn.classList.toggle('is-disabled', count === 0);
        removeBtn.title = count > 0 ? 'Remover problemas selecionados' : 'Marque um ou mais problemas para remover';
    }

    const all = document.getElementById('problemasSelectAll');
    if (all) {
        const visible = getProblemasFiltrados();
        const total = visible.length;
        const selectedVisible = visible.filter(p => _problemaSelection.has(p.id)).length;
        all.checked = total > 0 && selectedVisible === total;
        all.indeterminate = selectedVisible > 0 && selectedVisible < total;
    }
}

window.toggleProblemaSelecionado = function (id, checked) {
    const num = parseInt(id, 10);
    if (checked) _problemaSelection.add(num); else _problemaSelection.delete(num);
    const row = document.querySelector(`#problemasTableBody tr[data-id="${num}"]`);
    if (row) row.classList.toggle('is-selected', checked);
    updateProblemasToolbar();
};

function getProblemasFiltrados() {
    const q = normalizeProblemaText(document.getElementById('problemaSearch')?.value || '');
    if (!q) return _problemasCache.slice();
    return _problemasCache.filter(p => {
        const keywords = Array.isArray(p.palavras_chave) ? p.palavras_chave.join(' ') : String(p.palavras_chave || '');
        const hay = [p.titulo, p.descricao, keywords, p.dica_cabral, p.mensagem_ia].map(x => normalizeProblemaText(x)).join(' ');
        return hay.includes(q);
    });
}

window.toggleTodosProblemas = function (checked) {
    const visible = getProblemasFiltrados();
    if (checked) visible.forEach(p => _problemaSelection.add(p.id));
    else visible.forEach(p => _problemaSelection.delete(p.id));
    renderProblemas();
};

function renderProblemas() {
    const tbody = document.getElementById('problemasTableBody');
    const empty = document.getElementById('problemasEmpty');
    const table = document.getElementById('problemasTable');
    if (!tbody) return;

    // drop selection ids that no longer exist
    const existing = new Set(_problemasCache.map(p => p.id));
    for (const id of Array.from(_problemaSelection)) {
        if (!existing.has(id)) _problemaSelection.delete(id);
    }

    const q = normalizeProblemaText(document.getElementById('problemaSearch')?.value || '');
    const list = getProblemasFiltrados();

    if (!list.length) {
        tbody.innerHTML = '';
        if (table) table.style.display = 'none';
        if (empty) {
            empty.style.display = '';
            const p = empty.querySelector('p');
            const span = empty.querySelector('span');
            if (q && _problemasCache.length) {
                if (p) p.textContent = 'Nenhum problema encontrado';
                if (span) span.textContent = 'Tente outro termo na busca.';
            } else {
                if (p) p.textContent = 'Nenhum problema cadastrado';
                if (span) span.textContent = 'Cadastre um problema e vincule os produtos que o resolvem.';
            }
        }
        updateProblemasToolbar();
        return;
    }
    if (table) table.style.display = '';
    if (empty) empty.style.display = 'none';

    tbody.innerHTML = list.map((p, i) => {
        const link = _problemaLinks.get(p.id) || { principal: [], complementar: [] };
        const principais = Array.isArray(link.principal) ? link.principal : Array.from(link.principal || []);
        const complementares = Array.isArray(link.complementar) ? link.complementar : Array.from(link.complementar || []);
        const totalProdutos = principais.length + complementares.length;
        const keywords = Array.isArray(p.palavras_chave) ? p.palavras_chave.join(', ') : String(p.palavras_chave || '');
        const ativo = p.ativo !== false;
        const checked = _problemaSelection.has(p.id);
        const dica = String(p.dica_cabral || '').trim();
        return `<tr data-id="${p.id}" class="${checked ? 'is-selected' : ''}">
            <td><input type="checkbox" ${checked ? 'checked' : ''} onchange="toggleProblemaSelecionado(${p.id}, this.checked)"></td>
            <td style="color:var(--text-muted);font-size:0.8rem;">${i + 1}</td>
            <td>
                <strong style="font-size:0.84rem;">${escapeHtml4(p.titulo || '—')}</strong>
                ${p.descricao ? `<div style="color:var(--text-muted);font-size:0.73rem;margin-top:2px;white-space:normal;word-break:break-word;">${escapeHtml4(p.descricao)}</div>` : ''}
            </td>
            <td><span class="problema-keywords" title="${escapeHtml4(keywords)}">${escapeHtml4(keywords || '—')}</span></td>
            <td style="font-size:0.78rem;color:var(--text-secondary);white-space:normal;word-break:break-word;">${dica ? escapeHtml4(dica) : '<span style="color:var(--text-muted);">—</span>'}</td>
            <td><span class="product-count-badge" title="Principais / Complementares">${principais.length}/${complementares.length}</span></td>
            <td>
                <label class="toggle-switch small">
                    <input type="checkbox" ${ativo ? 'checked' : ''} onchange="toggleProblemaAtivo(${p.id}, this.checked)">
                    <span class="toggle-slider"></span>
                </label>
            </td>
        </tr>`;
    }).join('');
    updateProblemasToolbar();
}

function openProblemaForm() {
    const modal = document.getElementById('problemaFormModal');
    if (modal) {
        modal.classList.add('active');
        document.body.style.overflow = 'hidden';
    }
}

function closeProblemaForm() {
    const modal = document.getElementById('problemaFormModal');
    if (modal) {
        modal.classList.remove('active');
        document.body.style.overflow = '';
    }
}

function resetProblemaForm() {
    const set = (id, v) => { const el = document.getElementById(id); if (el) el.value = v; };
    set('problemaId', '');
    set('problemaTitulo', '');
    set('problemaDescricao', '');
    set('problemaPalavras', '');
    set('problemaMensagemIA', '');
    set('problemaDicaCabral', '');
    _problemaMsgTouched = false;
    set('problemaProdSearchPrincipal', '');
    set('problemaProdSearchComplementar', '');
    const ativo = document.getElementById('problemaAtivo');
    if (ativo) ativo.checked = true;
    const title = document.getElementById('problemaFormTitle');
    if (title) title.textContent = 'Nova dor';
    const submit = document.getElementById('problemaSubmitBtn');
    if (submit) submit.innerHTML = '<i class="fas fa-check"></i> Salvar';
    ['Principal','Complementar'].forEach(tipo => {
        const results = document.getElementById('problemaProdResults' + tipo);
        if (results) { results.innerHTML = ''; results.classList.remove('is-open'); }
    });
    _selectedProblemaProdutosPrincipal = [];
    _selectedProblemaProdutosComplementar = [];
    renderSelectedProblemaProdutos('principal');
    renderSelectedProblemaProdutos('complementar');
    closeProblemaForm();
}

function getSelectedProblemaList(tipo) {
    return tipo === 'complementar' ? _selectedProblemaProdutosComplementar : _selectedProblemaProdutosPrincipal;
}
function setSelectedProblemaList(tipo, arr) {
    if (tipo === 'complementar') _selectedProblemaProdutosComplementar = arr;
    else _selectedProblemaProdutosPrincipal = arr;
}

function renderSelectedProblemaProdutos(tipo) {
    tipo = tipo === 'complementar' ? 'complementar' : 'principal';
    const wrap = document.getElementById(tipo === 'complementar' ? 'problemaProdSelectedComplementar' : 'problemaProdSelectedPrincipal');
    if (!wrap) return;
    const ids = getSelectedProblemaList(tipo);
    const selected = ids.map(id => _problemaProdutosCatalog.find(p => p.id === id)).filter(Boolean);
    if (!selected.length) {
        wrap.innerHTML = `<span class="problema-empty-hint">${tipo === 'complementar' ? 'Nenhum produto complementar selecionado' : 'Nenhum produto principal selecionado'}</span>`;
        return;
    }
    wrap.innerHTML = selected.map(p => `<span class="problema-chip" title="${escapeHtml4(p.nome || '')}">
        <code>${escapeHtml4(p.codigo || '')}</code>
        <span>${escapeHtml4(p.nome || '')}</span>
        <button type="button" data-remove="${p.id}" data-tipo="${tipo}" title="Remover"><i class="fas fa-xmark"></i></button>
    </span>`).join('');
}

function renderProblemaProdResults(tipo, term) {
    tipo = tipo === 'complementar' ? 'complementar' : 'principal';
    const box = document.getElementById(tipo === 'complementar' ? 'problemaProdResultsComplementar' : 'problemaProdResultsPrincipal');
    if (!box) return;
    const q = normalizeProblemaText(term);
    if (!q) {
        box.innerHTML = '';
        box.classList.remove('is-open');
        return;
    }
    const selectedAll = new Set([..._selectedProblemaProdutosPrincipal, ..._selectedProblemaProdutosComplementar]);
    const list = _problemaProdutosCatalog
        .filter(p => !selectedAll.has(p.id))
        .filter(p => normalizeProblemaText(p.nome).includes(q) || normalizeProblemaText(p.codigo).includes(q))
        .slice(0, 20);
    if (!list.length) {
        box.innerHTML = '<div class="problema-empty-hint">Nenhum produto encontrado.</div>';
        box.classList.add('is-open');
        return;
    }
    box.innerHTML = list.map(p => `<button type="button" class="problema-prod-option" data-add="${p.id}" data-tipo="${tipo}">
        <code>${escapeHtml4(p.codigo || '')}</code>
        <span>${escapeHtml4(p.nome || '')}</span>
    </button>`).join('');
    box.classList.add('is-open');
}

function addProblemaProduto(id, tipo) {
    tipo = tipo === 'complementar' ? 'complementar' : 'principal';
    const prodId = parseInt(id, 10);
    if (!prodId) return;
    const list = getSelectedProblemaList(tipo);
    const other = getSelectedProblemaList(tipo === 'complementar' ? 'principal' : 'complementar');
    // se já está na outra lista, move para esta
    if (other.includes(prodId)) {
        setSelectedProblemaList(tipo === 'complementar' ? 'principal' : 'complementar', other.filter(x => x !== prodId));
        renderSelectedProblemaProdutos(tipo === 'complementar' ? 'principal' : 'complementar');
    }
    if (list.includes(prodId)) return;
    list.push(prodId);
    const input = document.getElementById(tipo === 'complementar' ? 'problemaProdSearchComplementar' : 'problemaProdSearchPrincipal');
    if (input) { input.value = ''; input.focus(); }
    const box = document.getElementById(tipo === 'complementar' ? 'problemaProdResultsComplementar' : 'problemaProdResultsPrincipal');
    if (box) { box.innerHTML = ''; box.classList.remove('is-open'); }
    renderSelectedProblemaProdutos(tipo);
}

function removeProblemaProduto(id, tipo) {
    tipo = tipo === 'complementar' ? 'complementar' : 'principal';
    const prodId = parseInt(id, 10);
    setSelectedProblemaList(tipo, getSelectedProblemaList(tipo).filter(x => x !== prodId));
    renderSelectedProblemaProdutos(tipo);
}

window.editProblema = function (id) {
    const p = getProblemas().find(x => x.id === id);
    if (!p) return;
    document.getElementById('problemaId').value = p.id;
    document.getElementById('problemaTitulo').value = p.titulo || '';
    document.getElementById('problemaDescricao').value = p.descricao || '';
    document.getElementById('problemaPalavras').value = (Array.isArray(p.palavras_chave) ? p.palavras_chave : []).join(', ');
    const savedMsg = String(p.mensagem_ia || '').trim();
    const msgEl = document.getElementById('problemaMensagemIA');
    if (savedMsg) {
        msgEl.value = savedMsg;
        _problemaMsgTouched = true;
    } else {
        msgEl.value = gerarMensagemIaProblema(p.titulo || '');
        _problemaMsgTouched = false;
    }
    document.getElementById('problemaDicaCabral').value = p.dica_cabral || '';
    document.getElementById('problemaAtivo').checked = p.ativo !== false;
    document.getElementById('problemaFormTitle').textContent = 'Editar dor';
    document.getElementById('problemaSubmitBtn').innerHTML = '<i class="fas fa-check"></i> Atualizar';
    const link = _problemaLinks.get(p.id) || { principal: [], complementar: [] };
    if (link instanceof Set || Array.isArray(link)) {
        _selectedProblemaProdutosPrincipal = Array.from(link);
        _selectedProblemaProdutosComplementar = [];
    } else {
        _selectedProblemaProdutosPrincipal = Array.isArray(link.principal) ? link.principal.slice() : Array.from(link.principal || []);
        _selectedProblemaProdutosComplementar = Array.isArray(link.complementar) ? link.complementar.slice() : Array.from(link.complementar || []);
    }
    renderSelectedProblemaProdutos('principal');
    renderSelectedProblemaProdutos('complementar');
    openProblemaForm();
    document.getElementById('problemaTitulo')?.focus();
};

window.toggleProblemaAtivo = async function (id, checked) {
    const p = getProblemas().find(x => x.id === id);
    if (!p) return;
    try {
        const { error } = await adminDb(SUPABASE_PROBLEMS_TABLE).update({ ativo: !!checked }).eq('id', id);
        if (error) { showToast('Erro ao atualizar: ' + profErrorMessage(error)); return; }
        p.ativo = !!checked;
        showToast(checked ? 'Problema ativado' : 'Problema desativado');
    } catch (e) {
        showToast('Erro ao atualizar: ' + e.message);
    }
};

window.deleteProblema = async function (id) {
    const p = getProblemas().find(x => x.id === id);
    if (!p || !confirm(`Excluir o problema "${p.titulo}"?`)) return;
    try {
        const { error: errLinks } = await adminDb(SUPABASE_PRODUCT_PROBLEMS_TABLE).delete().eq('problema_id', id);
        if (errLinks) throw errLinks;
        const { error } = await adminDb(SUPABASE_PROBLEMS_TABLE).delete().eq('id', id);
        if (error) throw error;
        _problemasCache = _problemasCache.filter(x => x.id !== id);
        _problemaLinks.delete(id);
        _problemaSelection.delete(id);
        renderProblemas();
        showToast('Problema excluído');
    } catch (e) {
        showToast('Erro ao excluir: ' + profErrorMessage(e));
    }
};

async function removerProblemasSelecionados() {
    const ids = Array.from(_problemaSelection);
    if (!ids.length) { showToast('Selecione pelo menos um problema'); return; }
    const msg = ids.length === 1
        ? `Excluir o problema selecionado?`
        : `Excluir ${ids.length} problemas selecionados?`;
    if (!confirm(msg)) return;

    try {
        const { error: errLinks } = await adminDb(SUPABASE_PRODUCT_PROBLEMS_TABLE)
            .delete().in('problema_id', ids);
        if (errLinks) throw errLinks;
        const { error } = await adminDb(SUPABASE_PROBLEMS_TABLE)
            .delete().in('id', ids);
        if (error) throw error;

        _problemasCache = _problemasCache.filter(x => !_problemaSelection.has(x.id));
        ids.forEach(id => { _problemaLinks.delete(id); _problemaSelection.delete(id); });
        renderProblemas();
        showToast(ids.length === 1 ? 'Problema excluído' : `${ids.length} problemas excluídos`);
    } catch (e) {
        showToast('Erro ao excluir: ' + profErrorMessage(e));
    }
}

function editarProblemaSelecionado() {
    const ids = Array.from(_problemaSelection);
    if (ids.length !== 1) { showToast('Selecione apenas 1 problema para editar'); return; }
    editProblema(ids[0]);
}

async function renderProdutoProblemasReadonly(produtoId) {
    const group = document.getElementById('prodProblemasGroup');
    const chips = document.getElementById('prodProblemasChips');
    if (!group || !chips) return;
    await loadProblemas();
    const ids = _produtoProblemas.get(parseInt(produtoId, 10)) || new Set();
    const list = _problemasCache.filter(p => ids.has(p.id));
    if (!list.length) {
        group.style.display = 'none';
        chips.innerHTML = '';
        return;
    }
    group.style.display = '';
    chips.innerHTML = list.map(p => `<span class="problema-chip">${escapeHtml4(p.titulo || '')}</span>`).join('');
}

async function abrirModalLimparExemplos() {
    const modal = document.getElementById('limparExemplosModal');
    const list = document.getElementById('limparExemplosList');
    if (!modal || !list) return;

    list.innerHTML = '<div class="limpar-exemplos-empty"><i class="fas fa-spinner fa-spin"></i> Carregando...</div>';
    modal.classList.add('active');
    document.body.style.overflow = 'hidden';

    try {
        const { data, error } = await adminDb(SUPABASE_PROBLEMS_TABLE).select('id, titulo, ativo');
        if (error) throw error;

        const exemplos = (data || [])
            .filter(p => SEED_PROBLEMA_TITULOS.includes(String(p.titulo || '').trim()))
            .sort((a, b) => (parseInt(a.id, 10) || 0) - (parseInt(b.id, 10) || 0));

        const confirmBtn = document.getElementById('limparExemplosConfirm');
        if (confirmBtn) confirmBtn.disabled = exemplos.length === 0;

        if (!exemplos.length) {
            list.innerHTML = '<div class="limpar-exemplos-empty">Nenhum problema de exemplo encontrado.</div>';
            return;
        }

        list.innerHTML = exemplos.map(p => `<label class="limpar-exemplo-item">
            <input type="checkbox" value="${p.id}">
            <span>${escapeHtml4(p.titulo || '')}</span>
            ${p.ativo === false ? '<small>(inativo)</small>' : ''}
        </label>`).join('');
    } catch (e) {
        list.innerHTML = '<div class="limpar-exemplos-empty">Erro ao carregar exemplos.</div>';
        showToast('Erro ao carregar exemplos: ' + profErrorMessage(e));
        const confirmBtn = document.getElementById('limparExemplosConfirm');
        if (confirmBtn) confirmBtn.disabled = true;
    }
}

function fecharModalLimparExemplos() {
    document.getElementById('limparExemplosModal')?.classList.remove('active');
    document.body.style.overflow = '';
}

async function confirmarLimpezaExemplos() {
    const list = document.getElementById('limparExemplosList');
    const boxes = Array.from(list?.querySelectorAll('input[type="checkbox"]') || []);
    const ids = boxes.filter(b => b.checked).map(b => parseInt(b.value, 10)).filter(Boolean);
    if (!ids.length) { showToast('Selecione pelo menos um exemplo'); return; }
    if (!confirm(`Remover ${ids.length} exemplo(s) selecionado(s)?`)) return;

    const btn = document.getElementById('limparExemplosConfirm');
    if (btn) btn.disabled = true;
    try {
        const { error: errLinks } = await adminDb(SUPABASE_PRODUCT_PROBLEMS_TABLE)
            .delete().in('problema_id', ids);
        if (errLinks) throw errLinks;

        const { error: errProblemas } = await adminDb(SUPABASE_PROBLEMS_TABLE)
            .delete().in('id', ids);
        if (errProblemas) throw errProblemas;

        showToast(`${ids.length} exemplo(s) removido(s)`);
        fecharModalLimparExemplos();
        await loadProblemas(true);
        renderProblemas();
    } catch (e) {
        showToast('Erro ao remover exemplos: ' + profErrorMessage(e));
    } finally {
        if (btn) btn.disabled = false;
    }
}

function initProblemasPage() {
    const form = document.getElementById('problemaForm');
    if (!form) return;

    document.getElementById('problemaNovaDorBtn')?.addEventListener('click', () => {
        resetProblemaForm();
        const title = document.getElementById('problemaFormTitle');
        if (title) title.textContent = 'Nova dor';
        openProblemaForm();
        document.getElementById('problemaTitulo')?.focus();
    });
    document.getElementById('problemaCancelBtn')?.addEventListener('click', resetProblemaForm);
    document.getElementById('problemaFormClose')?.addEventListener('click', resetProblemaForm);
    document.getElementById('problemaFormModal')?.addEventListener('click', (e) => {
        if (e.target.id === 'problemaFormModal') resetProblemaForm();
    });
    document.getElementById('problemaLimparExemplosBtn')?.addEventListener('click', abrirModalLimparExemplos);
    document.getElementById('problemaEditSelectedBtn')?.addEventListener('click', editarProblemaSelecionado);
    document.getElementById('problemaRemoveSelectedBtn')?.addEventListener('click', removerProblemasSelecionados);
    document.getElementById('problemaSearch')?.addEventListener('input', () => renderProblemas());

    document.querySelector('.sidebar-link[data-page="problemas"]')?.addEventListener('click', () => {
        resetProblemaForm();
    });

    document.getElementById('limparExemplosClose')?.addEventListener('click', fecharModalLimparExemplos);
    document.getElementById('limparExemplosCancel')?.addEventListener('click', fecharModalLimparExemplos);
    document.getElementById('limparExemplosConfirm')?.addEventListener('click', confirmarLimpezaExemplos);
    document.getElementById('limparExemplosSelectAll')?.addEventListener('click', () => {
        const boxes = Array.from(document.getElementById('limparExemplosList')?.querySelectorAll('input[type="checkbox"]') || []);
        const allChecked = boxes.length > 0 && boxes.every(b => b.checked);
        boxes.forEach(b => { b.checked = !allChecked; });
    });

    const tituloInput = document.getElementById('problemaTitulo');
    const msgInput = document.getElementById('problemaMensagemIA');
    msgInput?.addEventListener('input', () => {
        _problemaMsgTouched = msgInput.value.trim().length > 0;
    });
    tituloInput?.addEventListener('input', () => {
        if (!_problemaMsgTouched && msgInput) {
            msgInput.value = gerarMensagemIaProblema(tituloInput.value);
        }
    });

    const wireProdutoSearch = (tipo) => {
        const suffix = tipo === 'complementar' ? 'Complementar' : 'Principal';
        const searchInput = document.getElementById('problemaProdSearch' + suffix);
        searchInput?.addEventListener('input', (e) => renderProblemaProdResults(tipo, e.target.value));
        document.getElementById('problemaProdResults' + suffix)?.addEventListener('click', (e) => {
            const btn = e.target.closest('[data-add]');
            if (btn) addProblemaProduto(btn.dataset.add, btn.dataset.tipo || tipo);
        });
        document.getElementById('problemaProdSelected' + suffix)?.addEventListener('click', (e) => {
            const btn = e.target.closest('[data-remove]');
            if (btn) removeProblemaProduto(btn.dataset.remove, btn.dataset.tipo || tipo);
        });
    };
    wireProdutoSearch('principal');
    wireProdutoSearch('complementar');

    document.getElementById('prodProblemasOpenBtn')?.addEventListener('click', () => {
        if (typeof closeProductModal === 'function') closeProductModal();
        const link = document.querySelector('.sidebar-link[data-page="problemas"]');
        link?.click();
    });

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const titulo = document.getElementById('problemaTitulo').value.trim();
        if (!titulo) { showToast('Informe o título do problema'); return; }

        const payload = {
            titulo,
            descricao: document.getElementById('problemaDescricao').value.trim() || null,
            palavras_chave: parseProblemaKeywords(document.getElementById('problemaPalavras').value),
            mensagem_ia: document.getElementById('problemaMensagemIA').value.trim() || null,
            dica_cabral: document.getElementById('problemaDicaCabral').value.trim() || null,
            ativo: document.getElementById('problemaAtivo').checked
        };

        const id = parseInt(document.getElementById('problemaId').value, 10);
        const btn = document.getElementById('problemaSubmitBtn');
        if (btn) btn.disabled = true;
        async function saveProblemaPayload(tablePayload) {
            if (id) {
                const { error } = await adminDb(SUPABASE_PROBLEMS_TABLE).update(tablePayload).eq('id', id);
                return { problemaId: id, error };
            }
            const { data, error } = await adminDb(SUPABASE_PROBLEMS_TABLE).insert(tablePayload);
            const inserted = Array.isArray(data) ? data[0] : data;
            return { problemaId: parseInt(inserted?.id, 10), error };
        }

        try {
            let { problemaId, error: saveErr } = await saveProblemaPayload(payload);
            if (saveErr && /mensagem_ia|dica_cabral/i.test(String(saveErr.message || saveErr.details || ''))) {
                const fallback = { ...payload };
                delete fallback.mensagem_ia;
                delete fallback.dica_cabral;
                ({ problemaId, error: saveErr } = await saveProblemaPayload(fallback));
                if (!saveErr) showToast('Problema salvo, mas falta rodar o SQL da mensagem_ia no Supabase.');
            }
            if (saveErr) throw saveErr;
            if (!problemaId) throw new Error('Não foi possível obter o ID do problema');

            const { error: errDel } = await adminDb(SUPABASE_PRODUCT_PROBLEMS_TABLE)
                .delete().eq('problema_id', problemaId);
            if (errDel) throw errDel;

            const rows = [
                ..._selectedProblemaProdutosPrincipal.map((produto_id, i) => ({ produto_id, problema_id: problemaId, tipo: 'principal', ordem: i })),
                ..._selectedProblemaProdutosComplementar.map((produto_id, i) => ({ produto_id, problema_id: problemaId, tipo: 'complementar', ordem: i }))
            ];
            if (rows.length) {
                let { error: errIns } = await adminDb(SUPABASE_PRODUCT_PROBLEMS_TABLE).insert(rows);
                if (errIns && /tipo|ordem/i.test(String(errIns.message || errIns.details || ''))) {
                    // fallback progressivo para banco sem colunas novas
                    const rowsSemOrdem = rows.map(({ produto_id, problema_id, tipo }) => ({ produto_id, problema_id, tipo }));
                    let r = await adminDb(SUPABASE_PRODUCT_PROBLEMS_TABLE).insert(rowsSemOrdem);
                    if (r.error && /tipo/i.test(String(r.error.message || r.error.details || ''))) {
                        const rowsMin = rows.map(({ produto_id, problema_id }) => ({ produto_id, problema_id }));
                        r = await adminDb(SUPABASE_PRODUCT_PROBLEMS_TABLE).insert(rowsMin);
                        if (!r.error) showToast('Problema salvo, mas falta rodar o SQL do tipo/ordem no Supabase.');
                    }
                    errIns = r.error;
                }
                if (errIns) throw errIns;
            }

            showToast(id ? 'Problema atualizado!' : 'Problema cadastrado!');
            resetProblemaForm();
            await loadProblemas(true);
            renderProblemas();
        } catch (e) {
            showToast('Erro ao salvar: ' + profErrorMessage(e));
        } finally {
            if (btn) btn.disabled = false;
        }
    });
}

// ===========================
// Init: Load from Supabase
// ===========================
(async function initDashboard() {
    // Listeners dos modais são independentes dos dados: registrar antes de
    // qualquer await garante que os botões funcionem mesmo se uma consulta falhar.
    initPopupModal();
    initProblemasPage();
    initProfissionalModal();
    initAvaliacaoModal();

    await Promise.all([loadProductCount(), loadCategories(), loadSubcategories(), loadQuotes(), loadVisitors(), loadViews(), loadPopups(), loadProfissionais()]);
    renderCategories();
    renderSubcategories();
    renderQuotes();
    renderClients();
    renderMetrics();
    renderPopups();
    updateProfSegmentFilter();
    renderProfissionais();
    updateCategorySelects();
    updateSubcategorySelects();
    updateCharts('30d');
    const kpiRow = document.querySelector('.kpi-row');
    if (kpiRow) animateKPIs();

    updateQuoteBadges();
})();

function updateQuoteBadges() {
    const pending = getQuotes().filter(q => q.status !== 'entregue' && q.status !== 'cancelado').length;

    // Sidebar badge
    const sidebarBadge = document.getElementById('sidebarQuoteBadge');
    if (sidebarBadge) {
        sidebarBadge.textContent = pending;
        sidebarBadge.style.display = pending > 0 ? 'flex' : 'none';
    }

    // Bell notification badge
    const notifBadge = document.getElementById('notifBadge');
    if (notifBadge) {
        notifBadge.textContent = pending;
        notifBadge.style.display = pending > 0 ? 'flex' : 'none';
    }
}

// Poll for new quotes every 5s (lightweight count query)
let _lastQuoteCount = 0;
setInterval(async () => {
    try {
        const { count } = await adminDb(SUPABASE_QUOTES_TABLE)
            .select('id', { count: 'exact', head: true })
            .not('status', 'in', ['entregue', 'cancelado']);
        const pending = count || 0;
        const sidebarBadge = document.getElementById('sidebarQuoteBadge');
        if (sidebarBadge) {
            sidebarBadge.textContent = pending;
            sidebarBadge.style.display = pending > 0 ? 'flex' : 'none';
        }
        const notifBadge = document.getElementById('notifBadge');
        if (notifBadge) {
            notifBadge.textContent = pending;
            notifBadge.style.display = pending > 0 ? 'flex' : 'none';
        }
        // Detect new quotes
        if (_lastQuoteCount > 0 && pending > _lastQuoteCount) {
            const diff = pending - _lastQuoteCount;
            await loadQuotes();
            showToast(`${diff} novo(s) orçamento(s) recebido(s)!`);
            const orcPage = document.getElementById('orcamentosPage');
            if (orcPage && !orcPage.classList.contains('hidden')) {
                renderQuotes(document.getElementById('statusFilter')?.value || 'all');
            }
        }
        _lastQuoteCount = pending;
    } catch(e) {}
}, 5000);

// ===========================
// AI Search Notifications (green toast)
// ===========================
let _aiSearchBadgeCount = 0;
let _lastAiSearchCount = parseInt(localStorage.getItem('cabral_ai_last_seen') || '0', 10) || 0;

function showAiSearchToast() {
    const existing = document.querySelector('.ai-search-toast');
    if (existing) return;

    const toast = document.createElement('div');
    toast.className = 'toast ai-search-toast';
    toast.innerHTML = `<i class="fas fa-magnifying-glass-chart"></i> Há novas buscas no Assistente IA. <span style="text-decoration:underline;font-weight:700;margin-left:2px;">Ver Buscas IA</span>`;
    toast.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: #25d366;
        border: 1px solid #1ebe58;
        color: #fff;
        padding: 14px 22px;
        border-radius: 12px;
        font-size: 0.9rem;
        font-weight: 600;
        display: flex;
        align-items: center;
        gap: 10px;
        z-index: 3100;
        box-shadow: 0 8px 30px rgba(37, 211, 102, 0.4);
        animation: slideInRight 0.3s ease-out;
        max-width: 90vw;
        cursor: pointer;
    `;
    toast.addEventListener('click', goToAiSearchPage);
    document.body.appendChild(toast);
}

function hideAiSearchToast() {
    const toast = document.querySelector('.ai-search-toast');
    if (toast) toast.remove();
}

function goToAiSearchPage() {
    hideAiSearchToast();
    _aiSearchBadgeCount = 0;
    localStorage.setItem('cabral_ai_last_seen', String(_lastAiSearchCount));
    const sidebarBadge = document.getElementById('sidebarAiBadge');
    if (sidebarBadge) { sidebarBadge.style.display = 'none'; sidebarBadge.textContent = '0'; }
    const link = document.querySelector('.sidebar-link[data-page="buscasia"]');
    if (link) link.click();
}

// Keyframes for slideInRight (fallback inject)
const _styleEl = document.createElement('style');
_styleEl.textContent = `@keyframes slideInRight { from { opacity:0; transform: translateX(30px);} to { opacity:1; transform: translateX(0);} }`;
document.head.appendChild(_styleEl);

async function pollAiSearchCount() {
    try {
        const { count } = await adminDb(SUPABASE_AI_SEARCHES_TABLE)
            .select('id', { count: 'exact', head: true });
        const current = count || 0;
        const lastSeen = parseInt(localStorage.getItem('cabral_ai_last_seen') || '0', 10) || 0;

        const sidebarBadge = document.getElementById('sidebarAiBadge');

        // Any unread searches? Show persistent toast + badge
        if (current > lastSeen) {
            const diff = current - lastSeen;
            _aiSearchBadgeCount = diff;
            showAiSearchToast();
            if (sidebarBadge) {
                sidebarBadge.textContent = diff;
                sidebarBadge.style.display = 'flex';
            }
        } else {
            _aiSearchBadgeCount = 0;
            hideAiSearchToast();
            if (sidebarBadge) { sidebarBadge.style.display = 'none'; sidebarBadge.textContent = '0'; }
        }

        _lastAiSearchCount = current;
    } catch (e) {}
}

// Poll every 7s
setInterval(pollAiSearchCount, 7000);

// Reset badge when visiting Buscas IA page
document.addEventListener('click', (e) => {
    const link = e.target.closest('.sidebar-link[data-page="buscasia"]');
    if (!link) return;
    if (_aiSearchLogLoaded) {
        setTimeout(() => loadAiSearchLog(), 0);
    }
    hideAiSearchToast();
    _aiSearchBadgeCount = 0;
    localStorage.setItem('cabral_ai_last_seen', String(_lastAiSearchCount));
    const sidebarBadge = document.getElementById('sidebarAiBadge');
    if (sidebarBadge) { sidebarBadge.style.display = 'none'; sidebarBadge.textContent = '0'; }
});

// Start polling after initial load
setTimeout(pollAiSearchCount, 10000);
