// === Active nav link tracking ===
const sections = document.querySelectorAll('.section');
const navLinks = document.querySelectorAll('.nav-link');

const observerOptions = {
    root: null,
    rootMargin: '-20% 0px -60% 0px',
    threshold: 0
};

const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            navLinks.forEach(link => link.classList.remove('active'));
            const activeLink = document.querySelector(`.nav-link[href="#${entry.target.id}"]`);
            if (activeLink) activeLink.classList.add('active');
        }
    });
}, observerOptions);

sections.forEach(section => observer.observe(section));

// === Smooth scroll for nav links ===
navLinks.forEach(link => {
    link.addEventListener('click', (e) => {
        e.preventDefault();
        const targetId = link.getAttribute('href').substring(1);
        const target = document.getElementById(targetId);
        if (target) {
            target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
    });
});

// === Zoomable figures (migration plan screenshot) ===
document.addEventListener('click', (e) => {
    const fig = e.target.closest('.zoomable-figure');
    if (fig) {
        const modal = document.getElementById('zoomModal');
        const content = document.getElementById('zoomContent');
        const inner = fig.querySelector('svg, img');
        if (!modal || !content || !inner) return;
        content.innerHTML = '';
        content.appendChild(inner.cloneNode(true));
        modal.classList.remove('hidden');
        return;
    }
    if (e.target.id === 'zoomClose' || e.target.id === 'zoomModal') {
        const modal = document.getElementById('zoomModal');
        if (modal) modal.classList.add('hidden');
    }
});

document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
        const modal = document.getElementById('zoomModal');
        if (modal && !modal.classList.contains('hidden')) modal.classList.add('hidden');
    }
});

// === Architecture diagram interactive definitions ===
const ARCH_DEFINITIONS = {
    exporter: {
        title: 'Exporter',
        text: 'An Exporter is a process that runs alongside a third-party system and translates its internal metrics into the Prometheus exposition format, exposing them at a <code>/metrics</code> endpoint. Used when the system doesn\'t natively support Prometheus — e.g. <code>node_exporter</code> for OS/hardware metrics, <code>mysqld_exporter</code> for MySQL, <code>blackbox_exporter</code> for probing endpoints.'
    },
    pushgateway: {
        title: 'Pushgateway',
        text: 'The Pushgateway is an intermediary service for short-lived or batch jobs that finish before Prometheus would scrape them. Instead of being scraped, these jobs <em>push</em> their final metrics to the Pushgateway, which Prometheus then scrapes normally. It is intentionally not a general event store — only use it for job-level metrics.'
    },
    alertmanager: {
        title: 'Alertmanager',
        text: 'Alertmanager receives firing alerts from Prometheus (and other compatible sources), then deduplicates, groups, and routes them to receivers such as email, PagerDuty, Slack, or webhooks. It also handles <strong>silencing</strong> (muting specific alerts) and <strong>inhibition</strong> (suppressing lower-priority alerts when a higher-priority one is active).'
    }
};

// === Definition Modal (shared by arch + term clickables) ===
function openDefModal(title, html) {
    const modal = document.getElementById('defModal');
    document.getElementById('defModalTitle').textContent = title;
    document.getElementById('defModalBody').innerHTML = html;
    modal.classList.remove('hidden');
    modal.removeAttribute('aria-hidden');
}

function closeDefModal() {
    const modal = document.getElementById('defModal');
    modal.classList.add('hidden');
    modal.setAttribute('aria-hidden', 'true');
}

document.getElementById('defModalClose').addEventListener('click', closeDefModal);
document.getElementById('defModal').addEventListener('click', (e) => {
    if (e.target === document.getElementById('defModal')) closeDefModal();
});

document.addEventListener('click', (e) => {
    const el = e.target.closest('.arch-clickable');
    if (!el) return;
    const term = el.dataset.archTerm;
    const def = ARCH_DEFINITIONS[term];
    if (!def) return;
    openDefModal(def.title, def.text);
});

