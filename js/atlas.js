/* ==========================================================================
   UNIPATH — INTERACTIVE AUSTRALASIA ATLAS & TUITION/RANK VISUAL CHARTS
   Powers the clickable SVG campus map and interactive university bar charts
   ========================================================================== */

window.UniAtlas = {
  selectedCity: 'Melbourne',
  chartMode: 'tuition', // 'tuition' | 'rank'

  CITY_META: {
    Sydney: {
      country: 'Australia',
      state: 'New South Wales',
      visaTier: 'Metro · 2–3 Yr 485',
      searchKey: 'Sydney',
      blurb: 'Australia’s largest harbour metropolis, home to USYD, UNSW, UTS, and intensive English colleges.'
    },
    Melbourne: {
      country: 'Australia',
      state: 'Victoria',
      visaTier: 'Metro · 2–3 Yr 485',
      searchKey: 'Melbourne',
      blurb: 'Ranked among the world’s top student cities — Parkville sandstone quads, RMIT design studios, and Monash campuses.'
    },
    Canberra: {
      country: 'Australia',
      state: 'ACT',
      visaTier: 'Cat 2 Regional · +1 Yr',
      searchKey: 'Canberra',
      blurb: 'Australia’s national capital and home to ANU, offering +1 year regional post-study work visa eligibility.'
    },
    Brisbane: {
      country: 'Australia',
      state: 'Queensland',
      visaTier: 'Metro · 2–3 Yr 485',
      searchKey: 'Brisbane',
      blurb: 'Subtropical riverside campus hub anchored by The University of Queensland (UQ) and warm year-round living.'
    },
    Auckland: {
      country: 'New Zealand',
      state: 'North Island',
      visaTier: '3 Yr Open Post-Study',
      searchKey: 'Auckland',
      blurb: 'New Zealand’s commercial and academic centre featuring UoA, AUT, and NZQA Category 1 English academies.'
    },
    Wellington: {
      country: 'New Zealand',
      state: 'North Island',
      visaTier: '3 Yr Open Post-Study',
      searchKey: 'Wellington',
      blurb: 'Compact creative capital on Cook Strait, home to Victoria University of Wellington and public policy programs.'
    },
    Christchurch: {
      country: 'New Zealand',
      state: 'South Island',
      visaTier: '3 Yr Open Post-Study',
      searchKey: 'Christchurch',
      blurb: 'South Island’s engineering and innovation city, anchored by the University of Canterbury’s Ilam campus.'
    },
    Dunedin: {
      country: 'New Zealand',
      state: 'South Island',
      visaTier: '3 Yr Open Post-Study',
      searchKey: 'Dunedin',
      blurb: 'New Zealand’s quintessential collegiate town with the lowest living costs and University of Otago’s historic quad.'
    }
  },

  init() {
    this.selectCity(this.selectedCity);
    this.renderChart();
  },

  selectCountryTab(country) {
    document.querySelectorAll('.atlas-country-tab').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.country === country);
    });

    const auLand = document.getElementById('atlas-land-au');
    const nzLand = document.getElementById('atlas-land-nz');
    if (auLand) auLand.classList.toggle('is-highlighted', country === 'Australia' || country === 'all');
    if (nzLand) nzLand.classList.toggle('is-highlighted', country === 'New Zealand' || country === 'all');

    if (country === 'Australia' && this.CITY_META[this.selectedCity]?.country !== 'Australia') {
      this.selectCity('Melbourne');
    } else if (country === 'New Zealand' && this.CITY_META[this.selectedCity]?.country !== 'New Zealand') {
      this.selectCity('Auckland');
    }
  },

  selectCity(cityName) {
    const meta = this.CITY_META[cityName];
    if (!meta) return;
    this.selectedCity = cityName;

    // Highlight active pin on SVG
    document.querySelectorAll('.atlas-city-node').forEach(node => {
      node.classList.toggle('active', node.dataset.city === cityName);
    });

    const panel = document.getElementById('atlas-city-dossier');
    if (!panel) return;

    const institutions = (window.UniData?.institutions || []).filter(inst =>
      inst.city.toLowerCase().includes(meta.searchKey.toLowerCase())
    );

    const colCity = (window.UniCostLiving?.cities || []).find(
      c => c.name.toLowerCase() === cityName.toLowerCase()
    );
    const totalCol = colCity ? (colCity.rent + colCity.food + colCity.transport + colCity.entertain) : null;
    const currency = colCity ? colCity.currency : (meta.country === 'Australia' ? 'AUD' : 'NZD');
    const flag = meta.country === 'Australia' ? '🇦🇺' : '🇳🇿';

    panel.innerHTML = `
      <div class="atlas-dossier-head">
        <div>
          <span class="atlas-city-eyebrow">${flag} ${meta.country} · ${meta.state}</span>
          <h3 class="atlas-city-title">${cityName}</h3>
        </div>
        <span class="atlas-visa-pill">${meta.visaTier}</span>
      </div>

      <p style="font-size: 0.86rem; color: var(--text-secondary); line-height: 1.55;">${meta.blurb}</p>

      <div class="atlas-city-metrics">
        <div class="atlas-metric-box">
          <div class="atlas-metric-val">${institutions.length}</div>
          <div class="atlas-metric-lbl">Institutions</div>
        </div>
        <div class="atlas-metric-box">
          <div class="atlas-metric-val">${colCity ? `${currency} $${colCity.rent}` : '—'}</div>
          <div class="atlas-metric-lbl">Avg Rent / mo</div>
        </div>
        <div class="atlas-metric-box">
          <div class="atlas-metric-val">${totalCol ? `${currency} $${totalCol.toLocaleString()}` : '—'}</div>
          <div class="atlas-metric-lbl">Total Living / mo</div>
        </div>
      </div>

      <div class="atlas-inst-list">
        ${institutions.slice(0, 4).map(inst => `
          <div class="atlas-inst-item" onclick="UniExplorer.showModal('${inst.id}')">
            <img src="${inst.image}" alt="${inst.shortName}" class="atlas-inst-thumb" loading="lazy" />
            <div class="atlas-inst-info">
              <div class="atlas-inst-name">${inst.shortName} — ${inst.name}</div>
              <div class="atlas-inst-sub">
                ${inst.worldRank ? `QS #${inst.worldRank} · ` : 'English Academy · '}
                ${inst.tuitionCurrency} $${inst.tuitionLocal.toLocaleString()}${inst.type === 'language' ? '/wk' : '/yr'}
              </div>
            </div>
            <i data-lucide="chevron-right" style="width: 16px; height: 16px; color: var(--text-muted);"></i>
          </div>
        `).join('')}
      </div>

      <div style="display: flex; gap: 0.6rem; margin-top: auto;">
        <button class="btn btn-primary btn-sm" style="flex: 1;" onclick="UniExplorer.filterByCity('${meta.searchKey}')">
          <i data-lucide="filter" style="width: 14px; height: 14px;"></i> Show ${cityName} in Grid
        </button>
        <button class="btn btn-secondary btn-sm" onclick="UniExplorer.filterByCountry('${meta.country}')">
          All ${meta.country === 'Australia' ? 'AU' : 'NZ'}
        </button>
      </div>
    `;

    if (window.lucide) window.lucide.createIcons();
  },

  setChartMode(mode) {
    this.chartMode = mode;
    document.querySelectorAll('.chart-mode-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.mode === mode);
    });
    this.renderChart();
  },

  renderChart() {
    const container = document.getElementById('tuition-bars-list');
    if (!container || !window.UniData) return;

    const unis = window.UniData.institutions
      .filter(i => i.type === 'university')
      .slice();

    if (this.chartMode === 'rank') {
      unis.sort((a, b) => (a.worldRank || 999) - (b.worldRank || 999));
    } else {
      unis.sort((a, b) => a.tuitionLocal - b.tuitionLocal);
    }

    const maxTuition = Math.max(...unis.map(u => u.tuitionLocal));

    container.innerHTML = unis.map(u => {
      const flag = u.country === 'Australia' ? '🇦🇺' : '🇳🇿';
      const pct = this.chartMode === 'tuition'
        ? Math.round((u.tuitionLocal / maxTuition) * 100)
        : Math.max(12, Math.round(100 - ((u.worldRank || 450) / 480) * 85));

      const fillClass = u.isElite ? 'is-elite' : (u.country === 'New Zealand' ? 'is-nz' : '');
      const metaLabel = this.chartMode === 'tuition'
        ? `${u.tuitionCurrency} $${(u.tuitionLocal / 1000).toFixed(1)}k`
        : `QS #${u.worldRank}`;

      return `
        <div class="tuition-bar-row" onclick="UniExplorer.showModal('${u.id}')" title="${u.name} — Click for details">
          <div class="tbar-name">
            <span>${flag}</span>
            <span>${u.shortName}</span>
          </div>
          <div class="tbar-track">
            <div class="tbar-fill ${fillClass}" style="width: ${pct}%;"></div>
          </div>
          <div class="tbar-meta">${metaLabel}</div>
        </div>
      `;
    }).join('');
  }
};
