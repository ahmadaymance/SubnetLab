/* ==========================================================================
   UNIPATH — FAVORITES / BOOKMARKS MODULE
   Save/unsave institutions, persist to localStorage, render favorites view
   ========================================================================== */

window.UniFavorites = {
  STORAGE_KEY: 'unipath_favorites',

  init() {
    // Render the favorites view if it's active
  },

  getFavorites() {
    try {
      return JSON.parse(localStorage.getItem(this.STORAGE_KEY)) || [];
    } catch {
      return [];
    }
  },

  isFavorite(institutionId) {
    return this.getFavorites().includes(institutionId);
  },

  toggle(institutionId) {
    const favs = this.getFavorites();
    const idx = favs.indexOf(institutionId);

    if (idx > -1) {
      favs.splice(idx, 1);
      App.showToast('Removed from saved');
    } else {
      favs.push(institutionId);
      App.showToast('Saved to shortlist');
    }

    localStorage.setItem(this.STORAGE_KEY, JSON.stringify(favs));
    return idx === -1;
  },

  render() {
    const container = document.getElementById('favorites-container');
    if (!container) return;

    const favIds = this.getFavorites();

    if (favIds.length === 0) {
      container.innerHTML = `
        <div class="empty-state-card">
          <div class="empty-state-icon-wrap">
            <i data-lucide="heart" style="width: 32px; height: 32px;"></i>
          </div>
          <h3 class="empty-state-title">No saved institutions yet</h3>
          <p class="empty-state-desc">
            Click the heart icon on any institution card to shortlist it here for quick comparison.
          </p>
          <button class="btn btn-primary" onclick="App.switchTab('explorer')">
            <i data-lucide="compass" style="width: 16px; height: 16px;"></i> Browse Institutions
          </button>
        </div>
      `;
      if (window.lucide) window.lucide.createIcons();
      return;
    }

    const institutions = favIds
      .map(id => window.UniData.institutions.find(i => i.id === id))
      .filter(Boolean);

    if (institutions.length === 0) {
      container.innerHTML = `
        <div class="glass-card" style="text-align: center; padding: 3rem 2rem;">
          <p style="color: var(--text-secondary);">No matching institutions found for your saved items.</p>
        </div>
      `;
      return;
    }

    container.innerHTML = `
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1.25rem;">
        <span style="font-weight: 700; color: var(--text-secondary); font-size: 0.9rem;">${institutions.length} saved institution${institutions.length !== 1 ? 's' : ''}</span>
        <button class="btn btn-secondary btn-sm" onclick="UniFavorites.clearAll()">
          <i data-lucide="trash-2" style="width: 13px; height: 13px;"></i> Clear All
        </button>
      </div>
      <div class="card-grid">
        ${institutions.map(inst => {
          const flag = inst.country === 'Australia' ? '🇦🇺' : '🇳🇿';
          const isLanguage = inst.type === 'language';
          const isTracked = window.UniDocuments.getApplications().some(a => a.institutionId === inst.id);
          const tuitionFormatted = typeof inst.tuitionLocal === 'number'
            ? (inst.tuitionLocal >= 1000 ? (inst.tuitionLocal / 1000).toFixed(1) + 'k' : inst.tuitionLocal)
            : inst.tuitionLocal;

          return `
            <article class="uni-card">
              <div class="uni-card-header" onclick="UniExplorer.showModal('${inst.id}')" style="cursor: pointer;">
                <img src="${inst.image}" alt="${inst.name}" class="uni-card-img" />
                <div class="uni-card-overlay"></div>
                <div class="uni-card-top-badges">
                  ${inst.worldRank ? `<span class="uni-rank-badge">#${inst.worldRank} QS World</span>` : `<span class="uni-rank-badge rank-lang">English Academy</span>`}
                  ${inst.isElite && inst.eliteGroup ? `<span class="go8-badge">${inst.eliteGroup.replace(' (Go8)', '')}</span>` : ''}
                </div>
                <div class="uni-card-top-actions">
                  <button class="favorite-btn active" onclick="event.stopPropagation(); UniFavorites.toggle('${inst.id}'); UniFavorites.render();" title="Remove from saved">
                    <i data-lucide="heart" style="width: 15px; height: 15px; fill: currentColor;"></i>
                  </button>
                </div>
                <div class="uni-header-bottom-pill">
                  <span class="uni-header-loc">${flag} ${inst.city}</span>
                  <span class="uni-header-cricos">${inst.providerCode}</span>
                </div>
              </div>

              <div class="uni-card-body">
                <div>
                  <h3 class="uni-name">${inst.shortName}</h3>
                  <div class="uni-full-name">${inst.name}</div>
                </div>
                <div class="uni-metrics-strip">
                  <div class="uni-metric-item">
                    <span class="m-val">${inst.tuitionCurrency} $${tuitionFormatted}</span>
                    <span class="m-lbl">${isLanguage ? 'per week' : 'per year'}</span>
                  </div>
                  <div class="uni-metric-item">
                    <span class="m-val">IELTS ${inst.minIelts || '6.5'}</span>
                    <span class="m-lbl">English req.</span>
                  </div>
                  <div class="uni-metric-item">
                    <span class="m-val">${inst.acceptanceRate || 75}%</span>
                    <span class="m-lbl">acceptance</span>
                  </div>
                </div>
              </div>

              <div class="uni-footer">
                <button class="btn btn-secondary btn-sm" onclick="UniExplorer.showModal('${inst.id}')">
                  Dossier
                </button>
                <button class="btn ${isTracked ? 'btn-applied' : 'btn-primary'} btn-sm"
                        onclick="UniExplorer.applyViaUnipath('${inst.id}'); UniFavorites.render();"
                        ${isTracked ? 'disabled' : ''}>
                  <i data-lucide="${isTracked ? 'check' : 'plus'}" style="width: 13px; height: 13px;"></i>
                  ${isTracked ? 'In Applications' : 'Apply'}
                </button>
              </div>
            </article>
          `;
        }).join('')}
      </div>
    `;

    if (window.lucide) window.lucide.createIcons();
  },

  clearAll() {
    localStorage.setItem(this.STORAGE_KEY, JSON.stringify([]));
    this.render();
    if (window.UniExplorer) UniExplorer.render();
    App.showToast('Cleared all saved institutions');
  }
};