// === Terminology chart interactive definitions ===
const TERM_DEFINITIONS = {
    metric: {
        title: 'Metric',
        text: 'A named measurement (e.g. <code>speed</code>). The metric name describes <em>what</em> is being measured. Combined with labels, it identifies a unique time series.'
    },
    label: {
        title: 'Label',
        text: 'Key-value pairs that add dimensions to a metric. Example: <code>{ plate = X48BG }</code>. Each unique label combination creates a distinct time series &mdash; here we have two cars, so two time series.'
    },
    sample: {
        title: 'Sample',
        text: 'A single data point: a <code>float64</code> value + a timestamp. Each dot on the chart is a sample. This is the atomic unit of data in Prometheus.'
    },
    timeseries: {
        title: 'Time Series',
        text: 'A stream of samples for one metric + label combination. Each colored line on the chart is a time series (e.g. <code>speed{plate=X48BG}</code>).'
    },
    scrape: {
        title: 'Scrape Interval',
        text: 'How often Prometheus pulls metrics from a target (default 15s&ndash;60s). It determines the temporal resolution of your data and how many samples are collected per minute.'
    },
    rangevector: {
        title: 'Range Vector',
        text: 'A set of time series containing a range of data points over time. In PromQL, a range vector is created by appending a time duration in square brackets to a selector &mdash; e.g. <code>http_requests_total[5m]</code> returns the samples from the last 5 minutes for each matching series. Functions like <code>rate()</code>, <code>increase()</code>, and <code>avg_over_time()</code> require a range vector as input.'
    },
    instantvector: {
        title: 'Instant Vector',
        text: 'A set of time series containing a single sample for each series, all sharing the same timestamp. In PromQL, a bare metric name like <code>http_requests_total</code> returns an instant vector &mdash; one current value per matching series. Most arithmetic, comparison, and aggregation operators work on instant vectors.'
    }
};

// Use event delegation so the handler works regardless of when the SVG mounts.
document.addEventListener('click', (e) => {
    const el = e.target.closest('.term-clickable');
    if (!el) return;
    const term = el.dataset.term;
    const def = TERM_DEFINITIONS[term];
    if (!def) return;
    openDefModal(def.title, def.text);
});

// === Calculator ===
function formatNumber(num) {
    if (num >= 1e12) return (num / 1e12).toFixed(1) + 'T';
    if (num >= 1e9) return (num / 1e9).toFixed(1) + 'B';
    if (num >= 1e6) return (num / 1e6).toFixed(1) + 'M';
    if (num >= 1e3) return (num / 1e3).toFixed(1) + 'K';
    return num.toFixed(0);
}

function formatBytes(bytes) {
    if (bytes >= 1e12) return (bytes / 1e12).toFixed(1) + ' TB';
    if (bytes >= 1e9) return (bytes / 1e9).toFixed(1) + ' GB';
    if (bytes >= 1e6) return (bytes / 1e6).toFixed(1) + ' MB';
    return (bytes / 1e3).toFixed(1) + ' KB';
}

// === Cost Comparison Calculator ===

// Pricing constants (public list prices, 2025)
const PRICING = {
    // Elastic Serverless for Observability
    // Ingest: $0.09 per GB ingested
    // Storage: $0.019 per GB stored per month
    // Assumption: ~30 bytes/sample (consistent estimate used for both ingest and storage)
    elastic: {
        ingestPerGB: 0.09,
        storagePerGBMonth: 0.019,
        bytesPerSample: 30,
    },
    // Amazon Managed Prometheus — tiered ingest per 10M samples
    // Tier 1: first 2B samples/month  → $0.90 per 10M
    // Tier 2: next 250B samples/month → $0.35 per 10M
    // Tier 3: over 252B samples/month → $0.16 per 10M
    // Storage: $0.03 per GB stored per month
    // Assumption: ~30 bytes/sample on disk
    amp: {
        tiers: [
            { limit: 2e9,      pricePerTenM: 0.90 },
            { limit: 252e9,    pricePerTenM: 0.35 },
            { limit: Infinity, pricePerTenM: 0.16 }
        ],
        storagePerGBMonth: 0.03,
        bytesPerSample: 30,
    },
    // Grafana Cloud (Pro tier)
    // $8 per 1,000 active series/month — first 10,000 series included free
    grafana: {
        perThousandSeries: 8,
        freeTierSeries: 10000,
    }
};

