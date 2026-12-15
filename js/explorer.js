/* ==========================================================================
   UNIPATH — INSTITUTION EXPLORER & DETAIL MODAL
   Supports Australia + New Zealand universities and language schools
   ========================================================================== */

window.UniExplorer = {
  currentFilters: {
    search: '',
    country: 'all',
    type: 'all',
    eliteOnly: false,
    maxTuition: 'all',
    sortBy: 'rank'
  },

  activePreset: 'all',

  init() {
    this.bindEvents();
    this.render();
  },

  filterByPreset(preset) {
    this.activePreset = preset;
    document.querySelectorAll('.filter-pill-btn').forEach(btn => {
      btn.classList.toggle('active', btn.getAttribute('data-preset') === preset);
    });

    const countrySelect = document.getElementById('filter-country');
    const typeSelect = document.getElementById('filter-type');
    const eliteToggle = document.getElementById('filter-elite');
    const tuitionSelect = document.getElementById('filter-tuition');

    this.currentFilters.search = '';
    const searchInput = document.getElementById('explorer-search');
    if (searchInput) searchInput.value = '';

    if (preset === 'all') {
      this.currentFilters.country = 'all';
      this.currentFilters.type = 'all';
      this.currentFilters.eliteOnly = false;
      this.currentFilters.maxTuition = 'all';
    } else if (preset === 'australia') {
      this.currentFilters.country = 'Australia';
      this.currentFilters.type = 'all';
      this.currentFilters.eliteOnly = false;
      this.currentFilters.maxTuition = 'all';
    } else if (preset === 'new-zealand') {
      this.currentFilters.country = 'New Zealand';
      this.currentFilters.type = 'all';
      this.currentFilters.eliteOnly = false;
      this.currentFilters.maxTuition = 'all';
    } else if (preset === 'go8') {
      this.currentFilters.country = 'Australia';
      this.currentFilters.type = 'university';
      this.currentFilters.eliteOnly = true;
      this.currentFilters.maxTuition = 'all';
    } else if (preset === 'nz8') {
      this.currentFilters.country = 'New Zealand';
      this.currentFilters.type = 'university';
      this.currentFilters.eliteOnly = true;
      this.currentFilters.maxTuition = 'all';
    } else if (preset === 'budget') {
      this.currentFilters.country = 'all';
      this.currentFilters.type = 'all';
      this.currentFilters.eliteOnly = false;
      this.currentFilters.maxTuition = '35000';
    } else if (preset === 'language') {
      this.currentFilters.country = 'all';
      this.currentFilters.type = 'language';
      this.currentFilters.eliteOnly = false;
      this.currentFilters.maxTuition = 'all';
    }

    if (countrySelect) countrySelect.value = this.currentFilters.country;
    if (typeSelect) typeSelect.value = this.currentFilters.type;
    if (eliteToggle) eliteToggle.checked = this.currentFilters.eliteOnly;
    if (tuitionSelect) tuitionSelect.value = this.currentFilters.maxTuition;

    this.render();
  },

  filterByCountry(country) {
    this.currentFilters.country = country;
    this.currentFilters.search = '';
    this.currentFilters.type = 'all';
    this.currentFilters.eliteOnly = false;
    this.currentFilters.maxTuition = 'all';

    const searchInput = document.getElementById('explorer-search');
    if (searchInput) searchInput.value = '';
    const countrySelect = document.getElementById('filter-country');
    const typeSelect = document.getElementById('filter-type');
    const eliteToggle = document.getElementById('filter-elite');
    const tuitionSelect = document.getElementById('filter-tuition');

    if (countrySelect) countrySelect.value = country;
    if (typeSelect) typeSelect.value = 'all';
    if (eliteToggle) eliteToggle.checked = false;
    if (tuitionSelect) tuitionSelect.value = 'all';

    const targetPreset = country.toLowerCase() === 'australia' ? 'australia' : (country.toLowerCase() === 'new zealand' ? 'new-zealand' : 'all');
    this.activePreset = targetPreset;
    document.querySelectorAll('.filter-pill-btn').forEach(btn => {
      btn.classList.toggle('active', btn.getAttribute('data-preset') === targetPreset);
    });

    this.render();
    const grid = document.getElementById('university-grid');
    if (grid) grid.scrollIntoView({ behavior: 'smooth', block: 'start' });
    if (window.App && window.App.showToast) {
      window.App.showToast(`Showing institutions in ${country}`);
    }
  },

  filterByCity(city) {
    const searchInput = document.getElementById('explorer-search');
    if (searchInput) {
      searchInput.value = city;
      this.currentFilters.search = city.toLowerCase();
    }
    this.currentFilters.country = 'all';
    this.currentFilters.type = 'all';
    this.currentFilters.eliteOnly = false;
    this.currentFilters.maxTuition = 'all';

    const countrySelect = document.getElementById('filter-country');
    const typeSelect = document.getElementById('filter-type');
    const eliteToggle = document.getElementById('filter-elite');
    const tuitionSelect = document.getElementById('filter-tuition');
    if (countrySelect) countrySelect.value = 'all';
    if (typeSelect) typeSelect.value = 'all';
    if (eliteToggle) eliteToggle.checked = false;
    if (tuitionSelect) tuitionSelect.value = 'all';

    this.activePreset = 'all';
    document.querySelectorAll('.filter-pill-btn').forEach(btn => {
      btn.classList.toggle('active', btn.getAttribute('data-preset') === 'all');
    });

    this.render();
    const grid = document.getElementById('university-grid');
    if (grid) grid.scrollIntoView({ behavior: 'smooth', block: 'start' });
    if (window.App && window.App.showToast) {
      window.App.showToast(`Showing institutions in ${city}`);
    }
  },

  bindEvents() {
    const searchInput = document.getElementById('explorer-search');
    const countrySelect = document.getElementById('filter-country');
    const typeSelect = document.getElementById('filter-type');
    const eliteToggle = document.getElementById('filter-elite');
    const tuitionSelect = document.getElementById('filter-tuition');
    const sortSelect = document.getElementById('filter-sort');

    if (searchInput) searchInput.addEventListener('input', (e) => {
      this.currentFilters.search = e.target.value.toLowerCase().trim();
      this.render();
    });

    if (countrySelect) countrySelect.addEventListener('change', (e) => {
      this.currentFilters.country = e.target.value;
      this.render();
    });

    if (typeSelect) typeSelect.addEventListener('change', (e) => {
      this.currentFilters.type = e.target.value;
      this.render();
    });

    if (eliteToggle) eliteToggle.addEventListener('change', (e) => {
      this.currentFilters.eliteOnly = e.target.checked;
      this.render();
    });

    if (tuitionSelect) tuitionSelect.addEventListener('change', (e) => {
      this.currentFilters.maxTuition = e.target.value;
      this.render();
    });

    if (sortSelect) sortSelect.addEventListener('change', (e) => {
      this.currentFilters.sortBy = e.target.value;
      this.render();
    });
  },

  getFilteredData() {
    let list = [...(window.UniData ? window.UniData.institutions : [])];

    if (this.currentFilters.search) {
      const q = this.currentFilters.search;
      list = list.filter(inst =>
        inst.name.toLowerCase().includes(q) ||
        inst.shortName.toLowerCase().includes(q) ||
        inst.city.toLowerCase().includes(q) ||
        (inst.state && inst.state.toLowerCase().includes(q)) ||
        inst.country.toLowerCase().includes(q) ||
        inst.programs.some(p => p.toLowerCase().includes(q))
      );
    }

    if (this.currentFilters.country !== 'all') {
      list = list.filter(inst => inst.country.toLowerCase() === this.currentFilters.country.toLowerCase());
    }

    if (this.currentFilters.type !== 'all') {
      list = list.filter(inst => inst.type === this.currentFilters.type);
    }

    if (this.currentFilters.eliteOnly) {
      list = list.filter(inst => inst.isElite);
    }

    if (this.currentFilters.maxTuition !== 'all') {
      const max = parseInt(this.currentFilters.maxTuition, 10);
      list = list.filter(inst => inst.tuitionLocal <= max);
    }

    list.sort((a, b) => {
      if (this.currentFilters.sortBy === 'rank') {
        if (a.worldRank === null && b.worldRank === null) return 0;
        if (a.worldRank === null) return 1;
        if (b.worldRank === null) return -1;
        return a.worldRank - b.worldRank;
      }
      if (this.currentFilters.sortBy === 'tuition-low') return a.tuitionLocal - b.tuitionLocal;
      if (this.currentFilters.sortBy === 'tuition-high') return b.tuitionLocal - a.tuitionLocal;
      if (this.currentFilters.sortBy === 'name') return a.name.localeCompare(b.name);
      return 0;
    });

    return list;
  },

  render() {
    const grid = document.getElementById('university-grid');
    const countBadge = document.getElementById('uni-results-count');
    if (!grid) return;

    const data = this.getFilteredData();
    const uniCount = data.filter(d => d.type === 'university').length;
    const langCount = data.filter(d => d.type === 'language').length;

    if (countBadge) {
      countBadge.innerHTML = `
        <span class="results-total-badge">${data.length} Institutions</span>
        <span class="results-sub-badge">${uniCount} universities · ${langCount} English academies</span>
      `;
    }

    if (data.length === 0) {
      grid.innerHTML = `
        <div class="empty-state-card" style="grid-column: 1 / -1;">
          <div class="empty-state-icon-wrap">
            <i data-lucide="compass" style="width: 34px; height: 34px;"></i>
          </div>
          <h3 class="empty-state-title">No institutions match these filters</h3>
          <p class="empty-state-desc">Try clearing the search query or widening your tuition and country criteria.</p>
          <button class="btn btn-primary" onclick="UniExplorer.filterByPreset('all')">
            <i data-lucide="refresh-cw" style="width: 15px; height: 15px;"></i> Reset Filters
          </button>
        </div>
      `;
      if (window.lucide) window.lucide.createIcons();
      return;
    }

    grid.innerHTML = data.map(inst => {
      const flagEmoji = inst.country === 'Australia' ? '🇦🇺' : '🇳🇿';
      const currencySymbol = inst.tuitionCurrency;
      const isLanguage = inst.type === 'language';

      const isTracked = window.UniDocuments && window.UniDocuments.getApplications
        ? window.UniDocuments.getApplications().some(a => a.institutionId === inst.id)
        : false;

      const isCompared = window.UniCompare ? window.UniCompare.isSelected(inst.id) : false;
      const isFav = window.UniFavorites ? window.UniFavorites.isFavorite(inst.id) : false;

      const tuitionFormatted = typeof inst.tuitionLocal === 'number'
        ? (inst.tuitionLocal >= 1000 ? (inst.tuitionLocal / 1000).toFixed(1) + 'k' : inst.tuitionLocal)
        : inst.tuitionLocal;

      let rankBadgeHtml = '';
      if (inst.worldRank) {
        const rankClass = inst.worldRank <= 20 ? 'rank-top20' : '';
        rankBadgeHtml = `<span class="uni-rank-badge ${rankClass}">#${inst.worldRank} QS World</span>`;
      } else {
        rankBadgeHtml = `<span class="uni-rank-badge rank-lang">English Academy</span>`;
      }

      return `
        <article class="uni-card">
          <div class="uni-card-header" onclick="UniExplorer.showModal('${inst.id}')" style="cursor: pointer;">
            <img src="${inst.image}" alt="${inst.name}" class="uni-card-img" loading="lazy" onerror="this.src='assets/images/campus_sydney.png'" />
            <div class="uni-card-overlay"></div>

            <div class="uni-card-top-badges">
              ${rankBadgeHtml}
              ${inst.isElite && inst.eliteGroup ? `<span class="go8-badge">${inst.eliteGroup.replace(' (Go8)', '')}</span>` : ''}
            </div>

            <div class="uni-card-top-actions">
              <button class="favorite-btn ${isFav ? 'active' : ''}"
                      onclick="event.stopPropagation(); UniFavorites.toggle('${inst.id}'); UniExplorer.render();"
                      title="${isFav ? 'Remove from saved' : 'Save institution'}"
                      aria-label="Save institution">
                <i data-lucide="heart" style="width: 15px; height: 15px; ${isFav ? 'fill: currentColor;' : ''}"></i>
              </button>
              <button class="compare-checkbox ${isCompared ? 'active' : ''}"
                      data-inst-id="${inst.id}"
                      onclick="event.stopPropagation(); UniCompare.toggle('${inst.id}'); UniExplorer.render();"
                      title="Compare side-by-side"
                      aria-label="Compare institution">
                <i data-lucide="${isCompared ? 'check' : 'columns'}" style="width: 14px; height: 14px;"></i>
              </button>
            </div>

            <div class="uni-header-bottom-pill">
              <span class="uni-header-loc">${flagEmoji} ${inst.city}</span>
              <span class="uni-header-cricos">${inst.providerCode}</span>
            </div>
          </div>

          <div class="uni-card-body">
            <div>
              <h3 class="uni-name" title="${inst.name}">${inst.shortName}</h3>
              <div class="uni-full-name">${inst.name}</div>
            </div>

            <p class="uni-card-desc-snippet">${inst.description}</p>

            <div class="uni-metrics-strip">
              <div class="uni-metric-item">
                <span class="m-val">${currencySymbol} $${tuitionFormatted}</span>
                <span class="m-lbl">${isLanguage ? 'per week' : 'per year'}</span>
              </div>
              <div class="uni-metric-item">
                <span class="m-val">${!isLanguage ? `IELTS ${inst.minIelts || '6.5'}` : `${inst.programs.length} Tracks`}</span>
                <span class="m-lbl">${!isLanguage ? 'English req.' : 'study options'}</span>
              </div>
              <div class="uni-metric-item">
                <span class="m-val">${inst.acceptanceRate || 75}%</span>
                <span class="m-lbl">acceptance</span>
              </div>
            </div>

            <div class="uni-tags">
              ${inst.programs.slice(0, 2).map(p => `<span class="tag tag-program">${p}</span>`).join('')}
              ${inst.programs.length > 2 ? `<span class="tag">+${inst.programs.length - 2} more</span>` : ''}
            </div>
          </div>

          <div class="uni-footer">
            <button class="btn btn-secondary btn-sm" onclick="UniExplorer.showModal('${inst.id}')">
              <i data-lucide="book-open" style="width: 14px; height: 14px;"></i> Dossier
            </button>
            <button class="btn ${isTracked ? 'btn-applied' : 'btn-primary'} btn-sm"
                    onclick="UniExplorer.applyViaUnipath('${inst.id}')"
                    ${isTracked ? 'disabled' : ''}>
              <i data-lucide="${isTracked ? 'check' : 'plus'}" style="width: 14px; height: 14px;"></i>
              ${isTracked ? 'In Applications' : 'Apply'}
            </button>
          </div>
        </article>
      `;
    }).join('');

    if (window.lucide) window.lucide.createIcons();
  },

  applyViaUnipath(institutionId) {
    if (window.UniDocuments && window.UniDocuments.addApplication) {
      const added = window.UniDocuments.addApplication(institutionId);
      if (added) {
        this.render();
      }
    }
  },

  showModal(instId) {
    const inst = window.UniData ? window.UniData.institutions.find(i => i.id === instId) : null;
    if (!inst) return;

    const overlay = document.getElementById('uni-modal-overlay');
    const container = document.getElementById('uni-modal-content');
    if (!overlay || !container) return;

    const flagEmoji = inst.country === 'Australia' ? '🇦🇺' : '🇳🇿';
    const isLanguage = inst.type === 'language';
    const isTracked = window.UniDocuments && window.UniDocuments.getApplications
      ? window.UniDocuments.getApplications().some(a => a.institutionId === inst.id)
      : false;

    container.innerHTML = `
      <button class="modal-close" onclick="UniExplorer.closeModal()" aria-label="Close modal">
        <i data-lucide="x" style="width: 18px; height: 18px;"></i>
      </button>

      <div class="modal-hero-header">
        <img src="${inst.image}" alt="${inst.name}" class="modal-hero-img" onerror="this.src='assets/images/campus_sydney.png'" />
        <div class="modal-hero-scrim"></div>
        <div class="modal-hero-info">
          <div class="modal-badges-row">
            <span class="tag">${flagEmoji} ${inst.country}</span>
            <span class="tag">${inst.providerCode}</span>
            ${inst.worldRank ? `<span class="tag tag-gold">World #${inst.worldRank}</span>` : ''}
            ${inst.isElite && inst.eliteGroup ? `<span class="tag tag-emerald">${inst.eliteGroup}</span>` : ''}
          </div>
          <h2 class="modal-uni-title">${inst.name}</h2>
          <div class="modal-uni-subtitle">
            <i data-lucide="map-pin" style="width: 14px; height: 14px;"></i>
            ${inst.city}${inst.state ? `, ${inst.state}` : ''}, ${inst.country}
          </div>
        </div>
      </div>

      <div class="modal-body-scroll">
        <p class="modal-uni-desc">${inst.description}</p>

        <div class="modal-stats-grid">
          ${!isLanguage ? `
            <div class="modal-stat-box">
              <span class="ms-val">${inst.atarEquivalent || 'N/A'}+</span>
              <span class="ms-lbl">Min ATAR</span>
            </div>
          ` : `
            <div class="modal-stat-box">
              <span class="ms-val">${inst.minIelts || 'Open'}</span>
              <span class="ms-lbl">Entry Level</span>
            </div>
          `}
          <div class="modal-stat-box">
            <span class="ms-val">${inst.tuitionCurrency} $${typeof inst.tuitionLocal === 'number' && inst.tuitionLocal >= 1000 ? inst.tuitionLocal.toLocaleString() : inst.tuitionLocal}</span>
            <span class="ms-lbl">${isLanguage ? 'Weekly Tuition' : 'Annual Tuition'}</span>
          </div>
          <div class="modal-stat-box">
            <span class="ms-val">${inst.minIelts || 'Any'}</span>
            <span class="ms-lbl">IELTS Req.</span>
          </div>
          <div class="modal-stat-box">
            <span class="ms-val">${inst.acceptanceRate || 75}%</span>
            <span class="ms-lbl">Acceptance</span>
          </div>
        </div>

        <div class="modal-intake-card">
          <div class="intake-icon-wrap">
            <i data-lucide="calendar" style="width: 22px; height: 22px;"></i>
          </div>
          <div>
            <div class="intake-title">Intakes & Admissions Portal</div>
            <div class="intake-text">
              Key Intakes: <strong>${inst.intakes.join(' · ')}</strong>
              ${inst.applicationPortal ? `<br/>Portal: <strong>${inst.applicationPortal.portalName}</strong> (${inst.applicationPortal.fee})` : ''}
            </div>
          </div>
        </div>

        <div>
          <h4 class="modal-sec-title">
            <i data-lucide="layers" style="width: 17px; height: 17px;"></i>
            Programs & Degrees
          </h4>
          <div class="modal-tags-list">
            ${inst.programs.map(p => `<span class="tag tag-program">${p}</span>`).join('')}
          </div>
        </div>

        ${!isLanguage && inst.academicRequirements ? `
          <div>
            <h4 class="modal-sec-title">
              <i data-lucide="graduation-cap" style="width: 17px; height: 17px;"></i>
              Academic Entry Requirements
            </h4>
            <div class="req-scores-grid">
              <div class="req-score-item"><span style="color: var(--text-muted); font-size: 0.74rem;">ATAR</span><strong>${inst.academicRequirements.atar}</strong></div>
              <div class="req-score-item"><span style="color: var(--text-muted); font-size: 0.74rem;">IB Diploma</span><strong>${inst.academicRequirements.ib}</strong></div>
              <div class="req-score-item"><span style="color: var(--text-muted); font-size: 0.74rem;">A-Levels</span><strong>${inst.academicRequirements.aLevels}</strong></div>
              <div class="req-score-item"><span style="color: var(--text-muted); font-size: 0.74rem;">SAT / ACT</span><strong>${inst.academicRequirements.sat}</strong></div>
              <div class="req-score-item"><span style="color: var(--text-muted); font-size: 0.74rem;">CBSE</span><strong>${inst.academicRequirements.cbse}</strong></div>
            </div>
          </div>
        ` : ''}

        ${inst.englishRequirements ? `
          <div>
            <h4 class="modal-sec-title">
              <i data-lucide="languages" style="width: 17px; height: 17px;"></i>
              English Proficiency Standards
            </h4>
            <div class="english-req-box">
              <div class="english-grid">
                <div><strong>IELTS:</strong> ${inst.englishRequirements.ielts}</div>
                <div><strong>PTE:</strong> ${inst.englishRequirements.pte}</div>
                <div><strong>TOEFL iBT:</strong> ${inst.englishRequirements.toefl}</div>
                <div><strong>Cambridge:</strong> ${inst.englishRequirements.cambridge}</div>
              </div>
              ${inst.englishRequirements.notes ? `<div class="english-notes">${inst.englishRequirements.notes}</div>` : ''}
            </div>
          </div>
        ` : ''}

        <div>
          <h4 class="modal-sec-title">
            <i data-lucide="folder-check" style="width: 17px; height: 17px;"></i>
            Required Documents
          </h4>
          <ul class="modal-docs-checklist">
            ${inst.requiredDocuments.map(doc => `
              <li class="doc-chk-item ${doc.required ? 'required' : 'optional'}">
                <i data-lucide="${doc.required ? 'check-circle-2' : 'circle'}" style="width: 16px; height: 16px; flex-shrink: 0;"></i>
                <span>${doc.label}</span>
                <span class="doc-badge">${doc.required ? 'Mandatory' : 'Optional'}</span>
              </li>
            `).join('')}
          </ul>
        </div>
      </div>

      <div class="modal-footer-bar">
        <button class="btn btn-secondary" onclick="UniExplorer.closeModal()">Close</button>
        <button class="btn btn-primary" onclick="UniExplorer.applyFromModal('${inst.id}')" ${isTracked ? 'disabled' : ''}>
          <i data-lucide="${isTracked ? 'check-circle-2' : 'folder-plus'}" style="width: 16px; height: 16px;"></i>
          ${isTracked ? 'Already in Applications' : 'Add to Applications'}
        </button>
      </div>
    `;

    overlay.classList.add('active');
    if (window.lucide) window.lucide.createIcons();
  },

  applyFromModal(institutionId) {
    if (window.UniDocuments && window.UniDocuments.addApplication) {
      const added = window.UniDocuments.addApplication(institutionId);
      if (added) {
        this.closeModal();
        this.render();
        if (window.App && window.App.switchTab) {
          window.App.switchTab('applications');
        }
      }
    }
  },

  closeModal() {
    const overlay = document.getElementById('uni-modal-overlay');
    if (overlay) overlay.classList.remove('active');
  }
};
