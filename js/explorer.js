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
    // Update active pill UI
    document.querySelectorAll('.filter-pill-btn').forEach(btn => {
      btn.classList.toggle('active', btn.getAttribute('data-preset') === preset);
    });

    const countrySelect = document.getElementById('filter-country');
    const typeSelect = document.getElementById('filter-type');
    const eliteToggle = document.getElementById('filter-elite');
    const tuitionSelect = document.getElementById('filter-tuition');

    // Reset base filters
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
    const grid = document.getElementById('university-grid');
    if (grid) grid.scrollIntoView({ behavior: 'smooth', block: 'start' });
    if (window.App && window.App.showToast) {
      window.App.showToast(`Applied preset: ${preset.replace('-', ' ').toUpperCase()}`);
    }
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

    // Update preset pills if applicable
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

    // Search filter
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

    // Country filter
    if (this.currentFilters.country !== 'all') {
      list = list.filter(inst => inst.country.toLowerCase() === this.currentFilters.country.toLowerCase());
    }

    // Type filter
    if (this.currentFilters.type !== 'all') {
      list = list.filter(inst => inst.type === this.currentFilters.type);
    }

    // Elite Only filter
    if (this.currentFilters.eliteOnly) {
      list = list.filter(inst => inst.isElite);
    }

    // Tuition ceiling
    if (this.currentFilters.maxTuition !== 'all') {
      const max = parseInt(this.currentFilters.maxTuition, 10);
      list = list.filter(inst => inst.tuitionLocal <= max);
    }

    // Sorting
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
        <span class="results-total-badge">${data.length} Institutions Found</span>
        <span class="results-sub-badge">(${uniCount} Universities · ${langCount} English Academies)</span>
      `;
    }

    if (data.length === 0) {
      grid.innerHTML = `
        <div class="empty-state-card" style="grid-column: 1 / -1;">
          <div class="empty-state-icon-wrap">
            <i data-lucide="compass" style="width: 44px; height: 44px;"></i>
          </div>
          <h3 class="empty-state-title">No Institutions Match Your Filters</h3>
          <p class="empty-state-desc">Try resetting your search query or broadening your budget and country filters.</p>
          <button class="btn btn-primary" onclick="UniExplorer.filterByPreset('all')">
            <i data-lucide="refresh-cw" style="width: 15px; height: 15px;"></i> Reset All Filters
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
      const typeIcon = isLanguage ? 'book-open' : 'graduation-cap';

      // Check if already in applications
      const isTracked = window.UniDocuments && window.UniDocuments.getApplications
        ? window.UniDocuments.getApplications().some(a => a.institutionId === inst.id)
        : false;

      const isCompared = window.UniCompare ? window.UniCompare.isSelected(inst.id) : false;
      const isFav = window.UniFavorites ? window.UniFavorites.isFavorite(inst.id) : false;

      // Format tuition cleanly
      const tuitionFormatted = typeof inst.tuitionLocal === 'number'
        ? (inst.tuitionLocal >= 1000 ? (inst.tuitionLocal / 1000).toFixed(1) + 'k' : inst.tuitionLocal)
        : inst.tuitionLocal;

      // Rank Ribbon Logic
      let rankBadgeHtml = '';
      if (inst.worldRank) {
        if (inst.worldRank <= 20) {
          rankBadgeHtml = `<div class="uni-rank-badge rank-top20"><i data-lucide="trophy" style="width: 12px; height: 12px;"></i> #${inst.worldRank} QS World</div>`;
        } else if (inst.worldRank <= 50) {
          rankBadgeHtml = `<div class="uni-rank-badge rank-top50"><i data-lucide="award" style="width: 12px; height: 12px;"></i> #${inst.worldRank} QS World</div>`;
        } else {
          rankBadgeHtml = `<div class="uni-rank-badge rank-standard">#${inst.worldRank} World Rank</div>`;
        }
      } else {
        rankBadgeHtml = `<div class="uni-rank-badge rank-lang"><i data-lucide="award" style="width: 12px; height: 12px;"></i> Category 1 Academy</div>`;
      }

      // Tuition Tier Meter
      let tuitionTierClass = 'tier-mid';
      let tuitionTierLabel = 'Moderate';
      if (!isLanguage) {
        if (inst.tuitionLocal < 36000) {
          tuitionTierClass = 'tier-value';
          tuitionTierLabel = 'Value Tier';
        } else if (inst.tuitionLocal > 46000) {
          tuitionTierClass = 'tier-premium';
          tuitionTierLabel = 'Premier Go8';
        }
      } else {
        tuitionTierClass = 'tier-lang';
        tuitionTierLabel = 'Intensive Weekly';
      }

      return `
        <article class="uni-card">
          <!-- Card Header Image & Overlay -->
          <div class="uni-card-header">
            <img src="${inst.image}" alt="${inst.name}" class="uni-card-img" loading="lazy" onerror="this.src='assets/images/campus_sydney.png'" />
            <div class="uni-card-overlay"></div>

            <!-- Floating Top Badges -->
            <div class="uni-card-top-badges">
              ${rankBadgeHtml}
              ${inst.isElite && inst.eliteGroup ? `
                <div class="go8-badge">
                  <i data-lucide="shield-check" style="width: 12px; height: 12px;"></i>
                  ${inst.eliteGroup}
                </div>
              ` : ''}
            </div>

            <!-- Floating Top Actions (Compare + Favorite) -->
            <div class="uni-card-top-actions">
              <button class="favorite-btn ${isFav ? 'active' : ''}" 
                      onclick="event.stopPropagation(); UniFavorites.toggle('${inst.id}'); UniExplorer.render();" 
                      title="${isFav ? 'Remove from saved' : 'Save institution'}"
                      aria-label="Save institution">
                <i data-lucide="heart" style="width: 16px; height: 16px; ${isFav ? 'fill: currentColor;' : ''}"></i>
              </button>
              <div class="compare-checkbox ${isCompared ? 'active' : ''}" 
                   data-inst-id="${inst.id}" 
                   onclick="event.stopPropagation(); UniCompare.toggle('${inst.id}'); UniExplorer.render();" 
                   title="Add to comparison"
                   aria-label="Add to comparison">
                <i data-lucide="${isCompared ? 'check' : 'columns'}" style="width: 14px; height: 14px;"></i>
              </div>
            </div>

            <!-- Bottom of Image: Country & City Pill -->
            <div class="uni-header-bottom-pill">
              <span class="flag-icon">${flagEmoji}</span>
              <span class="location-text">${inst.city}, ${inst.country}</span>
            </div>
          </div>

          <!-- Body Content -->
          <div class="uni-card-body">
            <div class="uni-title-row">
              <h3 class="uni-name" title="${inst.name}">${inst.shortName}</h3>
              <span class="uni-cricos-tag">${inst.providerCode}</span>
            </div>

            <p class="uni-card-desc-snippet">${inst.description.slice(0, 95)}...</p>

            <!-- Metrics Highlight Row -->
            <div class="uni-metrics-strip">
              <div class="uni-metric-item">
                <span class="m-val">${currencySymbol} $${tuitionFormatted}</span>
                <span class="m-lbl">${isLanguage ? 'per week' : 'per year'}</span>
              </div>
              <div class="uni-metric-item">
                <span class="m-val">${!isLanguage ? `IELTS ${inst.minIelts || '6.5'}` : `${inst.programs.length} Levels`}</span>
                <span class="m-lbl">${!isLanguage ? 'min requirement' : 'courses offered'}</span>
              </div>
              <div class="uni-metric-item">
                <span class="m-val">${inst.acceptanceRate || 75}%</span>
                <span class="m-lbl">acceptance</span>
              </div>
            </div>

            <!-- Tuition Meter Graphic -->
            <div class="tuition-meter-wrap">
              <div class="meter-label-row">
                <span>Tuition Band</span>
                <span class="tier-tag ${tuitionTierClass}">${tuitionTierLabel}</span>
              </div>
              <div class="meter-track">
                <div class="meter-fill ${tuitionTierClass}"></div>
              </div>
            </div>

            <!-- Program Highlight Tags -->
            <div class="uni-tags">
              ${inst.programs.slice(0, 3).map(p => `<span class="tag tag-program">${p}</span>`).join('')}
              ${inst.programs.length > 3 ? `<span class="tag tag-more">+${inst.programs.length - 3}</span>` : ''}
            </div>
          </div>

          <!-- Card Footer Actions -->
          <div class="uni-footer">
            <button class="btn btn-secondary btn-sm" onclick="UniExplorer.showModal('${inst.id}')">
              <i data-lucide="info" style="width: 14px; height: 14px;"></i> Details
            </button>
            <button class="btn ${isTracked ? 'btn-applied' : 'btn-primary'} btn-sm" 
                    onclick="UniExplorer.applyViaUnipath('${inst.id}')"
                    ${isTracked ? 'disabled' : ''}>
              <i data-lucide="${isTracked ? 'check-circle-2' : 'folder-plus'}" style="width: 14px; height: 14px;"></i>
              ${isTracked ? 'Added to Dossier' : 'Apply via UniPath'}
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

      <!-- Modal Visual Header -->
      <div class="modal-hero-header">
        <img src="${inst.image}" alt="${inst.name}" class="modal-hero-img" onerror="this.src='assets/images/campus_sydney.png'" />
        <div class="modal-hero-scrim"></div>
        <div class="modal-hero-info">
          <div class="modal-badges-row">
            <span class="tag tag-country">${flagEmoji} ${inst.country}</span>
            <span class="tag tag-code">${inst.providerCode}</span>
            ${inst.worldRank ? `<span class="tag tag-gold"><i data-lucide="trophy" style="width: 12px; height: 12px;"></i> World #${inst.worldRank}</span>` : ''}
            ${inst.isElite && inst.eliteGroup ? `<span class="tag tag-elite"><i data-lucide="shield-check" style="width: 12px; height: 12px;"></i> ${inst.eliteGroup}</span>` : ''}
          </div>
          <h2 class="modal-uni-title">${inst.name}</h2>
          <div class="modal-uni-subtitle">
            <i data-lucide="map-pin" style="width: 15px; height: 15px;"></i>
            ${inst.city}${inst.state ? `, ${inst.state}` : ''}, ${inst.country}
          </div>
        </div>
      </div>

      <div class="modal-body-scroll">
        <p class="modal-uni-desc">${inst.description}</p>

        <!-- Key Metrics Strip -->
        <div class="modal-stats-grid">
          ${!isLanguage ? `
            <div class="modal-stat-box">
              <span class="ms-val">${inst.atarEquivalent || 'N/A'}+</span>
              <span class="ms-lbl">Min ATAR Equivalent</span>
            </div>
          ` : `
            <div class="modal-stat-box">
              <span class="ms-val">${inst.minIelts || 'Any'}</span>
              <span class="ms-lbl">Entry Level</span>
            </div>
          `}
          <div class="modal-stat-box">
            <span class="ms-val">${inst.tuitionCurrency} $${typeof inst.tuitionLocal === 'number' && inst.tuitionLocal >= 1000 ? inst.tuitionLocal.toLocaleString() : inst.tuitionLocal}</span>
            <span class="ms-lbl">${isLanguage ? 'Weekly Tuition' : 'Annual Tuition'}</span>
          </div>
          <div class="modal-stat-box">
            <span class="ms-val">${inst.minIelts || '6.5'}</span>
            <span class="ms-lbl">IELTS Requirement</span>
          </div>
          <div class="modal-stat-box">
            <span class="ms-val">${inst.acceptanceRate || 75}%</span>
            <span class="ms-lbl">Acceptance Rate</span>
          </div>
        </div>

        <!-- Intake & Application Portal Banner -->
        <div class="modal-intake-card">
          <div class="intake-icon-wrap">
            <i data-lucide="calendar" style="width: 24px; height: 24px;"></i>
          </div>
          <div class="intake-details">
            <div class="intake-title">Intakes & Application Deadlines</div>
            <div class="intake-text">
              Key Enrolment Periods: <strong>${inst.intakes.join(' · ')}</strong>
              ${inst.applicationPortal ? `<br/>Direct Admissions: <strong>${inst.applicationPortal.portalName}</strong> (Application Fee: ${inst.applicationPortal.fee})` : ''}
            </div>
          </div>
        </div>

        <!-- Programs -->
        <div class="modal-section-block">
          <h4 class="modal-sec-title">
            <i data-lucide="layers" style="width: 18px; height: 18px;"></i>
            Featured Study Programs & Degrees
          </h4>
          <div class="modal-tags-list">
            ${inst.programs.map(p => `<span class="tag tag-program">${p}</span>`).join('')}
          </div>
        </div>

        ${!isLanguage && inst.academicRequirements ? `
          <!-- Academic Requirements Grid -->
          <div class="modal-section-block">
            <h4 class="modal-sec-title">
              <i data-lucide="graduation-cap" style="width: 18px; height: 18px;"></i>
              Academic Entry Score Benchmarks
            </h4>
            <div class="req-scores-grid">
              <div class="req-score-item"><span>ATAR:</span> <strong>${inst.academicRequirements.atar}</strong></div>
              <div class="req-score-item"><span>IB Diploma:</span> <strong>${inst.academicRequirements.ib}</strong></div>
              <div class="req-score-item"><span>A-Levels:</span> <strong>${inst.academicRequirements.aLevels}</strong></div>
              <div class="req-score-item"><span>SAT / ACT:</span> <strong>${inst.academicRequirements.sat}</strong></div>
              <div class="req-score-item"><span>CBSE / India:</span> <strong>${inst.academicRequirements.cbse}</strong></div>
            </div>
          </div>
        ` : ''}

        ${inst.englishRequirements ? `
          <!-- English Language Requirements -->
          <div class="modal-section-block">
            <h4 class="modal-sec-title">
              <i data-lucide="languages" style="width: 18px; height: 18px;"></i>
              English Language Testing Standards
            </h4>
            <div class="english-req-box">
              <div class="english-grid">
                <div><strong>IELTS Academic:</strong> ${inst.englishRequirements.ielts}</div>
                <div><strong>PTE Academic:</strong> ${inst.englishRequirements.pte}</div>
                <div><strong>TOEFL iBT:</strong> ${inst.englishRequirements.toefl}</div>
                <div><strong>Cambridge C1/C2:</strong> ${inst.englishRequirements.cambridge}</div>
              </div>
              ${inst.englishRequirements.notes ? `<div class="english-notes">💡 ${inst.englishRequirements.notes}</div>` : ''}
            </div>
          </div>
        ` : ''}

        <!-- Required Documents Checklist -->
        <div class="modal-section-block">
          <h4 class="modal-sec-title">
            <i data-lucide="folder-check" style="width: 18px; height: 18px;"></i>
            Required Dossier Documents
          </h4>
          <ul class="modal-docs-checklist">
            ${inst.requiredDocuments.map(doc => `
              <li class="doc-chk-item ${doc.required ? 'required' : 'optional'}">
                <i data-lucide="${doc.required ? 'check-circle-2' : 'circle'}" style="width: 16px; height: 16px;"></i>
                <span class="doc-lbl">${doc.label}</span>
                <span class="doc-badge">${doc.required ? 'Mandatory' : 'Optional'}</span>
              </li>
            `).join('')}
          </ul>
        </div>
      </div>

      <!-- Footer Actions -->
      <div class="modal-footer-bar">
        <button class="btn btn-secondary" onclick="UniExplorer.closeModal()">Close</button>
        <button class="btn btn-primary" onclick="UniExplorer.applyFromModal('${inst.id}')" ${isTracked ? 'disabled' : ''}>
          <i data-lucide="${isTracked ? 'check-circle-2' : 'folder-plus'}" style="width: 16px; height: 16px;"></i>
          ${isTracked ? 'Already in Applications' : 'Add to My Applications'}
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