function fmtCurrency(usd) {
    if (usd >= 1e6)   return '$' + (usd / 1e6).toFixed(2) + 'M';
    if (usd >= 10000) return '$' + Math.round(usd).toLocaleString();
    if (usd >= 100)   return '$' + usd.toFixed(0);
    if (usd >= 1)     return '$' + usd.toFixed(2);
    return '$' + usd.toFixed(4);
}

// AMP tiered ingest cost
function ampTieredIngest(totalSamples) {
    let cost = 0, remaining = totalSamples, prev = 0;
    for (const tier of PRICING.amp.tiers) {
        const tierSize = tier.limit - prev;
        const inTier = Math.min(remaining, tierSize);
        if (inTier <= 0) break;
        cost += (inTier / 1e7) * tier.pricePerTenM;
        remaining -= inTier;
        prev = tier.limit;
        if (remaining <= 0) break;
    }
    return cost;
}

function runCostCalc() {
    const samplesPerSec   = parseFloat(document.getElementById('costSamplesPerSec').value)  || 0;
    const activeSeries    = parseFloat(document.getElementById('costActiveSeries').value)   || 0;
    const retentionMonths = parseFloat(document.getElementById('costRetentionMonths').value) || 3;

    if (!samplesPerSec && !activeSeries) {
        document.getElementById('costResults').classList.add('hidden');
        return;
    }

    // Derive missing value (default scrape_interval = 15s → 1 sample/series/15s)
    const effectiveSPS    = samplesPerSec  || (activeSeries / 15);
    const effectiveSeries = activeSeries   || (samplesPerSec * 15);

    // Monthly volume (30 days)
    const secondsPerMonth = 86400 * 30;
    const samplesPerMonth = effectiveSPS * secondsPerMonth;

    // ── Elastic Serverless ──────────────────────────────────────────────
    // Ingest cost: GB ingested = samples/month × 30 B/sample
    const elasticIngestGB    = (samplesPerMonth * PRICING.elastic.bytesPerSample) / 1e9;
    const elasticIngestCost  = elasticIngestGB * PRICING.elastic.ingestPerGB;
    // Storage cost: total stored at steady state = monthly volume × retention months
    const elasticStorageGB   = elasticIngestGB * retentionMonths;
    const elasticStorageCost = elasticStorageGB * PRICING.elastic.storagePerGBMonth;
    const elasticTotal       = elasticIngestCost + elasticStorageCost;

    // ── Amazon Managed Prometheus ───────────────────────────────────────
    // Ingest: tiered per 10M samples/month
    const ampIngestCost  = ampTieredIngest(samplesPerMonth);
    // Storage: $0.03 per GB/month, estimate 30 bytes/sample
    const ampStoredSamples = samplesPerMonth * retentionMonths;
    const ampStorageGB     = (ampStoredSamples * PRICING.amp.bytesPerSample) / 1e9;
    const ampStorageCost   = ampStorageGB * PRICING.amp.storagePerGBMonth;
    const ampTotal         = ampIngestCost + ampStorageCost;

    // ── Grafana Cloud ───────────────────────────────────────────────────
    // Flat rate per 1K active series (not volume-based)
    const billableSeries = Math.max(0, effectiveSeries - PRICING.grafana.freeTierSeries);
    const grafanaTotal   = (billableSeries / 1000) * PRICING.grafana.perThousandSeries;

    // ── Render results ──────────────────────────────────────────────────
    document.getElementById('costElastic').textContent = fmtCurrency(elasticTotal);
    document.getElementById('costAMP').textContent     = fmtCurrency(ampTotal);
    document.getElementById('costGrafana').textContent = fmtCurrency(grafanaTotal);

    document.getElementById('costElasticBreakdown').innerHTML =
        `Ingest: ${fmtCurrency(elasticIngestCost)} &nbsp;·&nbsp; Storage: ${fmtCurrency(elasticStorageCost)}<br>` +
        `<small>${elasticIngestGB.toFixed(1)} GB ingest/mo · ${elasticStorageGB.toFixed(1)} GB stored (≈30 B/sample)</small>`;

    document.getElementById('costAMPBreakdown').innerHTML =
        `Ingest: ${fmtCurrency(ampIngestCost)} &nbsp;·&nbsp; Storage: ${fmtCurrency(ampStorageCost)}<br>` +
        `<small>${(samplesPerMonth / 1e9).toFixed(2)}B samples/mo · ${ampStorageGB.toFixed(1)} GB stored (≈30 B/sample)</small>`;

    document.getElementById('costGrafanaBreakdown').innerHTML =
        `<small>${Math.round(effectiveSeries).toLocaleString()} active series` +
        (PRICING.grafana.freeTierSeries > 0 ? ` (first ${(PRICING.grafana.freeTierSeries/1000).toFixed(0)}K free)` : '') +
        `</small>`;

    // Highlight cheapest
    const totals = [
        { id: 'cost-vendor-elastic', val: elasticTotal },
        { id: 'cost-vendor-amp',     val: ampTotal },
        { id: 'cost-vendor-grafana', val: grafanaTotal },
    ];
    const minVal = Math.min(...totals.map(t => t.val));
    document.querySelectorAll('.cost-vendor-card').forEach(el => el.classList.remove('cost-vendor-winner'));
    totals.forEach(t => {
        if (t.val === minVal) {
            document.querySelector('.' + t.id)?.classList.add('cost-vendor-winner');
        }
    });

    document.getElementById('costResults').classList.remove('hidden');
}

