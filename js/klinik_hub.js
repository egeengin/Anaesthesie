/**
 * FACHARZTPRÜFUNG ANÄSTHESIOLOGIE & KLINIKALLTAG — KLINIK-HUB CONTROLLER
 * Native <dialog> modal with 6 accessible tabs:
 *   1. AI Asistan (askClinicalAssistant + Gemini Skill quick box + DSGVO warning)
 *   2. Doz & Perfüzör (TBW/IBW/LBW calculator, 50 ml perfusor converter, HFrEF/Bypass card)
 *   3. Prämed & İlaç (DGAI S1 2024 / ESAIC two-tier pause checker)
 *   4. ÄKNO & Gutachten (Sozialversicherung, GdB/Pflege/AU/EMR, Medizinrecht, 2 Gutachten, eLogbuch)
 *   5. Cep Cümleleri (38 hospital-daily Redemittel incl. E-posta & Kriz / Gedächtnisprotokoll)
 *   6. TR -> DE İlaç & Perfüzör (32 drugs/perfusors + live abbreviation search)
 */

(function (global) {
  'use strict';

  const HISTORY_STORAGE_KEY = 'facharzt_melis_klinik_ai_history_v1';
  const MAX_HISTORY_ITEMS = 8;

  const TAB_IDS = ['assistant', 'dosing', 'premed', 'sozial', 'redemittel', 'trde'];
  const AI_MODES = [
    { id: 'general', labelDE: 'Allgemein', labelTR: 'Genel', icon: '🩺' },
    { id: 'premed', labelDE: 'Prämed / Pause', labelTR: 'Prämed / İlaç', icon: '💊' },
    { id: 'docs', labelDE: 'Arztbrief / Doku', labelTR: 'Arztbrief / Protokol', icon: '📝' },
    { id: 'comm', labelDE: 'Kommunikation', labelTR: 'İletişim', icon: '🗣️' },
    { id: 'drug', labelDE: 'TR→DE Medikament', labelTR: 'TR→DE İlaç', icon: '🔄' },
    { id: 'social', labelDE: 'ÄKNO / Gutachten', labelTR: 'ÄKNO / Gutachten', icon: '⚖️' }
  ];

  const AI_STARTER_PROMPTS = [
    {
      mode: 'drug',
      label: '140 kg obez dozlar',
      text: '140 kg, 170 cm erkek hasta. Propofol, Thiopental, Rocuronium, Succinylcholin, Sufentanil ve Sugammadex için TBW/IBW/LBW bazlı net doz tablosu ver.'
    },
    {
      mode: 'general',
      label: 'HFrEF + bypass kısa OP',
      text: 'Kalp yetmezliği (HFrEF) olan, kapakları normal, bypass öykülü hastada kısa cerrahi için genel anestezi indüksiyon ve idame ilaç/doz önerisi ver.'
    },
    {
      mode: 'comm',
      label: 'Chefarzt 30 sn açılış',
      text: 'Yarın Chefarzt ile eLogbuch onayı ve Mayıs sınavı için görüşmem var. Odaya girince söylenecek 30 saniyelik kısa, özgüvenli Almanca açılış metni hazırla.'
    },
    {
      mode: 'comm',
      label: 'Urlaub / nöbet maili',
      text: 'Oberärztin’e en fazla 5 satırlık kısa Almanca mail yaz: [TT.MM.–TT.MM.] arası Urlaub isteğim onaylandı mı, nöbet listesi planı için soruyorum.'
    },
    {
      mode: 'docs',
      label: 'Gedächtnisprotokoll',
      text: 'Bugün ameliyathanede yaşanan gergin bir olayı objektif Almanca Gedächtnisprotokoll şablonuna (Tarih/Saat, Yer, Katılanlar, Akış, Alıntı) dökmem için taslak oluştur.'
    }
  ];

  const copyTimers = new WeakMap();
  let lastAnnouncement = '';
  let activeTab = 'assistant';
  let activeAiMode = 'general';
  let activeSozialSection = 'sozialversicherung';
  let isInitialized = false;
  let aiBusy = false;

  // --- Pure Helpers (exported for unit tests) ---

  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatSafeInline(value) {
    return escapeHtml(value)
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/\n/g, '<br>');
  }

  function normalizeSearch(value) {
    return String(value || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/ı/g, 'i')
      .replace(/ß/g, 'ss');
  }

  function getHubData() {
    if (global.KlinikHubData) return global.KlinikHubData;
    if (typeof require === 'function') {
      try { return require('./klinik_hub_data.js'); } catch (e) {}
    }
    return {
      PREMED_MEDICATIONS: [],
      AEKNO_SOZIALMEDIZIN_DATA: { sozialversicherung: [], leistungsfaehigkeit: [], medizinrecht: [], gutachten: { structure: [], templates: [], phrases: [], defenseQuestions: [] } },
      KLINIK_REDEMITTEL: [],
      TR_DE_DRUGS_AND_PERFUSORS: [],
      OBESE_DOSING_DRUGS: [],
      PERFUSOR_CONVERTER_PRESETS: [],
      CARDIAC_HIGH_RISK_RECIPES: [],
      MELIS_GEM_CONFIG: { name: 'Dr. Melis Gem', description: '', gemUrl: '', instructions: '' }
    };
  }

  function round1(val) {
    return Math.round((Number(val) || 0) * 10) / 10;
  }

  function round2(val) {
    return Math.round((Number(val) || 0) * 100) / 100;
  }

  function calculateWeights(weightKg, heightCm, sex = 'm') {
    const w = Number(weightKg);
    const h = Number(heightCm);
    if (!Number.isFinite(w) || w <= 0 || !Number.isFinite(h) || h <= 0) {
      return { tbw: 0, ibw: 0, lbw: 0, bmi: 0 };
    }
    const heightM = h / 100;
    const bmi = w / (heightM * heightM);
    const inches = h / 2.54;
    const isFemale = sex === 'f' || sex === 'female' || sex === 'w';
    const rawIbw = (isFemale ? 45.5 : 50) + 2.3 * (inches - 60);
    const ibw = Math.max(30, rawIbw);
    const rawLbw = isFemale
      ? (9270 * w) / (8780 + 244 * bmi)
      : (9270 * w) / (6680 + 216 * bmi);
    const lbw = Math.min(w, Math.max(25, rawLbw));
    return {
      tbw: round1(w),
      ibw: round1(ibw),
      lbw: round1(lbw),
      bmi: round1(bmi)
    };
  }

  function convertPerfusorRate(preset, value, direction = 'ml_to_dose', weightKg = 70) {
    const v = Number(value);
    const w = Number(weightKg);
    if (!preset || !Number.isFinite(v) || v < 0 || !Number.isFinite(w) || w <= 0) {
      return 0;
    }
    const conc = Number(preset.conc) || 0;
    if (conc <= 0) return 0;
    const factor = preset.perMinute ? (w * 60) : w;
    if (direction === 'dose_to_ml') {
      return round2((v * factor) / conc);
    }
    const dose = (v * conc) / factor;
    return Math.round(dose * 1000) / 1000;
  }

  function getAbbrevData() {
    if (Array.isArray(global.ANESTHESIA_ABBREVIATIONS)) return global.ANESTHESIA_ABBREVIATIONS;
    if (typeof require === 'function') {
      try {
        const res = require('./abbreviations_data.js');
        if (Array.isArray(res)) return res;
      } catch (e) {}
    }
    return [];
  }

  function filterPremedMedications(list, query = '', group = 'all') {
    const items = Array.isArray(list) ? list : [];
    const q = normalizeSearch(query).trim();
    return items.filter(item => {
      if (group && group !== 'all' && item.group !== group) return false;
      if (!q) return true;
      const hay = normalizeSearch([
        item.nameDE, item.brandsDE, item.trEquiv, item.classDE, item.classTR,
        item.groupLabelDE, item.groupLabelTR, item.opPauseDE, item.opPauseTR,
        item.neuraxialBeforeDE, item.emergencyDE, item.koNoteDE, item.guideline
      ].join(' '));
      return hay.includes(q);
    });
  }

  function filterRedemittel(list, query = '', category = 'all') {
    const items = Array.isArray(list) ? list : [];
    const q = normalizeSearch(query).trim();
    return items.filter(item => {
      if (category && category !== 'all' && item.category !== category) return false;
      if (!q) return true;
      const hay = normalizeSearch([
        item.titleDE, item.titleTR, item.categoryDE, item.categoryTR,
        item.german, item.turkish, item.tipDE, item.tipTR
      ].join(' '));
      return hay.includes(q);
    });
  }

  function filterTrDeItems(drugsAndPerfusors, abbreviations, query = '', kind = 'all') {
    const dp = Array.isArray(drugsAndPerfusors) ? drugsAndPerfusors : [];
    const abbrs = Array.isArray(abbreviations) ? abbreviations : [];
    const q = normalizeSearch(query).trim();
    const out = [];

    if (kind === 'all' || kind === 'drug' || kind === 'perfusor') {
      dp.forEach(item => {
        if (kind !== 'all' && item.kind !== kind) return;
        if (q) {
          const hay = normalizeSearch([
            item.nameDE, item.brandsDE, item.trName, item.category,
            item.standardDoseDE, item.standardDoseTR, item.perfusorDE,
            item.clinicalPearlDE, item.clinicalPearlTR
          ].join(' '));
          if (!hay.includes(q)) return;
        }
        out.push({ entryType: item.kind, data: item });
      });
    }

    if (kind === 'abbr' || (kind === 'all' && q.length >= 2)) {
      abbrs.forEach(ab => {
        if (q) {
          const hay = normalizeSearch([
            ab.abbr, ab.de_full, ab.tr_full, ab.de_desc, ab.tr_desc,
            ab.exam_pearl, ab.exam_pearl_tr, ab.category_de, ab.category_tr
          ].join(' '));
          if (!hay.includes(q)) return;
        }
        out.push({ entryType: 'abbr', data: ab });
      });
    }

    return out;
  }

  // --- Clipboard & Feedback (Modern Web Guidance copy-button pattern) ---

  function legacyCopyText(text) {
    if (typeof document === 'undefined') return false;
    const previousFocus = document.activeElement;
    const field = document.createElement('textarea');
    field.value = text;
    field.setAttribute('readonly', '');
    field.style.cssText = 'position:fixed;inset-block-start:0;opacity:0;pointer-events:none';
    document.body.appendChild(field);
    field.select();
    try {
      return document.execCommand('copy');
    } catch (e) {
      return false;
    } finally {
      field.remove();
      if (previousFocus && typeof previousFocus.focus === 'function') {
        try { previousFocus.focus({ preventScroll: true }); } catch (e) {}
      }
    }
  }

  function reportCopyOutcome(button, ok) {
    const tip = button && button.nextElementSibling;
    clearTimeout(copyTimers.get(button));
    button.removeAttribute('data-copied');
    button.removeAttribute('data-failed');
    let message = ok ? 'Kopyalandı' : 'Kopyalanamadı';
    if (message === lastAnnouncement) message += '\u00A0';
    lastAnnouncement = message;
    if (tip && tip.getAttribute('role') === 'status') {
      tip.textContent = '';
    }
    void button.offsetWidth;
    button.setAttribute(ok ? 'data-copied' : 'data-failed', '');
    if (tip && tip.getAttribute('role') === 'status') {
      const writeMsg = () => { tip.textContent = message; };
      if (typeof requestAnimationFrame === 'function') requestAnimationFrame(writeMsg);
      else writeMsg();
    }
    copyTimers.set(button, setTimeout(() => {
      button.removeAttribute('data-copied');
      button.removeAttribute('data-failed');
      if (tip && tip.getAttribute('role') === 'status') tip.textContent = '';
    }, 2000));
  }

  async function copyFromText(button, text) {
    const clean = String(text || '').trim();
    if (!clean) return;
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(clean);
        reportCopyOutcome(button, true);
        return;
      }
      throw new Error('NO_CLIPBOARD_API');
    } catch (e) {
      reportCopyOutcome(button, legacyCopyText(clean));
    }
  }

  // --- German Speech Helper ---

  function stopAnySpeech() {
    if (typeof global.stopMedicalSpeech === 'function') {
      try { global.stopMedicalSpeech(); } catch (e) {}
    }
    if (typeof global.stopStudyAudioPlayer === 'function') {
      try { global.stopStudyAudioPlayer(); } catch (e) {}
    }
    if (typeof global.speechSynthesis !== 'undefined' && global.speechSynthesis.speaking) {
      try { global.speechSynthesis.cancel(); } catch (e) {}
    }
  }

  function speakGermanPhrase(text, btn) {
    const clean = String(text || '').trim();
    if (!clean) return;
    if (typeof global.speakText === 'function') {
      global.speakText(clean, btn || null);
      return;
    }
    if (typeof global.speechSynthesis !== 'undefined') {
      try {
        global.speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(clean);
        u.lang = 'de-DE';
        u.rate = 0.98;
        global.speechSynthesis.speak(u);
      } catch (e) {}
    }
  }

  // --- AI History Persistence ---

  function loadHistory() {
    try {
      const raw = global.localStorage && global.localStorage.getItem(HISTORY_STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
      return [];
    }
  }

  function saveHistory(list) {
    try {
      if (global.localStorage) {
        global.localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify((list || []).slice(0, MAX_HISTORY_ITEMS)));
      }
    } catch (e) {}
  }

  // --- Dialog Markup (shared by index.html & auto-mount on study.html) ---

  function buildDialogInnerMarkup() {
    return `
      <div class="kh-shell">
        <header class="kh-header">
          <div class="kh-title-group">
            <span class="kh-title-icon" aria-hidden="true">🩺</span>
            <div>
              <h1 id="klinik-hub-title" class="kh-title">Klinik-Hub &amp; Hastane Asistanı</h1>
              <p class="kh-subtitle">St. Antonius-Hospital Eschweiler · DGAI / AWMF / ÄKNO NRW</p>
            </div>
          </div>
          <button type="button" id="klinik-hub-close" class="kh-close-btn" aria-label="Kapat">✕</button>
        </header>

        <div class="kh-tablist" role="tablist" aria-label="Klinik-Hub Bölümleri">
          <button type="button" role="tab" id="kh-tab-assistant" data-kh-tab="assistant" aria-selected="true" tabindex="0">🩺 AI Asistan</button>
          <button type="button" role="tab" id="kh-tab-dosing" data-kh-tab="dosing" aria-selected="false" tabindex="-1">⚖️ Doz &amp; Perfüzör</button>
          <button type="button" role="tab" id="kh-tab-premed" data-kh-tab="premed" aria-selected="false" tabindex="-1">💊 Prämed &amp; İlaç</button>
          <button type="button" role="tab" id="kh-tab-sozial" data-kh-tab="sozial" aria-selected="false" tabindex="-1">⚖️ ÄKNO &amp; Gutachten</button>
          <button type="button" role="tab" id="kh-tab-redemittel" data-kh-tab="redemittel" aria-selected="false" tabindex="-1">🗣️ Cep Cümleleri</button>
          <button type="button" role="tab" id="kh-tab-trde" data-kh-tab="trde" aria-selected="false" tabindex="-1">🇹🇷→🇩🇪 İlaç &amp; Perfüzör</button>
        </div>

        <div class="kh-panels">
          <div role="tabpanel" id="kh-panel-assistant" aria-labelledby="kh-tab-assistant" data-kh-panel="assistant">
            <div class="kh-panel-inner" id="kh-inner-assistant"></div>
          </div>
          <div role="tabpanel" id="kh-panel-dosing" aria-labelledby="kh-tab-dosing" data-kh-panel="dosing" hidden>
            <div class="kh-panel-inner" id="kh-inner-dosing"></div>
          </div>
          <div role="tabpanel" id="kh-panel-premed" aria-labelledby="kh-tab-premed" data-kh-panel="premed" hidden>
            <div class="kh-panel-inner" id="kh-inner-premed"></div>
          </div>
          <div role="tabpanel" id="kh-panel-sozial" aria-labelledby="kh-tab-sozial" data-kh-panel="sozial" hidden>
            <div class="kh-panel-inner" id="kh-inner-sozial"></div>
          </div>
          <div role="tabpanel" id="kh-panel-redemittel" aria-labelledby="kh-tab-redemittel" data-kh-panel="redemittel" hidden>
            <div class="kh-panel-inner" id="kh-inner-redemittel"></div>
          </div>
          <div role="tabpanel" id="kh-panel-trde" aria-labelledby="kh-tab-trde" data-kh-panel="trde" hidden>
            <div class="kh-panel-inner" id="kh-inner-trde"></div>
          </div>
        </div>
      </div>
    `;
  }

  function ensureDialogElement() {
    if (typeof document === 'undefined') return null;
    let dialog = document.getElementById('klinik-hub-modal');
    if (!dialog) {
      dialog = document.createElement('dialog');
      dialog.id = 'klinik-hub-modal';
      dialog.className = 'kh-dialog';
      dialog.setAttribute('closedby', 'any');
      dialog.setAttribute('aria-labelledby', 'klinik-hub-title');
      dialog.innerHTML = buildDialogInnerMarkup();
      document.body.appendChild(dialog);
    } else if (!dialog.querySelector('#kh-inner-assistant')) {
      dialog.innerHTML = buildDialogInnerMarkup();
    }
    return dialog;
  }

  function getCopyBtnHtml(targetId, labelText, displayText = 'Kopyala') {
    return `<span class="kh-copy-wrap"><button type="button" class="kh-action-btn kh-copy-btn" data-kh-copy-target="${escapeHtml(targetId)}" aria-label="${escapeHtml(labelText)}">📋 ${escapeHtml(displayText)}</button><span class="kh-copy-tip" role="status"></span></span>`;
  }

  // --- Panel Renderers ---

  function renderAiResponseCard(entry) {
    if (!entry || !entry.response) return '';
    const r = entry.response;
    const phraseId = `kh-ai-phrase-${Math.random().toString(36).slice(2, 8)}`;
    const refsHtml = (Array.isArray(r.references) && r.references.length)
      ? `<div class="kh-refs">${r.references.map(ref => `<span class="kh-ref-chip">${escapeHtml(ref)}</span>`).join('')}</div>`
      : '';
    const koHtml = (r.koWarningDE || r.koWarningTR)
      ? `<div class="kh-ko-box">
          <div class="kh-ko-title">⚠️ Kritik Uyarı / K.O. &amp; DSGVO</div>
          ${r.koWarningDE ? `<div>${formatSafeInline(r.koWarningDE)}</div>` : ''}
          ${r.koWarningTR ? `<div class="turkish-subtext kh-tr-line">${formatSafeInline(r.koWarningTR)}</div>` : ''}
        </div>`
      : '';
    return `
      <article class="kh-ai-answer-card">
        <div class="kh-ai-q-meta">
          <span class="kh-badge kh-badge-accent">${escapeHtml(entry.modeLabel || entry.mode)}</span>
          <span class="kh-ai-q-text">${escapeHtml(entry.question)}</span>
        </div>

        <section class="kh-answer-block kh-block-decision">
          <h3>⚡ 10 Saniyelik Net Karar</h3>
          <div>${formatSafeInline(r.quickDecisionDE)}</div>
          ${r.quickDecisionTR ? `<div class="turkish-subtext kh-tr-line">${formatSafeInline(r.quickDecisionTR)}</div>` : ''}
        </section>

        ${r.germanPhrase ? `
        <section class="kh-answer-block kh-block-phrase">
          <div class="kh-block-head">
            <h3>🗣️ Almanca Hazır Cümle ${r.germanPhraseContext ? `<small>(${escapeHtml(r.germanPhraseContext)})</small>` : ''}</h3>
            <div class="kh-inline-actions">
              <button type="button" class="kh-action-btn kh-speak-btn" data-kh-speak-text="${escapeHtml(r.germanPhrase)}" aria-label="Almanca cümleyi sesli oku">🔊 Dinle</button>
              ${getCopyBtnHtml(phraseId, 'Almanca hazır cümleyi kopyala', 'Kopyala')}
            </div>
          </div>
          <p id="${phraseId}" class="kh-phrase-quote">${escapeHtml(r.germanPhrase)}</p>
        </section>` : ''}

        ${(r.guidelineRationaleDE || r.guidelineRationaleTR) ? `
        <section class="kh-answer-block">
          <h3>🧠 Neden? (First-Principles &amp; Kılavuz)</h3>
          <div>${formatSafeInline(r.guidelineRationaleDE)}</div>
          ${r.guidelineRationaleTR ? `<div class="turkish-subtext kh-tr-line">${formatSafeInline(r.guidelineRationaleTR)}</div>` : ''}
        </section>` : ''}

        ${koHtml}
        ${refsHtml}
      </article>
    `;
  }

  function renderHistoryList() {
    const historyEl = document.getElementById('kh-ai-history');
    if (!historyEl) return;
    const history = loadHistory();
    if (!history.length) {
      historyEl.innerHTML = '';
      return;
    }
    historyEl.innerHTML = `
      <div class="kh-history-head">
        <span>Son Sorular (${history.length})</span>
        <button type="button" class="kh-link-btn" id="kh-btn-clear-history">Temizle</button>
      </div>
      <div class="kh-history-list">
        ${history.map((item, idx) => `
          <button type="button" class="kh-history-item" data-kh-history-idx="${idx}">
            <span class="kh-badge">${escapeHtml(item.modeLabel || item.mode)}</span>
            <span class="kh-history-q">${escapeHtml(item.question)}</span>
          </button>
        `).join('')}
      </div>
    `;
  }

  function renderAssistantPanel() {
    const root = document.getElementById('kh-inner-assistant');
    if (!root) return;
    const gem = getHubData().MELIS_GEM_CONFIG || {};
    const hasGemUrl = Boolean(gem.gemUrl && gem.gemUrl.startsWith('https://'));

    root.innerHTML = `
      <div class="kh-dsgvo-banner" role="note">
        <strong>🔒 DSGVO &amp; § 203 StGB:</strong> Hasta adı, doğum tarihi veya protokol/yatak numarası <strong>ASLA</strong> girmeyin. Sadece anonim özet yazın (ör. <em>„74j, ASA III, Apixaban 2×5 mg, Knie-TEP“</em>).
      </div>

      <div class="kh-chip-row" role="group" aria-label="Asistan Modu" id="kh-ai-mode-row">
        ${AI_MODES.map(m => `
          <button type="button" class="kh-chip ${activeAiMode === m.id ? 'active' : ''}" data-kh-ai-mode="${m.id}">
            ${m.icon} ${escapeHtml(m.labelTR)}
          </button>
        `).join('')}
      </div>

      <div class="kh-starter-row" aria-label="Örnek sorular">
        ${AI_STARTER_PROMPTS.map((sp, i) => `
          <button type="button" class="kh-starter-chip" data-kh-starter-idx="${i}">${escapeHtml(sp.label)}</button>
        `).join('')}
      </div>

      <form id="kh-ai-form" class="kh-ai-form">
        <label for="kh-ai-input" class="kh-sr-only">Klinik sorunuzu Türkçe veya Almanca yazın</label>
        <textarea id="kh-ai-input" class="kh-textarea" rows="3" placeholder="Türkçe veya Almanca sorun... (ör. Apixaban kullanan hastada SPA ne zaman? / Cerraha bu vakayı erteleme sebebimi nasıl anlatırım?)"></textarea>
        <div class="kh-form-footer">
          <span class="kh-hint">Ctrl+Enter / ⌘+Enter ile gönder</span>
          <button type="submit" id="kh-ai-submit" class="kh-primary-btn">✨ Yanıtla</button>
        </div>
      </form>

      <div id="kh-ai-status" class="kh-status" role="status" aria-live="polite"></div>
      <div id="kh-ai-result"></div>
      <div id="kh-ai-history"></div>

      <details class="kh-gem-box">
        <summary>💎 Gemini Becerisi (Skill / Gem) — Telefon &amp; Bilgisayar İçin Özel Asistan</summary>
        <div class="kh-gem-body">
          <p class="kh-muted-text"><strong>Not:</strong> Google Drive’a haricen yüklenen beceri dosyaları Gemini arayüzünde otomatik görünmeyebilir. Aşağıdan <strong>Beceri Talimatını Kopyala</strong> butonuna basıp <code>gemini.google.com/customize/skills</code> sayfasında yeni beceri olarak yapıştırın (Bilgi dosyası olarak <code>${escapeHtml(gem.knowledgeFile || 'FACHARZT_KOMPLETT_NOTEBOOKLM.md')}</code> eklemeniz önerilir).</p>
          <div class="kh-inline-actions" style="margin-bottom: 8px; flex-wrap: wrap;">
            <a class="kh-primary-btn kh-link-btn-solid" href="${escapeHtml(hasGemUrl ? gem.gemUrl : 'https://gemini.google.com/customize/skills')}" target="_blank" rel="noopener noreferrer">
              ${hasGemUrl ? '💎 Gemini Becerisini Aç' : '🌐 Gemini Beceriler Sayfasını Aç'}
            </a>
            ${getCopyBtnHtml('kh-gem-prompt-text', 'Gemini Beceri talimatını kopyala', 'Beceri Talimatını Kopyala')}
          </div>
          <pre class="kh-gem-pre"><code id="kh-gem-prompt-text">${escapeHtml(gem.instructions || '')}</code></pre>
        </div>
      </details>
    `;

    const history = loadHistory();
    if (history.length) {
      const resEl = document.getElementById('kh-ai-result');
      if (resEl) resEl.innerHTML = renderAiResponseCard(history[0]);
    }
    renderHistoryList();
  }

  function renderDosingPanel() {
    const root = document.getElementById('kh-inner-dosing');
    if (!root) return;
    const presets = getHubData().PERFUSOR_CONVERTER_PRESETS || [];
    const recipes = getHubData().CARDIAC_HIGH_RISK_RECIPES || [];

    root.innerHTML = `
      <div class="kh-dsgvo-banner" role="note">
        <strong>⚠️ Klinik Kontrol:</strong> Tüm doz ve perfüzör hesapları eğitim/hızlı kontrol amaçlıdır; hastane içi <strong>SOP</strong> ve güncel <strong>Fachinformation</strong> ile teyit edin.
      </div>

      <section class="kh-card kh-calc-box">
        <div class="kh-card-top">
          <div>
            <h3 class="kh-card-title">⚖️ Obez &amp; Özellikli Hasta Doz Hesaplayıcı (TBW / IBW / LBW)</h3>
            <div class="kh-card-sub turkish-subtext">Boy, kilo ve cinsiyet girin — Devine (IBW) &amp; Janmahasatian (LBW) anında hesaplanır</div>
          </div>
        </div>
        <div class="kh-calc-grid">
          <label class="kh-field">
            <span>Kilo (kg)</span>
            <input type="number" id="kh-dose-weight" class="kh-num-input" value="140" min="30" max="300" step="1">
          </label>
          <label class="kh-field">
            <span>Boy (cm)</span>
            <input type="number" id="kh-dose-height" class="kh-num-input" value="170" min="120" max="230" step="1">
          </label>
          <label class="kh-field">
            <span>Cinsiyet</span>
            <select id="kh-dose-sex" class="kh-num-input">
              <option value="m" selected>Erkek (M)</option>
              <option value="f">Kadın (W)</option>
            </select>
          </label>
        </div>
        <div class="kh-metric-row" id="kh-dose-metrics"></div>
        <div class="kh-dosing-table-wrap">
          <table class="kh-dosing-table">
            <thead>
              <tr>
                <th>İlaç</th>
                <th>Baz</th>
                <th>Doz Aralığı</th>
                <th>Hesaplanan Doz</th>
              </tr>
            </thead>
            <tbody id="kh-dose-tbody"></tbody>
          </table>
        </div>
      </section>

      <section class="kh-card kh-calc-box">
        <div class="kh-card-top">
          <div>
            <h3 class="kh-card-title">💉 50 ml Perfüzör Dönüştürücü (ml/h ↔ Doz)</h3>
            <div class="kh-card-sub turkish-subtext">Almanya standart şırınga konsantrasyonları (kilo alanını yukarıdan alır veya buradan düzenlenir)</div>
          </div>
        </div>
        <div class="kh-calc-grid kh-calc-grid-perf">
          <label class="kh-field kh-field-wide">
            <span>Perfüzör (50 ml / 40 ml)</span>
            <select id="kh-perf-preset" class="kh-num-input">
              ${presets.map(p => `<option value="${escapeHtml(p.id)}">${escapeHtml(p.label)}</option>`).join('')}
            </select>
          </label>
          <label class="kh-field">
            <span>Hız (ml/h)</span>
            <input type="number" id="kh-perf-ml" class="kh-num-input" value="4.2" min="0" max="200" step="0.1">
          </label>
          <label class="kh-field">
            <span id="kh-perf-dose-label">Doz (µg/kg/min)</span>
            <input type="number" id="kh-perf-dose" class="kh-num-input" value="0.1" min="0" max="100" step="0.01">
          </label>
          <label class="kh-field">
            <span>Ağırlık (kg)</span>
            <input type="number" id="kh-perf-weight" class="kh-num-input" value="70" min="20" max="250" step="1">
          </label>
        </div>
        <div id="kh-perf-summary" class="kh-tip-inline"></div>
      </section>

      ${recipes.map(r => `
        <article class="kh-card kh-card-highlight">
          <div class="kh-card-top">
            <div>
              <h3 class="kh-card-title">🫀 ${escapeHtml(r.titleDE)}</h3>
              <div class="kh-card-sub turkish-subtext">${escapeHtml(r.titleTR)}</div>
            </div>
            <span class="kh-badge kh-badge-warn">Kardiyak Risk</span>
          </div>
          <div class="kh-info-cell">
            <span class="kh-cell-label">🎯 Hemodinamik Hedefler</span>
            <div>${escapeHtml(r.goalsDE)}</div>
            <div class="turkish-subtext kh-tr-line">${escapeHtml(r.goalsTR)}</div>
          </div>
          <div class="kh-body-sm" style="margin-top:8px;">${formatSafeInline(r.regimenDE)}</div>
          <div class="turkish-subtext kh-tr-line">${formatSafeInline(r.regimenTR)}</div>
        </article>
      `).join('')}
    `;

    updateDosingWeightsUI();
    updatePerfusorUI('ml_to_dose');
  }

  function formatDoseNum(val) {
    if (val >= 100) return String(Math.round(val));
    if (val >= 10) return String(Math.round(val * 10) / 10);
    return String(Math.round(val * 100) / 100);
  }

  function updateDosingWeightsUI() {
    const metricsEl = document.getElementById('kh-dose-metrics');
    const tbodyEl = document.getElementById('kh-dose-tbody');
    if (!metricsEl || !tbodyEl) return;
    const w = Number(document.getElementById('kh-dose-weight')?.value) || 0;
    const h = Number(document.getElementById('kh-dose-height')?.value) || 0;
    const sex = document.getElementById('kh-dose-sex')?.value || 'm';
    const res = calculateWeights(w, h, sex);

    metricsEl.innerHTML = `
      <div class="kh-metric-chip"><span>TBW</span><strong>${res.tbw} kg</strong></div>
      <div class="kh-metric-chip"><span>IBW</span><strong>${res.ibw} kg</strong></div>
      <div class="kh-metric-chip kh-metric-accent"><span>LBW</span><strong>${res.lbw} kg</strong></div>
      <div class="kh-metric-chip"><span>VKİ / BMI</span><strong>${res.bmi} kg/m²</strong></div>
    `;

    const drugs = getHubData().OBESE_DOSING_DRUGS || [];
    tbodyEl.innerHTML = drugs.map(d => {
      const basisWeight = d.basis === 'TBW' ? res.tbw : (d.basis === 'IBW' ? res.ibw : res.lbw);
      const lowVal = formatDoseNum(d.low * basisWeight);
      const highVal = formatDoseNum(d.high * basisWeight);
      const calcText = d.low === d.high ? `${lowVal} ${d.unit}` : `${lowVal}–${highVal} ${d.unit}`;
      const perKgText = d.low === d.high ? `${d.low} ${d.unit}/kg` : `${d.low}–${d.high} ${d.unit}/kg`;
      return `
        <tr>
          <td>
            <strong>${escapeHtml(d.nameDE)}</strong>
            <div class="kh-table-note turkish-subtext">${escapeHtml(d.maxNoteTR)}</div>
          </td>
          <td><span class="kh-badge ${d.basis === 'LBW' ? 'kh-badge-accent' : (d.basis === 'TBW' ? 'kh-badge-warn' : '')}">${escapeHtml(d.basis)}</span></td>
          <td>${escapeHtml(perKgText)}</td>
          <td><strong>${escapeHtml(calcText)}</strong></td>
        </tr>
      `;
    }).join('');
  }

  function updatePerfusorUI(direction = 'ml_to_dose') {
    const presetSel = document.getElementById('kh-perf-preset');
    const mlInput = document.getElementById('kh-perf-ml');
    const doseInput = document.getElementById('kh-perf-dose');
    const wtInput = document.getElementById('kh-perf-weight');
    const doseLabel = document.getElementById('kh-perf-dose-label');
    const summaryEl = document.getElementById('kh-perf-summary');
    if (!presetSel || !mlInput || !doseInput || !wtInput) return;

    const presets = getHubData().PERFUSOR_CONVERTER_PRESETS || [];
    const preset = presets.find(p => p.id === presetSel.value) || presets[0];
    if (!preset) return;
    if (doseLabel) doseLabel.textContent = `Doz (${preset.doseUnit})`;

    const wt = Number(wtInput.value) || 70;
    if (direction === 'dose_to_ml') {
      const dose = Number(doseInput.value);
      const ml = convertPerfusorRate(preset, Number.isFinite(dose) ? dose : 0, 'dose_to_ml', wt);
      mlInput.value = String(ml);
    } else {
      const ml = Number(mlInput.value);
      const dose = convertPerfusorRate(preset, Number.isFinite(ml) ? ml : 0, 'ml_to_dose', wt);
      doseInput.value = String(dose);
    }

    if (summaryEl) {
      summaryEl.innerHTML = `<strong>⚡ Sonuç:</strong> ${escapeHtml(mlInput.value)} ml/h = <strong>${escapeHtml(doseInput.value)} ${escapeHtml(preset.doseUnit)}</strong> (${wt} kg) · Tipik aralık: <strong>${escapeHtml(preset.typicalRange)}</strong>`;
    }
  }

  function renderPremedPanel() {
    const root = document.getElementById('kh-inner-premed');
    if (!root) return;
    const groups = [
      { id: 'all', label: 'Tümü' },
      { id: 'doak', label: 'DOAK' },
      { id: 'vka', label: 'VKA / Marcumar' },
      { id: 'heparin', label: 'Heparin / NMH' },
      { id: 'antiplatelet', label: 'Antiagregan' },
      { id: 'metabolic', label: 'GLP-1 / SGLT2 / DM' },
      { id: 'cardio', label: 'Kardiyo' },
      { id: 'neuro_other', label: 'Nöro / Diğer' }
    ];
    root.innerHTML = `
      <div class="kh-search-bar">
        <span aria-hidden="true">🔍</span>
        <input type="search" id="kh-premed-search" class="kh-search-input" placeholder="İlaç veya marka ara (Eliquis, Xarelto, Marcumar, Ozempic, Jardiance, Ramipril...)" autocomplete="off">
      </div>
      <div class="kh-chip-row" id="kh-premed-groups" role="group" aria-label="İlaç grupları">
        ${groups.map(g => `<button type="button" class="kh-chip ${g.id === 'all' ? 'active' : ''}" data-kh-premed-group="${g.id}">${escapeHtml(g.label)}</button>`).join('')}
      </div>
      <div id="kh-premed-count" class="kh-count-meta"></div>
      <div id="kh-premed-list" class="kh-card-grid"></div>
    `;
    updatePremedList('', 'all');
  }

  function updatePremedList(query, group) {
    const listEl = document.getElementById('kh-premed-list');
    const countEl = document.getElementById('kh-premed-count');
    if (!listEl) return;
    const all = getHubData().PREMED_MEDICATIONS || [];
    const filtered = filterPremedMedications(all, query, group);
    if (countEl) countEl.textContent = `${filtered.length} / ${all.length} ilaç · Kaynak: DGAI S1 (2024) · ESAIC · ESC`;
    if (!filtered.length) {
      listEl.innerHTML = `<div class="kh-empty">Eşleşen ilaç bulunamadı. “AI Asistan” sekmesinden sorabilirsiniz.</div>`;
      return;
    }
    listEl.innerHTML = filtered.map(item => `
      <article class="kh-card">
        <div class="kh-card-top">
          <div>
            <h3 class="kh-card-title">${escapeHtml(item.nameDE)}</h3>
            <div class="kh-card-sub">${escapeHtml(item.brandsDE)} · <span class="turkish-subtext">TR: ${escapeHtml(item.trEquiv)}</span></div>
          </div>
          <span class="kh-badge kh-badge-accent">${escapeHtml(item.groupLabelDE)}</span>
        </div>
        <div class="kh-info-grid">
          <div class="kh-info-cell">
            <span class="kh-cell-label">⏱️ OP Öncesi Kesim</span>
            <div>${escapeHtml(item.opPauseDE)}</div>
            <div class="turkish-subtext kh-tr-line">${escapeHtml(item.opPauseTR)}</div>
          </div>
          <div class="kh-info-cell">
            <span class="kh-cell-label">💉 SPA / EDA Öncesi (DGAI S1)</span>
            <div>${escapeHtml(item.neuraxialBeforeDE)}</div>
            <div class="turkish-subtext kh-tr-line">${escapeHtml(item.neuraxialBeforeTR)}</div>
          </div>
        </div>
        <details class="kh-details-more">
          <summary>🔍 Detay: Kateter Sonrası, Antidot &amp; K.O. Notu</summary>
          <div class="kh-info-grid kh-details-grid">
            <div class="kh-info-cell">
              <span class="kh-cell-label">🔓 Ponksiyon / Kateter Sonrası</span>
              <div>${escapeHtml(item.neuraxialAfterDE)}</div>
              <div class="turkish-subtext kh-tr-line">${escapeHtml(item.neuraxialAfterTR)}</div>
            </div>
            <div class="kh-info-cell">
              <span class="kh-cell-label">🚨 Acil / Antidot</span>
              <div>${escapeHtml(item.emergencyDE)}</div>
              <div class="turkish-subtext kh-tr-line">${escapeHtml(item.emergencyTR)}</div>
            </div>
          </div>
          ${item.koNoteDE ? `
          <div class="kh-ko-inline" style="margin-top:8px;">
            <strong>⚠️</strong> ${escapeHtml(item.koNoteDE)}
            <div class="turkish-subtext kh-tr-line">${escapeHtml(item.koNoteTR)}</div>
          </div>` : ''}
        </details>
        <div class="kh-card-foot">${escapeHtml(item.guideline)}</div>
      </article>
    `).join('');
  }

  function renderSozialPanel() {
    const root = document.getElementById('kh-inner-sozial');
    if (!root) return;
    const sections = [
      { id: 'elogbuch', label: '📋 eLogbuch & Takvim' },
      { id: 'sozialversicherung', label: '🏛️ Sozialversicherung' },
      { id: 'leistungsfaehigkeit', label: '📊 AU / EMR / GdB / Pflege' },
      { id: 'medizinrecht', label: '⚖️ Medizinrecht & BtM' },
      { id: 'gutachten', label: '📝 2 Gutachten Rehberi' }
    ];
    root.innerHTML = `
      <div class="kh-dsgvo-banner" role="note">
        <strong>📌 ÄKNO Defizitausgleich &amp; 2 Gutachten:</strong> Klinik beceriniz tam kabul edilmiş; eksik görülen başlıklar <strong>Sozialversicherung, Leistungsfähigkeit, GdB, Pflegebedürftigkeit</strong> ve sınav gününde sunulacak <strong>2 Gutachten</strong> üzerinedir.
      </div>
      <div class="kh-chip-row" id="kh-sozial-nav" role="group" aria-label="ÄKNO Bölümleri">
        ${sections.map(s => `<button type="button" class="kh-chip ${activeSozialSection === s.id ? 'active' : ''}" data-kh-sozial-sec="${s.id}">${escapeHtml(s.label)}</button>`).join('')}
      </div>
      <div id="kh-sozial-content"></div>
    `;
    updateSozialContent(activeSozialSection);
  }

  function updateSozialContent(secId) {
    const contentEl = document.getElementById('kh-sozial-content');
    if (!contentEl) return;
    const data = (getHubData().AEKNO_SOZIALMEDIZIN_DATA) || {};
    if (secId === 'gutachten') {
      const g = data.gutachten || {};
      contentEl.innerHTML = `
        <article class="kh-card kh-card-highlight">
          <p>${formatSafeInline(g.introDE || '')}</p>
          <p class="turkish-subtext kh-tr-line">${formatSafeInline(g.introTR || '')}</p>
        </article>

        <h3 class="kh-section-h">📋 7 Adımda Standart Gutachten Yapısı</h3>
        <div class="kh-step-list">
          ${(g.structure || []).map(st => `
            <div class="kh-step-row">
              <strong>${escapeHtml(st.step)}</strong>
              <div>${escapeHtml(st.de)}</div>
              <div class="turkish-subtext kh-tr-line">${escapeHtml(st.tr)}</div>
            </div>
          `).join('')}
        </div>

        <h3 class="kh-section-h">🧩 Anestezi / YBÜ / Ağrı İçin 4 Örnek Şablon</h3>
        <div class="kh-card-grid">
          ${(g.templates || []).map(tpl => `
            <article class="kh-card">
              <h4 class="kh-card-title">${escapeHtml(tpl.titleDE)}</h4>
              <div class="turkish-subtext kh-card-sub">${escapeHtml(tpl.titleTR)}</div>
              <p class="kh-body-sm">${escapeHtml(tpl.focusDE)}</p>
              <p class="turkish-subtext kh-tr-line">${escapeHtml(tpl.focusTR)}</p>
            </article>
          `).join('')}
        </div>

        <h3 class="kh-section-h">🗣️ Hazır Gutachten Cümleleri (Konjunktiv I / Indikativ)</h3>
        <div class="kh-card-grid">
          ${(g.phrases || []).map((ph, idx) => {
            const pid = `kh-gut-ph-${idx}`;
            return `
              <article class="kh-card">
                <div class="kh-card-top">
                  <span class="kh-badge kh-badge-accent">${escapeHtml(ph.tag)}</span>
                  <div class="kh-inline-actions">
                    <button type="button" class="kh-action-btn kh-speak-btn" data-kh-speak-text="${escapeHtml(ph.de)}" aria-label="Cümleyi sesli oku">🔊 Dinle</button>
                    ${getCopyBtnHtml(pid, 'Gutachten cümlesini kopyala', 'Kopyala')}
                  </div>
                </div>
                <p id="${pid}" class="kh-phrase-quote">${escapeHtml(ph.de)}</p>
                <div class="turkish-subtext kh-tr-line">${escapeHtml(ph.tr)}</div>
              </article>
            `;
          }).join('')}
        </div>

        <h3 class="kh-section-h">🎯 Jürinin Gutachten Hakkında Sorabileceği 6 Klasik Soru</h3>
        <div class="kh-qa-list">
          ${(g.defenseQuestions || []).map(dq => `
            <details class="kh-qa-item">
              <summary>${escapeHtml(dq.qDE)}</summary>
              <div class="kh-qa-body">
                <div>${escapeHtml(dq.aDE)}</div>
                <div class="turkish-subtext kh-tr-line">${escapeHtml(dq.aTR)}</div>
              </div>
            </details>
          `).join('')}
        </div>
      `;
      return;
    }

    const cards = Array.isArray(data[secId]) ? data[secId] : [];
    contentEl.innerHTML = `<div class="kh-card-grid">
      ${cards.map(c => `
        <article class="kh-card">
          <h3 class="kh-card-title">${escapeHtml(c.titleDE)}</h3>
          <div class="turkish-subtext kh-card-sub">${escapeHtml(c.titleTR)}</div>
          <div class="kh-body-sm">${formatSafeInline(c.bodyDE)}</div>
          <div class="turkish-subtext kh-tr-line">${formatSafeInline(c.bodyTR)}</div>
          ${c.examTipDE ? `
          <div class="kh-tip-inline">
            <strong>💡 Sınav / Klinik:</strong> ${escapeHtml(c.examTipDE)}
            <div class="turkish-subtext kh-tr-line">${escapeHtml(c.examTipTR)}</div>
          </div>` : ''}
        </article>
      `).join('')}
    </div>`;
  }

  function renderRedemittelPanel() {
    const root = document.getElementById('kh-inner-redemittel');
    if (!root) return;
    const cats = [
      { id: 'all', label: 'Tümü' },
      { id: 'email_crisis', label: 'E-posta & Kriz' },
      { id: 'premed', label: 'Prämedikation' },
      { id: 'handover', label: 'SBAR / Devir' },
      { id: 'negotiation', label: 'Cerrah Müzakere' },
      { id: 'family', label: 'Hasta Yakını' },
      { id: 'documentation', label: 'Dokümantasyon' },
      { id: 'shift', label: 'Nöbet & Ekip' }
    ];
    root.innerHTML = `
      <div class="kh-search-bar">
        <span aria-hidden="true">🔍</span>
        <input type="search" id="kh-rm-search" class="kh-search-input" placeholder="Durum veya cümle ara (SBAR, SPIKES, GLP-1, Schweigepflicht, Delir, BtM...)" autocomplete="off">
      </div>
      <div class="kh-chip-row" id="kh-rm-cats" role="group" aria-label="Cümle kategorileri">
        ${cats.map(c => `<button type="button" class="kh-chip ${c.id === 'all' ? 'active' : ''}" data-kh-rm-cat="${c.id}">${escapeHtml(c.label)}</button>`).join('')}
      </div>
      <div id="kh-rm-count" class="kh-count-meta"></div>
      <div id="kh-rm-list" class="kh-card-grid"></div>
    `;
    updateRedemittelList('', 'all');
  }

  function updateRedemittelList(query, cat) {
    const listEl = document.getElementById('kh-rm-list');
    const countEl = document.getElementById('kh-rm-count');
    if (!listEl) return;
    const all = getHubData().KLINIK_REDEMITTEL || [];
    const filtered = filterRedemittel(all, query, cat);
    if (countEl) countEl.textContent = `${filtered.length} / ${all.length} hazır hastane cümlesi`;
    if (!filtered.length) {
      listEl.innerHTML = `<div class="kh-empty">Eşleşen cümle bulunamadı.</div>`;
      return;
    }
    listEl.innerHTML = filtered.map(item => {
      const textId = `kh-rm-txt-${item.id}`;
      return `
        <article class="kh-card">
          <div class="kh-card-top">
            <div>
              <h3 class="kh-card-title">${escapeHtml(item.titleDE)}</h3>
              <div class="kh-card-sub turkish-subtext">${escapeHtml(item.titleTR)}</div>
            </div>
            <span class="kh-badge">${escapeHtml(item.categoryDE)}</span>
          </div>
          <p id="${textId}" class="kh-phrase-quote">${escapeHtml(item.german)}</p>
          <p class="turkish-subtext kh-tr-line">${escapeHtml(item.turkish)}</p>
          <div class="kh-card-actions-bar">
            <div class="kh-inline-actions">
              <button type="button" class="kh-action-btn kh-speak-btn" data-kh-speak-text="${escapeHtml(item.german)}" aria-label="Almanca cümleyi dinle">🔊 Dinle</button>
              ${getCopyBtnHtml(textId, `${item.titleDE} cümlesini kopyala`, 'Kopyala')}
            </div>
          </div>
          ${item.tipDE ? `<div class="kh-tip-inline"><strong>💡</strong> ${escapeHtml(item.tipDE)} <span class="turkish-subtext">— ${escapeHtml(item.tipTR)}</span></div>` : ''}
        </article>
      `;
    }).join('');
  }

  function renderTrDePanel() {
    const root = document.getElementById('kh-inner-trde');
    if (!root) return;
    const kinds = [
      { id: 'all', label: 'Tümü' },
      { id: 'drug', label: '💊 TR→DE İlaçlar' },
      { id: 'perfusor', label: '💉 50 ml Perfüzör' },
      { id: 'abbr', label: `🔤 Kısaltmalar (${getAbbrevData().length})` }
    ];
    root.innerHTML = `
      <div class="kh-search-bar">
        <span aria-hidden="true">🔍</span>
        <input type="search" id="kh-trde-search" class="kh-search-input" placeholder="İlaç, perfüzör veya kısaltma ara (Akrinor, Piritramid, Noradrenalin, KCl, ITN, PDK, AHB...)" autocomplete="off">
      </div>
      <div class="kh-chip-row" id="kh-trde-kinds" role="group" aria-label="Tür filtresi">
        ${kinds.map(k => `<button type="button" class="kh-chip ${k.id === 'all' ? 'active' : ''}" data-kh-trde-kind="${k.id}">${escapeHtml(k.label)}</button>`).join('')}
      </div>
      <div id="kh-trde-count" class="kh-count-meta"></div>
      <div id="kh-trde-list" class="kh-card-grid"></div>
    `;
    updateTrDeList('', 'all');
  }

  function updateTrDeList(query, kind) {
    const listEl = document.getElementById('kh-trde-list');
    const countEl = document.getElementById('kh-trde-count');
    if (!listEl) return;
    const dp = getHubData().TR_DE_DRUGS_AND_PERFUSORS || [];
    const abbrs = getAbbrevData();
    const filtered = filterTrDeItems(dp, abbrs, query, kind);
    if (countEl) {
      countEl.textContent = `${filtered.length} sonuç gösteriliyor (${dp.length} ilaç/perfüzör + ${abbrs.length} tıbbi kısaltma · Haus-SOP kontrol edin)`;
    }
    if (!filtered.length) {
      listEl.innerHTML = `<div class="kh-empty">Eşleşen ilaç, perfüzör veya kısaltma bulunamadı.</div>`;
      return;
    }
    listEl.innerHTML = filtered.map(entry => {
      if (entry.entryType === 'abbr') {
        const ab = entry.data;
        return `
          <article class="kh-card">
            <div class="kh-card-top">
              <div>
                <h3 class="kh-card-title">${escapeHtml(ab.abbr)} — ${escapeHtml(ab.de_full)}</h3>
                <div class="kh-card-sub turkish-subtext">${escapeHtml(ab.tr_full)}</div>
              </div>
              <span class="kh-badge">🔤 Kısaltma</span>
            </div>
            <div class="kh-body-sm">${escapeHtml(ab.de_desc)}</div>
            <div class="turkish-subtext kh-tr-line">${escapeHtml(ab.tr_desc)}</div>
            ${ab.exam_pearl ? `<div class="kh-tip-inline">${formatSafeInline(ab.exam_pearl)} <div class="turkish-subtext kh-tr-line">${formatSafeInline(ab.exam_pearl_tr || '')}</div></div>` : ''}
          </article>
        `;
      }
      const item = entry.data;
      const isPerf = item.kind === 'perfusor';
      return `
        <article class="kh-card ${isPerf ? 'kh-card-perfusor' : ''}">
          <div class="kh-card-top">
            <div>
              <h3 class="kh-card-title">${escapeHtml(item.nameDE)}</h3>
              <div class="kh-card-sub">${escapeHtml(item.brandsDE)} · <span class="turkish-subtext">TR: ${escapeHtml(item.trName)}</span></div>
            </div>
            <span class="kh-badge ${isPerf ? 'kh-badge-warn' : 'kh-badge-accent'}">${isPerf ? '💉 Perfüzör' : '💊 TR→DE'}</span>
          </div>
          <div class="kh-info-grid kh-info-grid-2">
            <div class="kh-info-cell">
              <span class="kh-cell-label">🎯 Standart Doz</span>
              <div>${formatSafeInline(item.standardDoseDE)}</div>
              <div class="turkish-subtext kh-tr-line">${formatSafeInline(item.standardDoseTR)}</div>
            </div>
            <div class="kh-info-cell">
              <span class="kh-cell-label">🧪 Sulandırma / Perfüzör</span>
              <div>${formatSafeInline(item.perfusorDE)}</div>
              <div class="turkish-subtext kh-tr-line">${formatSafeInline(item.perfusorTR)}</div>
            </div>
          </div>
          <div class="kh-tip-inline">
            <strong>💡</strong> ${formatSafeInline(item.clinicalPearlDE)}
            <div class="turkish-subtext kh-tr-line">${formatSafeInline(item.clinicalPearlTR)}</div>
          </div>
        </article>
      `;
    }).join('');
  }

  // --- AI Form Submission ---

  async function submitAiQuestion(rawQuestion) {
    if (aiBusy) return;
    const question = String(rawQuestion || '').trim();
    const statusEl = document.getElementById('kh-ai-status');
    const resultEl = document.getElementById('kh-ai-result');
    const submitBtn = document.getElementById('kh-ai-submit');
    if (!question) {
      if (statusEl) statusEl.textContent = 'Lütfen önce bir soru yazın.';
      return;
    }

    if (typeof global.GeminiAIEvaluator !== 'function') {
      if (statusEl) statusEl.textContent = 'Gemini AI modülü yüklenemedi.';
      return;
    }

    aiBusy = true;
    if (submitBtn) submitBtn.disabled = true;
    if (statusEl) statusEl.textContent = '⏳ Kılavuzlara göre hazırlanıyor (10 saniyelik format)...';

    const modeObj = AI_MODES.find(m => m.id === activeAiMode) || AI_MODES[0];
    const history = loadHistory();
    try {
      const evaluator = new global.GeminiAIEvaluator();
      const response = await evaluator.askClinicalAssistant({
        question,
        mode: activeAiMode,
        history: history.map(h => ({ question: h.question, quickDecisionDE: h.response && h.response.quickDecisionDE }))
      });
      const entry = {
        question,
        mode: activeAiMode,
        modeLabel: `${modeObj.icon} ${modeObj.labelTR}`,
        timestamp: Date.now(),
        response
      };
      const updated = [entry, ...history.filter(h => h.question !== question)].slice(0, MAX_HISTORY_ITEMS);
      saveHistory(updated);
      if (resultEl) resultEl.innerHTML = renderAiResponseCard(entry);
      if (statusEl) statusEl.textContent = '';
      renderHistoryList();
    } catch (err) {
      if (statusEl) {
        statusEl.textContent = `❌ Yanıt alınamadı (${(err && err.message) || 'bağlantı hatası'}). İnternet bağlantısını veya Ayarlar’daki Gemini API anahtarını kontrol edin.`;
      }
    } finally {
      aiBusy = false;
      if (submitBtn) submitBtn.disabled = false;
    }
  }

  // --- Tab Switching & Accessibility ---

  function switchTab(tabId, focusTab = false) {
    const valid = TAB_IDS.includes(tabId) ? tabId : 'assistant';
    activeTab = valid;
    const dialog = document.getElementById('klinik-hub-modal');
    if (!dialog) return;

    dialog.querySelectorAll('[role="tab"]').forEach(btn => {
      const isSelected = btn.getAttribute('data-kh-tab') === valid;
      btn.setAttribute('aria-selected', String(isSelected));
      btn.setAttribute('tabindex', isSelected ? '0' : '-1');
      if (isSelected) {
        if (typeof btn.scrollIntoView === 'function') {
          try { btn.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } catch (e) {}
        }
        if (focusTab) btn.focus();
      }
    });

    dialog.querySelectorAll('[role="tabpanel"]').forEach(panel => {
      const match = panel.getAttribute('data-kh-panel') === valid;
      panel.hidden = !match;
    });

    if (valid === 'assistant' && !document.getElementById('kh-ai-form')) renderAssistantPanel();
    if (valid === 'dosing' && !document.getElementById('kh-dose-weight')) renderDosingPanel();
    if (valid === 'premed' && !document.getElementById('kh-premed-search')) renderPremedPanel();
    if (valid === 'sozial' && !document.getElementById('kh-sozial-nav')) renderSozialPanel();
    if (valid === 'redemittel' && !document.getElementById('kh-rm-search')) renderRedemittelPanel();
    if (valid === 'trde' && !document.getElementById('kh-trde-search')) renderTrDePanel();
  }

  function open(tabId = 'assistant') {
    if (!isInitialized) init();
    const dialog = ensureDialogElement();
    if (!dialog) return;
    switchTab(tabId);
    if (!dialog.open) {
      if (typeof dialog.showModal === 'function') dialog.showModal();
      else dialog.setAttribute('open', '');
    }
    setTimeout(() => {
      if (tabId === 'assistant') document.getElementById('kh-ai-input')?.focus();
      else if (tabId === 'dosing') document.getElementById('kh-dose-weight')?.focus();
      else if (tabId === 'premed') document.getElementById('kh-premed-search')?.focus();
      else if (tabId === 'redemittel') document.getElementById('kh-rm-search')?.focus();
      else if (tabId === 'trde') document.getElementById('kh-trde-search')?.focus();
    }, 60);
  }

  function close() {
    const dialog = document.getElementById('klinik-hub-modal');
    if (dialog && dialog.open) {
      if (typeof dialog.close === 'function') dialog.close();
      else dialog.removeAttribute('open');
    }
    stopAnySpeech();
  }

  // --- Event Binding ---

  function bindDialogEvents(dialog) {
    dialog.addEventListener('close', () => {
      stopAnySpeech();
    });

    // Safari fallback for closedby="any" (Modern Web Guidance dialog guide)
    if (typeof HTMLDialogElement !== 'undefined' && !('closedBy' in HTMLDialogElement.prototype)) {
      const outside = (e) => {
        const r = dialog.getBoundingClientRect();
        return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
      };
      let pressedOutside = false;
      dialog.addEventListener('pointerdown', (e) => { pressedOutside = outside(e); });
      dialog.addEventListener('pointerup', (e) => {
        if (pressedOutside && outside(e) && dialog.open) dialog.close();
        pressedOutside = false;
      });
    }

    // Keyboard navigation on tablist
    const tablist = dialog.querySelector('[role="tablist"]');
    if (tablist) {
      tablist.addEventListener('keydown', (e) => {
        const tabs = Array.from(tablist.querySelectorAll('[role="tab"]'));
        const idx = tabs.indexOf(document.activeElement);
        if (idx === -1) return;
        let nextIdx = -1;
        if (e.key === 'ArrowRight') nextIdx = (idx + 1) % tabs.length;
        else if (e.key === 'ArrowLeft') nextIdx = (idx - 1 + tabs.length) % tabs.length;
        else if (e.key === 'Home') nextIdx = 0;
        else if (e.key === 'End') nextIdx = tabs.length - 1;
        if (nextIdx !== -1) {
          e.preventDefault();
          switchTab(tabs[nextIdx].getAttribute('data-kh-tab'), true);
        }
      });
    }

    // Delegated click handler inside dialog
    dialog.addEventListener('click', (e) => {
      if (e.target.closest('#klinik-hub-close')) {
        close();
        return;
      }

      const tabBtn = e.target.closest('[data-kh-tab]');
      if (tabBtn) {
        switchTab(tabBtn.getAttribute('data-kh-tab'));
        return;
      }

      const copyBtn = e.target.closest('[data-kh-copy-target]');
      if (copyBtn) {
        const target = document.getElementById(copyBtn.getAttribute('data-kh-copy-target'));
        if (target) copyFromText(copyBtn, target.innerText || target.textContent || '');
        return;
      }

      const speakBtn = e.target.closest('[data-kh-speak-text]');
      if (speakBtn) {
        speakGermanPhrase(speakBtn.getAttribute('data-kh-speak-text'), speakBtn);
        return;
      }

      const modeBtn = e.target.closest('[data-kh-ai-mode]');
      if (modeBtn) {
        activeAiMode = modeBtn.getAttribute('data-kh-ai-mode');
        dialog.querySelectorAll('[data-kh-ai-mode]').forEach(b => b.classList.toggle('active', b === modeBtn));
        return;
      }

      const starterBtn = e.target.closest('[data-kh-starter-idx]');
      if (starterBtn) {
        const sp = AI_STARTER_PROMPTS[Number(starterBtn.getAttribute('data-kh-starter-idx'))];
        if (sp) {
          activeAiMode = sp.mode;
          dialog.querySelectorAll('[data-kh-ai-mode]').forEach(b => b.classList.toggle('active', b.getAttribute('data-kh-ai-mode') === sp.mode));
          const inp = document.getElementById('kh-ai-input');
          if (inp) {
            inp.value = sp.text;
            inp.focus();
          }
        }
        return;
      }

      const histBtn = e.target.closest('[data-kh-history-idx]');
      if (histBtn) {
        const hist = loadHistory();
        const entry = hist[Number(histBtn.getAttribute('data-kh-history-idx'))];
        const resEl = document.getElementById('kh-ai-result');
        if (entry && resEl) resEl.innerHTML = renderAiResponseCard(entry);
        return;
      }

      if (e.target.closest('#kh-btn-clear-history')) {
        saveHistory([]);
        renderHistoryList();
        const resEl = document.getElementById('kh-ai-result');
        if (resEl) resEl.innerHTML = '';
        return;
      }

      const premedGrp = e.target.closest('[data-kh-premed-group]');
      if (premedGrp) {
        const grp = premedGrp.getAttribute('data-kh-premed-group');
        dialog.querySelectorAll('[data-kh-premed-group]').forEach(b => b.classList.toggle('active', b === premedGrp));
        updatePremedList(document.getElementById('kh-premed-search')?.value || '', grp);
        return;
      }

      const sozialBtn = e.target.closest('[data-kh-sozial-sec]');
      if (sozialBtn) {
        activeSozialSection = sozialBtn.getAttribute('data-kh-sozial-sec');
        dialog.querySelectorAll('[data-kh-sozial-sec]').forEach(b => b.classList.toggle('active', b === sozialBtn));
        updateSozialContent(activeSozialSection);
        return;
      }

      const rmCat = e.target.closest('[data-kh-rm-cat]');
      if (rmCat) {
        const cat = rmCat.getAttribute('data-kh-rm-cat');
        dialog.querySelectorAll('[data-kh-rm-cat]').forEach(b => b.classList.toggle('active', b === rmCat));
        updateRedemittelList(document.getElementById('kh-rm-search')?.value || '', cat);
        return;
      }

      const trdeKind = e.target.closest('[data-kh-trde-kind]');
      if (trdeKind) {
        const kind = trdeKind.getAttribute('data-kh-trde-kind');
        dialog.querySelectorAll('[data-kh-trde-kind]').forEach(b => b.classList.toggle('active', b === trdeKind));
        updateTrDeList(document.getElementById('kh-trde-search')?.value || '', kind);
        return;
      }
    });

    // Delegated input & submit
    dialog.addEventListener('input', (e) => {
      if (e.target.id === 'kh-premed-search') {
        const grp = dialog.querySelector('[data-kh-premed-group].active')?.getAttribute('data-kh-premed-group') || 'all';
        updatePremedList(e.target.value, grp);
      } else if (e.target.id === 'kh-rm-search') {
        const cat = dialog.querySelector('[data-kh-rm-cat].active')?.getAttribute('data-kh-rm-cat') || 'all';
        updateRedemittelList(e.target.value, cat);
      } else if (e.target.id === 'kh-trde-search') {
        const kind = dialog.querySelector('[data-kh-trde-kind].active')?.getAttribute('data-kh-trde-kind') || 'all';
        updateTrDeList(e.target.value, kind);
      } else if (e.target.id === 'kh-dose-weight' || e.target.id === 'kh-dose-height' || e.target.id === 'kh-dose-sex') {
        updateDosingWeightsUI();
      } else if (e.target.id === 'kh-perf-ml' || e.target.id === 'kh-perf-weight') {
        updatePerfusorUI('ml_to_dose');
      } else if (e.target.id === 'kh-perf-dose') {
        updatePerfusorUI('dose_to_ml');
      }
    });

    dialog.addEventListener('change', (e) => {
      if (e.target.id === 'kh-dose-sex') {
        updateDosingWeightsUI();
      } else if (e.target.id === 'kh-perf-preset') {
        updatePerfusorUI('ml_to_dose');
      }
    });

    dialog.addEventListener('submit', (e) => {
      if (e.target.id === 'kh-ai-form') {
        e.preventDefault();
        submitAiQuestion(document.getElementById('kh-ai-input')?.value || '');
      }
    });

    dialog.addEventListener('keydown', (e) => {
      if (e.target.id === 'kh-ai-input' && e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        submitAiQuestion(e.target.value);
      }
    });
  }

  function bindTriggerButtons() {
    const map = [
      ['btn-klinik-hub', 'assistant'],
      ['klinik-hub-trigger', 'assistant'],
      ['premed-trigger', 'premed'],
      ['sozialmedizin-trigger', 'sozial'],
      ['btn-study-klinik-hub', 'assistant']
    ];
    map.forEach(([id, tab]) => {
      const el = document.getElementById(id);
      if (el && !el.dataset.khBound) {
        el.dataset.khBound = '1';
        el.addEventListener('click', () => {
          const dd = document.getElementById('nav-tools-dropdown');
          if (dd) dd.classList.remove('active', 'open');
          const menuBtn = document.getElementById('nav-tools-menu-btn');
          if (menuBtn) menuBtn.setAttribute('aria-expanded', 'false');
          open(tab);
        });
      }
    });
  }

  function init() {
    if (typeof document === 'undefined') return;
    if (isInitialized) {
      bindTriggerButtons();
      return;
    }
    const dialog = ensureDialogElement();
    if (!dialog) return;
    bindDialogEvents(dialog);
    bindTriggerButtons();
    renderAssistantPanel();
    isInitialized = true;
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', init);
    } else {
      init();
    }
  }

  const KlinikHub = {
    TAB_IDS,
    AI_MODES,
    escapeHtml,
    formatSafeInline,
    calculateWeights,
    convertPerfusorRate,
    filterPremedMedications,
    filterRedemittel,
    filterTrDeItems,
    buildDialogInnerMarkup,
    open,
    close,
    switchTab,
    init
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = KlinikHub;
  }
  global.KlinikHub = KlinikHub;
})(typeof window !== 'undefined' ? window : this);