function resetCostCalc() {
    document.getElementById('costSamplesPerSec').value   = '';
    document.getElementById('costActiveSeries').value    = '';
    document.getElementById('costRetentionMonths').value = 3;
    document.getElementById('costResults').classList.add('hidden');
    document.querySelectorAll('.cost-vendor-card').forEach(el => el.classList.remove('cost-vendor-winner'));
}

// === Code block actions (copy + expand) ===
const COPY_SVG = `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="5" width="9" height="9" rx="1.5"/><path d="M11 5V3.5A1.5 1.5 0 0 0 9.5 2h-6A1.5 1.5 0 0 0 2 3.5v6A1.5 1.5 0 0 0 3.5 11H5"/></svg>`;
const CHECK_SVG = `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="2.5,8.5 6,12 13,4"/></svg>`;
const EXPAND_SVG = `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="10,2 14,2 14,6"/><polyline points="6,14 2,14 2,10"/><line x1="14" y1="2" x2="9" y2="7"/><line x1="2" y1="14" x2="7" y2="9"/></svg>`;

function getCodeText(block) {
    const code = block.querySelector('pre code');
    return code ? code.innerText : '';
}

function copyToClipboard(text, btn) {
    navigator.clipboard.writeText(text).then(() => {
        btn.innerHTML = CHECK_SVG;
        btn.classList.add('copied');
        setTimeout(() => {
            btn.innerHTML = COPY_SVG;
            btn.classList.remove('copied');
        }, 1800);
    });
}

document.querySelectorAll('.config-block').forEach(block => {
    const titleEl = block.querySelector('.config-title');
    if (!titleEl) return;

    const actions = document.createElement('div');
    actions.className = 'code-actions';

    const copyBtn = document.createElement('button');
    copyBtn.className = 'code-action-btn';
    copyBtn.setAttribute('aria-label', 'Copy to clipboard');
    copyBtn.setAttribute('title', 'Copy');
    copyBtn.innerHTML = COPY_SVG;
    copyBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        copyToClipboard(getCodeText(block), copyBtn);
    });

    const expandBtn = document.createElement('button');
    expandBtn.className = 'code-action-btn';
    expandBtn.setAttribute('aria-label', 'Expand');
    expandBtn.setAttribute('title', 'Expand');
    expandBtn.innerHTML = EXPAND_SVG;
    expandBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        const modal = document.getElementById('codeModal');
        document.getElementById('codeModalTitle').textContent = titleEl.childNodes[0]?.textContent?.trim() || '';
        document.getElementById('codeModalContent').textContent = getCodeText(block);
        modal.classList.remove('hidden');
        modal.removeAttribute('aria-hidden');
    });

    actions.appendChild(copyBtn);
    actions.appendChild(expandBtn);
    titleEl.appendChild(actions);
});

// Modal copy
document.getElementById('codeModalCopy').addEventListener('click', () => {
    const text = document.getElementById('codeModalContent').innerText;
    copyToClipboard(text, document.getElementById('codeModalCopy'));
});

// Modal close
function closeCodeModal() {
    const modal = document.getElementById('codeModal');
    modal.classList.add('hidden');
    modal.setAttribute('aria-hidden', 'true');
}

document.getElementById('codeModalClose').addEventListener('click', closeCodeModal);
document.getElementById('codeModal').addEventListener('click', (e) => {
    if (e.target === document.getElementById('codeModal')) closeCodeModal();
});

document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
        // Slide mode takes priority
        if (document.body.classList.contains('slide-mode')) {
            exitSlideMode();
            return;
        }
        const defModal = document.getElementById('defModal');
        if (defModal && !defModal.classList.contains('hidden')) {
            closeDefModal();
            return;
        }
        const codeModal = document.getElementById('codeModal');
        if (codeModal && !codeModal.classList.contains('hidden')) {
            closeCodeModal();
            return;
        }
    }
});

// === Slide / Presentation Mode ===
(function () {
    const presentBtn = document.getElementById('presentBtn');
    const slideContainer = document.getElementById('slideContainer');
    const slideViewport = document.getElementById('slideViewport');
    const slideCounter = document.getElementById('slideCounter');
    const slidePrev = document.getElementById('slidePrev');
    const slideNext = document.getElementById('slideNext');
    const slideExit = document.getElementById('slideExit');

    let currentSlide = 0;
    let totalSlides = 0;

    function buildSlides() {
        slideViewport.innerHTML = '';
        const sections = document.querySelectorAll('#content > .section');
        sections.forEach((section) => {
            // Exclude calculator section
            if (section.id === 'calculator') return;
            const frame = document.createElement('div');
            frame.className = 'slide-frame';
            frame.innerHTML = section.innerHTML;
            slideViewport.appendChild(frame);
        });
        totalSlides = slideViewport.querySelectorAll('.slide-frame').length;
    }

    function updateCounter() {
        const num = String(currentSlide + 1).padStart(2, '0');
        const total = String(totalSlides).padStart(2, '0');
        slideCounter.textContent = `${num} / ${total}`;
    }

    function showSlide(index) {
        const frames = slideViewport.querySelectorAll('.slide-frame');
        frames.forEach((f, i) => {
            f.classList.toggle('active', i === index);
        });
        currentSlide = index;
        updateCounter();
        slidePrev.disabled = index === 0;
        slideNext.disabled = index === totalSlides - 1;
    }

    window.enterSlideMode = function () {
        buildSlides();
        currentSlide = 0;
        showSlide(0);
        slideContainer.classList.remove('hidden');
        document.body.classList.add('slide-mode');
    };

    window.exitSlideMode = function () {
        slideContainer.classList.add('hidden');
        document.body.classList.remove('slide-mode');
        slideViewport.innerHTML = '';
    };

    function nextSlide() {
        if (currentSlide < totalSlides - 1) showSlide(currentSlide + 1);
    }

    function prevSlide() {
        if (currentSlide > 0) showSlide(currentSlide - 1);
    }

    // Event listeners
    presentBtn.addEventListener('click', enterSlideMode);
    slideExit.addEventListener('click', exitSlideMode);
    slidePrev.addEventListener('click', prevSlide);
    slideNext.addEventListener('click', nextSlide);

    document.addEventListener('keydown', (e) => {
        if (!document.body.classList.contains('slide-mode')) return;
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
            e.preventDefault();
            nextSlide();
        } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
            e.preventDefault();
            prevSlide();
        }
    });
})();
