/**
 * FACHARZTPRÜFUNG ANÄSTHESIOLOGIE - APPLICATION LOGIC & SMART PRACTICE ENGINE
 * Supports: Open Q&A Flashcards (self-assessment) + Multi-Choice Questions
 */

// --- Storage Keys & Cloud Sync Constants ---
const STORAGE_KEY = 'facharzt_anaesthesie_state_v2';
const AUTH_KEY = 'facharzt_auth_v1';
const CORRECT_PASS = 'egemelis';
const CLOUD_SYNC_ENDPOINT = 'https://api.restful-api.dev/objects/ff8081819f7e10ae019fdab2880b07e2';

document.addEventListener('DOMContentLoaded', () => {
  // Check dataset availability
  if (typeof EXAM_QUESTIONS === 'undefined' || !EXAM_QUESTIONS.length) {
    console.error('EXAM_QUESTIONS data not loaded!');
    return;
  }

  // Tag questions with 3-Stufen-Lernpfad (Stufe 1: Top-50 High-Yield & K.O. cases, Stufe 2: Klinische Vertiefung)
  if (typeof CurriculumEngine !== 'undefined' && CurriculumEngine.tagCurriculumStages) {
    CurriculumEngine.tagCurriculumStages(EXAM_QUESTIONS);
  }

  // --- Initial Application State ---
  let state = {
    currentIndex: 0,
    answers: {},       // { questionId: { selected: [indices], submitted: true/false, isCorrect: true/false, revealed: true/false } }
    flagged: {},       // { questionId: true/false }
    theme: 'sepia',
    subtitleMode: false, // Default collapsed so page is clean & uncluttered; user can click small button directly below or press U
    viewMode: 'learn',  // 'learn' (Sakin Çalışma) vs 'exam' (Düsseldorf Simülasyonu)
    filterMode: 'all',  // 'all', 'stage_1', 'stage_2', 'smart_session', 'unanswered', 'incorrect', 'review'
    typeFilter: 'all',    // 'all', 'options', 'open', 'image'
    ambossPillarFilter: 'all', // 'all', 'anaesthesie', 'intensiv', 'notfall', 'schmerz', 'pharmakologie'
    categoryFilter: 'all',
    randomOrder: false,
    studyMode: 'simulation', // 'simulation' (Mode A), 'guideline' (Mode B), 'flashcard' (Mode C)
    userNotes: {},
    speechRate: 1.15,        // Faster natural default (0.75x .. 1.75x)
    ttsVoiceMode: localStorage.getItem('facharzt_tts_voice_mode') || 'gemini:Charon',
    preferredVoiceName: localStorage.getItem('facharzt_preferred_voice') || '',
    speechPitch: 1.0,
    stepState: {}      // { [qId]: { step: 1..4, vitalsOpen: bool, examinerOpen: bool, revealed: bool, clozesUnmasked: bool } }
  };

  let filteredQuestions = [];

  // --- Runtime Timers & Speech State (Declared early to prevent TDZ ReferenceErrors) ---
  let examSimulationTimeLeft = 45 * 60;
  let examSimulationTimerId = null;
  let stepTimer = {
    secondsLeft: 60,
    interval: null,
    isRunning: false
  };
  let speechRecognizer = null;
  let isRecordingVoice = false;
  let finalSpokenTranscript = '';
  let speechRecognitionLang = 'de-DE';
  let micMediaStream = null;
  let micAudioContext = null;
  let micAnalyser = null;
  let micAnimFrame = null;
  let speechRestartTimer = null;

  // --- DOM Elements ---
  const elAuthModal = document.getElementById('auth-modal');
  const elAuthForm = document.getElementById('auth-form');
  const elAuthPassword = document.getElementById('auth-password');
  const elAuthError = document.getElementById('auth-error');
  const elAuthCardBox = document.getElementById('auth-card-box');
  const elLockTrigger = document.getElementById('lock-trigger');

  const elThemeToggle = document.getElementById('theme-toggle');
  const elSubToggle = document.getElementById('sub-toggle');
  const elGridTrigger = document.getElementById('grid-trigger');
  const elSettingsTrigger = document.getElementById('settings-trigger');
  const elCloudSyncStatus = document.getElementById('cloud-sync-status');
  
  const elStatTotal = document.getElementById('stat-total');
  const elStatAnswered = document.getElementById('stat-answered');
  const elStatAccuracy = document.getElementById('stat-accuracy');
  const elStatReview = document.getElementById('stat-review');
  const elProgressBar = document.getElementById('progress-bar-fill');
  
  const elTypeFilter = document.getElementById('type-filter');
  const elAmbossPillarFilter = document.getElementById('amboss-pillar-filter');
  const elCategoryFilter = document.getElementById('category-filter');
  const elSearchInput = document.getElementById('search-input');
  const elFilterChips = document.querySelectorAll('.filter-chip');
  const elModeSelect = document.getElementById('mode-select');

  // Study Mode Switcher Tabs
  const elModeTabSim = document.getElementById('mode-tab-sim');
  const elModeTabGuide = document.getElementById('mode-tab-guide');
  const elModeTabCloze = document.getElementById('mode-tab-cloze');
  
  const elBadgeType = document.getElementById('badge-type');
  const elBadgeAmbossPillar = document.getElementById('badge-amboss-pillar');
  const elBadgeCategory = document.getElementById('badge-category');
  const elBadgeSource = document.getElementById('badge-source');
  const elBadgeReview = document.getElementById('badge-review');
  const elQuestionNumber = document.getElementById('question-number');

  // Simulation HUD & Timers
  const elExamSimulationBar = document.getElementById('exam-simulation-bar');
  const elSimCaseCounter = document.getElementById('sim-case-counter');
  const elExamTimer = document.getElementById('exam-timer');
  const elBtnSimAnswerTimer = document.getElementById('btn-sim-answer-timer');
  const elSimAnswerTimerDisplay = document.getElementById('sim-answer-timer-display');
  const elBtnStopExam = document.getElementById('btn-stop-exam');

  // Stepper & Oral Tools Elements
  const elStepperIndicatorBar = document.getElementById('stepper-indicator-bar');
  const elOralToolsBar = document.getElementById('oral-tools-bar');
  const elBtnToggleTimer = document.getElementById('btn-toggle-timer');
  const elTimerDisplayText = document.getElementById('timer-display-text');
  const elTimerMiniBar = document.getElementById('timer-progress-ring');
  const elTimerMiniFill = document.getElementById('timer-mini-fill');
  const elBtnToggleMic = document.getElementById('btn-toggle-mic');
  const elMicStatusText = document.getElementById('mic-status-text');
  const elAudioWaveVisualizer = document.getElementById('audio-wave-visualizer');
  const elSpeechTranscriptBox = document.getElementById('speech-transcript-box');
  const elSpeechTranscriptInput = document.getElementById('speech-transcript-input');
  const elSpeechTranscriptText = document.getElementById('speech-transcript-text');
  const elBtnClearTranscript = document.getElementById('btn-clear-transcript');
  const elBtnEvaluateVoice = document.getElementById('btn-evaluate-voice');
  const elBtnQuickReveal = document.getElementById('btn-quick-reveal');
  const elVoiceEvalCard = document.getElementById('voice-eval-card');
  const elEvalScoreBadge = document.getElementById('eval-score-badge');
  const elEvalStatusMsg = document.getElementById('eval-status-msg');
  const elEvalMatchedTags = document.getElementById('eval-matched-tags');
  const elEvalMissedTags = document.getElementById('eval-missed-tags');
  const elAiExaminerCommentBox = document.getElementById('ai-examiner-comment-box');
  const elAiExaminerName = document.getElementById('ai-examiner-name');
  const elAiExaminerFeedbackDE = document.getElementById('ai-examiner-feedback-de');
  const elAiExaminerFeedbackTR = document.getElementById('ai-examiner-feedback-tr');
  const elGeminiApiKeyInput = document.getElementById('gemini-api-key-input');
  const elBtnSaveGeminiKey = document.getElementById('btn-save-gemini-key');
  const elBtnTestGeminiKey = document.getElementById('btn-test-gemini-key');
  const elGeminiKeyMsg = document.getElementById('gemini-key-msg');
  const geminiEvaluator = (typeof GeminiAIEvaluator !== 'undefined') ? new GeminiAIEvaluator() : null;
  const elBtnVoiceLangDe = document.getElementById('btn-voice-lang-de');
  const elBtnVoiceLangTr = document.getElementById('btn-voice-lang-tr');
  const elBtnSampleVoice = document.getElementById('btn-sample-voice');
  const elVoiceMicIndicator = document.getElementById('voice-mic-indicator');
  const elVoiceMicHint = document.getElementById('voice-mic-hint');
  const elBtnMicDiagnosis = document.getElementById('btn-mic-diagnosis');
  const elMicMetaRow = document.getElementById('mic-meta-row');
  const elMicDeviceWrapper = document.getElementById('mic-device-wrapper');
  const elMicDeviceSelect = document.getElementById('mic-device-select');
  const elMicWarningBanner = document.getElementById('mic-warning-banner');
  const elMicWarningTitle = document.getElementById('mic-warning-title');
  const elMicWarningDesc = document.getElementById('mic-warning-desc');
  const elBtnCloseMicWarning = document.getElementById('btn-close-mic-warning');
  const elVoicePlaybackBox = document.getElementById('voice-playback-box');
  const elVoiceRecordedAudio = document.getElementById('voice-recorded-audio');
  const elVoiceRecordingDuration = document.getElementById('voice-recording-duration');
  const elBtnReRecordVoice = document.getElementById('btn-re-record-voice');
  const elMicDiagPanel = document.getElementById('mic-diag-panel');
  const elBtnCloseMicDiag = document.getElementById('btn-close-mic-diag');
  const elDiagSpeechStatus = document.getElementById('diag-speech-status');
  const elDiagPermStatus = document.getElementById('diag-perm-status');
  const elDiagDeviceName = document.getElementById('diag-device-name');
  const elDiagVuFill = document.getElementById('diag-vu-fill');
  const elDiagVuLabel = document.getElementById('diag-vu-label');
  
  // ÄKNO Live Simulation Cockpit Elements
  const elSimLiveCockpit = document.getElementById('sim-live-cockpit');
  const elSimExaminerAvatar = document.getElementById('sim-examiner-avatar');
  const elSimExaminerAvatarBox = document.getElementById('sim-examiner-avatar-box');
  const elSimExaminerName = document.getElementById('sim-examiner-name');
  const elSimExaminerClinic = document.getElementById('sim-examiner-clinic');
  const elBtnSimSpeakStem = document.getElementById('btn-sim-speak-stem');
  const elBtnSimPeekStem = document.getElementById('btn-sim-peek-stem');
  const elSimPeekLabel = document.getElementById('sim-peek-label');
  const elBtnSimTriggerCrisis = document.getElementById('btn-sim-trigger-crisis');
  const elBtnSimToggleExaminerProfile = document.getElementById('btn-sim-toggle-examiner-profile');
  const elSimProfileBtnLabel = document.getElementById('sim-profile-btn-label');
  const elSimExaminerDrawer = document.getElementById('sim-examiner-drawer');
  const elSimExaminerDrawerContent = document.getElementById('sim-examiner-drawer-content');
  const elSimRhetoricPrompter = document.getElementById('sim-rhetoric-prompter');
  const elSimCrisisBanner = document.getElementById('sim-crisis-banner');
  const elSimCrisisTitle = document.getElementById('sim-crisis-title');
  const elSimCrisisPrompt = document.getElementById('sim-crisis-prompt');
  const elBtnSimSpeakCrisis = document.getElementById('btn-sim-speak-crisis');
  const elBtnSimToggleCrisisSolution = document.getElementById('btn-sim-toggle-crisis-solution');
  const elSimCrisisSolutionCard = document.getElementById('sim-crisis-solution-card');
  const elSimCrisisSolutionText = document.getElementById('sim-crisis-solution-text');
  const elSimCrisisKoText = document.getElementById('sim-crisis-ko-text');
  const elBtnAudioSpeakCrisisSolution = document.getElementById('btn-audio-speak-crisis-solution');
  const elSimKoRadarDisplay = document.getElementById('sim-ko-radar-display');
  const elSimEvalGradeBadge = document.getElementById('sim-eval-grade-badge');
  const elSimKoAlertBox = document.getElementById('sim-ko-alert-box');
  const elSimKoAlertBody = document.getElementById('sim-ko-alert-body');
  const elSimSafeBadge = document.getElementById('sim-safe-badge');
  const elSimStatementText = document.getElementById('sim-statement-text');
  
  // Step Containers & Accordions
  const elStep1Container = document.getElementById('step1-container');
  const elBtnToggleStep1Answer = document.getElementById('btn-toggle-step1-answer');
  const elStep1InlineAnswerBox = document.getElementById('step1-inline-answer-box');
  const elStep1InlineAnswerText = document.getElementById('step1-inline-answer-text');
  const elBtnAudioSpeakStep1Ans = document.getElementById('btn-audio-speak-step1-ans');
  const elBtnAudioSpeakStep1Box = document.getElementById('btn-audio-speak-step1-box');
  const elBtnSpeakRedef1 = document.getElementById('btn-speak-redef-1');
  const elBtnSpeakRedef2 = document.getElementById('btn-speak-redef-2');
  const elBtnSpeakRedef3 = document.getElementById('btn-speak-redef-3');

  const elStep2Container = document.getElementById('step2-container');
  const elBtnStep2Toggle = document.getElementById('btn-step2-toggle');
  const elPanelVitals = document.getElementById('panel-vitals');
  const elBtnToggleStep2Answer = document.getElementById('btn-toggle-step2-answer');
  const elStep2InlineAnswerBox = document.getElementById('step2-inline-answer-box');
  const elStep2InlineAnswerText = document.getElementById('step2-inline-answer-text');
  const elBtnAudioSpeakStep2Ans = document.getElementById('btn-audio-speak-step2-ans');
  const elBtnAudioSpeakStep2Box = document.getElementById('btn-audio-speak-step2-box');

  const elStep3Container = document.getElementById('step3-container');
  const elBtnStep3Toggle = document.getElementById('btn-step3-toggle');
  const elPanelExaminer = document.getElementById('panel-examiner');
  const elExaminerQuoteText = document.getElementById('examiner-quote-text');
  const elExaminerRevealBox = document.getElementById('examiner-reveal-box');
  const elBadgeExaminerToggle = document.getElementById('badge-examiner-toggle');
  const elExaminerBadgeTitle = document.getElementById('examiner-badge-title');
  const elExaminerRevealCard = document.getElementById('examiner-reveal-card');
  const elBtnToggleExaminerAnswer = document.getElementById('btn-toggle-examiner-answer');
  const elExaminerInlineAnswerBox = document.getElementById('examiner-inline-answer-box');
  const elExaminerInlineAnswerText = document.getElementById('examiner-inline-answer-text');
  const elBtnAudioSpeakExaminerAns = document.getElementById('btn-audio-speak-examiner-ans');
  const elRubricBlockExaminerSolution = document.getElementById('rubric-block-examiner-solution');
  const elRubricExaminerPromptText = document.getElementById('rubric-examiner-prompt-text');
  const elRubricExaminerSolutionText = document.getElementById('rubric-examiner-solution-text');
  const elBtnAudioSpeakSolution = document.getElementById('btn-audio-speak-solution');

  const elStep4Container = document.getElementById('step4-container');
  const elRevealContainer = document.getElementById('reveal-container');
  const elBtnReveal = document.getElementById('btn-reveal');
  const elClozeControlsBar = document.getElementById('cloze-controls-bar');
  const elBtnRevealAllCloze = document.getElementById('btn-reveal-all-cloze');

  // 3 High-Impact Model Answer Micro-Cards
  const elHighImpactRubric = document.getElementById('high-impact-rubric');
  const elRubricVerbalText = document.getElementById('rubric-verbal-text');
  const elRubricChecklistItems = document.getElementById('rubric-checklist-items');
  const elRubricPitfallText = document.getElementById('rubric-pitfall-text');
  const elFullReferenceDetails = document.getElementById('full-reference-details');
  const elFullReferenceBody = document.getElementById('full-reference-body');

  const elQuestionText = document.getElementById('question-text');
  const elOptionsContainer = document.getElementById('options-container');
  const elExplanationCard = document.getElementById('explanation-card');
  const elExplanationText = document.getElementById('explanation-text');
  const elAnswerCard = document.getElementById('answer-card');
  const elAnswerText = document.getElementById('answer-text');

  // Flashcard & Assessment elements
  const elQuestionImageContainer = document.getElementById('question-image-container');
  const elQuestionImage = document.getElementById('question-image');
  const elSelfAssessContainer = document.getElementById('self-assess-container');
  const elBtnKnewIt = document.getElementById('btn-knew-it');
  const elBtnDidntKnow = document.getElementById('btn-didnt-know');
  
  const elBtnPrev = document.getElementById('btn-prev');
  const elBtnNext = document.getElementById('btn-next');
  const elBtnCheck = document.getElementById('btn-check');
  const elBtnReview = document.getElementById('btn-review');
  
  const elJumpModal = document.getElementById('jump-modal');
  const elJumpModalClose = document.getElementById('modal-close');
  const elQuestionGrid = document.getElementById('question-grid');

  const elSettingsModal = document.getElementById('settings-modal');
  const elSettingsModalClose = document.getElementById('settings-modal-close');
  const elBtnExportProgress = document.getElementById('btn-export-progress');
  const elBtnImportTrigger = document.getElementById('btn-import-trigger');
  const elImportFileInput = document.getElementById('import-file-input');
  const elBtnResetProgress = document.getElementById('btn-reset-progress');
  const elToastContainer = document.getElementById('app-toast-container');

  // --- Modern Non-Blocking Clinical Toast Notification Engine ---
  function showToast(message, type = 'info', duration = 3500) {
    if (!elToastContainer) {
      console.log(`[Toast ${type}]:`, message);
      return;
    }

    const toast = document.createElement('div');
    toast.className = `app-toast toast-${type}`;
    
    let icon = 'ℹ️';
    if (type === 'success') icon = '✅';
    else if (type === 'warning') icon = '⚠️';
    else if (type === 'error' || type === 'danger') icon = '🚨';

    const iconSpan = document.createElement('span');
    iconSpan.className = 'app-toast-icon';
    iconSpan.textContent = icon;
    const contentDiv = document.createElement('div');
    contentDiv.className = 'app-toast-content';
    contentDiv.textContent = String(message ?? '');
    toast.appendChild(iconSpan);
    toast.appendChild(contentDiv);

    elToastContainer.appendChild(toast);

    requestAnimationFrame(() => {
      toast.classList.add('toast-visible');
    });

    let dismissTimer = setTimeout(() => {
      dismiss();
    }, duration);

    function dismiss() {
      clearTimeout(dismissTimer);
      toast.classList.remove('toast-visible');
      toast.classList.add('toast-hiding');
      setTimeout(() => {
        if (toast.parentNode) {
          toast.parentNode.removeChild(toast);
        }
      }, 350);
    }

    toast.addEventListener('click', dismiss);
  }

  // Sync subtitle toggle button state
  if (elSubToggle) {
    if (state.subtitleMode) {
      elSubToggle.classList.add('active');
    } else {
      elSubToggle.classList.remove('active');
    }
  }

  // --- Password Authentication Gate ---
  function isUserAuthenticated() {
    const host = window.location.hostname;
    const isLocalhost = host === 'localhost' || host === '127.0.0.1' || host === '0.0.0.0' || host.startsWith('192.168.') || host.startsWith('10.') || window.location.protocol === 'file:';
    try {
      return isLocalhost || localStorage.getItem(AUTH_KEY) === 'true' || localStorage.getItem('facharzt_auth_logged_in') === 'true';
    } catch (e) {
      return isLocalhost;
    }
  }

  function checkAuthentication() {
    const isAuthed = isUserAuthenticated();
    if (isAuthed) {
      if (elAuthModal) elAuthModal.style.display = 'none';
    } else {
      if (elAuthModal) elAuthModal.style.display = 'flex';
      if (elAuthPassword) elAuthPassword.focus();
    }
    return isAuthed;
  }

  // --- Security Access Logger (Local-only; no external IP or plaintext password transmission) ---
  async function logSecurityAccess(_statusStr) {
    // Intentionally a no-op to protect user IP/location and prevent password leakage to public endpoints.
  }

  function handleAuthSubmit() {
    if (!elAuthPassword) return;
    const enteredPass = elAuthPassword.value.trim();
    if (!enteredPass) return;
    if (enteredPass.toLowerCase() === 'egemelis' || enteredPass === CORRECT_PASS) {
      try {
        localStorage.setItem(AUTH_KEY, 'true');
        localStorage.setItem('facharzt_auth_logged_in', 'true');
      } catch (e) {}
      if (elAuthError) elAuthError.style.display = 'none';
      if (elAuthModal) elAuthModal.style.display = 'none';
      logSecurityAccess('SUCCESS');
      syncFromCloud();
    } else {
      if (elAuthError) elAuthError.style.display = 'block';
      if (elAuthCardBox) {
        elAuthCardBox.classList.add('shake');
        setTimeout(() => elAuthCardBox.classList.remove('shake'), 450);
      }
      logSecurityAccess('FAILED_ATTEMPT');
    }
  }

  if (elAuthForm) {
    elAuthForm.addEventListener('submit', (e) => {
      e.preventDefault();
      handleAuthSubmit();
    });
  }

  const elAuthSubmitBtn = document.getElementById('auth-submit');
  if (elAuthSubmitBtn) {
    elAuthSubmitBtn.addEventListener('click', (e) => {
      e.preventDefault();
      handleAuthSubmit();
    });
  }

  if (elLockTrigger) {
    elLockTrigger.addEventListener('click', () => {
      localStorage.removeItem(AUTH_KEY);
      if (elAuthPassword) elAuthPassword.value = '';
      if (elAuthError) elAuthError.style.display = 'none';
      if (elAuthModal) elAuthModal.style.display = 'flex';
      if (elAuthPassword) elAuthPassword.focus();
    });
  }

  // --- Determine Question Type ---
  function isOpenQuestion(q) {
    return q.question_type === 'open' || !q.options || q.options.length === 0;
  }

  // --- DGAI & BDA / AMBOSS 5 Hauptsäulen Curriculum Mapping ---
  const AMBOSS_PILLARS = {
    anaesthesie: {
      id: 'anaesthesie',
      label_de: '1️⃣ Säule 1: Anästhesie & Spezielle Verfahren',
      label_tr: '1️⃣ Sütun 1: Anestezi ve Özel Yöntemler',
      short_de: '1. Anästhesie & OP',
      short_tr: '1. Anestezi & Cerrahi',
      icon: '💉',
      color: '#3b82f6'
    },
    intensiv: {
      id: 'intensiv',
      label_de: '2️⃣ Säule 2: Intensivmedizin & Sepsis',
      label_tr: '2️⃣ Sütun 2: Yoğun Bakım ve Sepsis',
      short_de: '2. Intensiv & Sepsis',
      short_tr: '2. Yoğun Bakım',
      icon: '🫁',
      color: '#10b981'
    },
    notfall: {
      id: 'notfall',
      label_de: '3️⃣ Säule 3: Notfallmedizin & Reanimation',
      label_tr: '3️⃣ Sütun 3: Acil Tıp ve Resüsitasyon',
      short_de: '3. Notfall & Reanimation',
      short_tr: '3. Acil & CPR',
      icon: '🚨',
      color: '#ef4444'
    },
    schmerz: {
      id: 'schmerz',
      label_de: '4️⃣ Säule 4: Schmerztherapie & Palliativmedizin',
      label_tr: '4️⃣ Sütun 4: Ağrı Tedavisi ve Palyatif Tıp',
      short_de: '4. Schmerz & Palliativ',
      short_tr: '4. Ağrı & Palyatif',
      icon: '🕊️',
      color: '#8b5cf6'
    },
    pharmakologie: {
      id: 'pharmakologie',
      label_de: '5️⃣ Säule 5: Pharmakologie & Grundlagen',
      label_tr: '5️⃣ Sütun 5: Farmakoloji ve Temel Bilgiler',
      short_de: '5. Pharmakologie',
      short_tr: '5. Farmakoloji',
      icon: '💊',
      color: '#f59e0b'
    }
  };

  function getAmbossPillar(q) {
    if (!q) return AMBOSS_PILLARS.anaesthesie;
    if (q.amboss_pillar && AMBOSS_PILLARS[q.amboss_pillar]) {
      return AMBOSS_PILLARS[q.amboss_pillar];
    }
    const cat = (q.category || '').toLowerCase();
    const text = ((q.stem_de || '') + ' ' + (q.question_de || '') + ' ' + (q.answer_de || '')).toLowerCase();

    if (cat.includes('schmerz') || cat.includes('palliativ') || cat.includes('crps') || 
        text.includes('palliativ') || text.includes('who-stufenschema') || text.includes('neuropathisch') ||
        text.includes('tumorschmerz') || text.includes('patientenverfügung') || text.includes('therapieziel')) {
      return AMBOSS_PILLARS.schmerz;
    }

    if (cat.includes('notfall') || cat.includes('reanimation') || cat.includes('schockraum') || 
        cat.includes('verbrennung') || cat.includes('anaphylaxie') || text.includes('reanimation') || 
        text.includes('koniotomie') || text.includes('als-algorithmus')) {
      return AMBOSS_PILLARS.notfall;
    }

    if (cat.includes('intensiv') || cat.includes('sepsis') || cat.includes('blutgase') || 
        cat.includes('elektrolyt') || cat.includes('weaning') || cat.includes('chemie') || 
        cat.includes('delir') || cat.includes('hirntod') || text.includes('bga') || 
        text.includes('sepsis-3') || text.includes('ards') || text.includes('cam-icu')) {
      return AMBOSS_PILLARS.intensiv;
    }

    if (cat.includes('pharmakol') || cat.includes('toxikol') || cat.includes('transfusion') || 
        cat.includes('hämostase') || cat.includes('monitoring') || cat.includes('blut') || 
        text.includes('muskelrelaxanz') || text.includes('lokalanästhetik') || text.includes('sugammadex')) {
      return AMBOSS_PILLARS.pharmakologie;
    }

    return AMBOSS_PILLARS.anaesthesie;
  }

  // --- Filtering Question Bank ---
  function getFilteredQuestions() {
    let list = EXAM_QUESTIONS.filter(q => {
      // In Oral Simulation Mode (Mode A), only restrict to authentic ÄKNO protocols when specifically requested (e.g. dus_examiners)
      if (state.filterMode === 'dus_examiners') {
        const isDus = !!q.is_dus_protocol || (q.source_book && (q.source_book.includes('Düsseldorf') || q.source_book.includes('D\u00fcsseldorf')));
        if (!isDus) return false;
      }

      // Live Global Medical Search Filter
      if (state.searchQuery && state.searchQuery.trim()) {
        const query = state.searchQuery.trim().toLowerCase();
        let fullText = (q.stem_de || '') + ' ' + (q.stem_tr || '') + ' ' + (q.question_de || '') + ' ' + (q.question_tr || '') + ' ' + (q.answer_de || '') + ' ' + (q.answer_tr || '');
        if (q.options) {
          q.options.forEach(opt => {
            fullText += ' ' + (opt.text_de || '') + ' ' + (opt.text_tr || '') + ' ' + (opt.explanation_de || '') + ' ' + (opt.explanation_tr || '');
          });
        }
        if (state.userNotes && state.userNotes[q.id]) {
          fullText += ' ' + state.userNotes[q.id];
        }
        if (!fullText.toLowerCase().includes(query)) {
          return false;
        }
      }

      if (state.typeFilter !== 'all') {
        if (state.typeFilter === 'image') {
          if (!q.image) return false;
        } else if (state.typeFilter === 'options') {
          if (q.question_type !== 'options') return false;
        } else if (state.typeFilter === 'open') {
          if (q.question_type !== 'open') return false;
        }
      }

      if (state.ambossPillarFilter && state.ambossPillarFilter !== 'all') {
        const p = getAmbossPillar(q);
        if (p.id !== state.ambossPillarFilter) return false;
      }

      if (state.categoryFilter !== 'all' && q.category !== state.categoryFilter) {
        return false;
      }

      const qAns = state.answers[q.id];
      const isFlagged = !!state.flagged[q.id];

      if (state.filterMode === 'stage_1') {
        return !!q.is_high_yield || q.stage === 1;
      }
      if (state.filterMode === 'stage_2') {
        return q.stage === 2 || (!q.is_high_yield && q.stage !== 1);
      }
      if (state.filterMode === 'smart_session') {
        const sm2Item = state.sm2Data ? state.sm2Data[q.id] : null;
        const isWeakOrDue = !qAns || !qAns.submitted || !qAns.isCorrect ||
          (sm2Item && (sm2Item.easeFactor < 2.5 || Date.now() >= (sm2Item.dueDate || 0)));
        return (!!q.is_high_yield || q.stage === 1) && isWeakOrDue;
      }
      if (state.filterMode === 'sm2_due') {
        const sm2Item = state.sm2Data ? state.sm2Data[q.id] : null;
        if (!sm2Item) return false;
        return Date.now() >= (sm2Item.dueDate || 0);
      }
      if (state.filterMode === 'amboss_plan') {
        return !!q.is_amboss_curriculum || (q.source_book && q.source_book.includes('AMBOSS')) || (q.amboss_pillar !== undefined);
      }
      if (state.filterMode === 'high_yield') {
        return !!q.is_high_yield;
      }
      if (state.filterMode === 'dus_examiners') {
        return !!q.is_dus_protocol || (q.source_book && (q.source_book.includes('Düsseldorf') || q.source_book.includes('D\u00fcsseldorf')));
      }
      if (state.filterMode === 'weakness') {
        return !qAns || !qAns.submitted || !qAns.isCorrect;
      }
      if (state.filterMode === 'unanswered') {
        return !qAns || !qAns.submitted;
      }
      if (state.filterMode === 'incorrect') {
        return qAns && qAns.submitted && !qAns.isCorrect;
      }
      if (state.filterMode === 'review') {
        return isFlagged;
      }
      
      return true;
    });

    // In Simulation mode, prioritize authentic Düsseldorf ÄKNO protocol questions first!
    if (state.studyMode === 'simulation' && !state.randomOrder) {
      list.sort((a, b) => {
        const aDus = !!a.is_dus_protocol || (a.source_book && (a.source_book.includes('Düsseldorf') || a.source_book.includes('D\u00fcsseldorf')));
        const bDus = !!b.is_dus_protocol || (b.source_book && (b.source_book.includes('Düsseldorf') || b.source_book.includes('D\u00fcsseldorf')));
        if (aDus && !bDus) return -1;
        if (!aDus && bDus) return 1;
        return 0;
      });
    }

    return list;
  }

  function initCategoryDropdown() {
    if (!elCategoryFilter) return;
    const categories = Array.from(new Set(EXAM_QUESTIONS.map(q => q.category)));
    elCategoryFilter.innerHTML = `<option value="all">Alle Kategorien (${EXAM_QUESTIONS.length})</option>`;
    categories.forEach(cat => {
      const count = EXAM_QUESTIONS.filter(q => q.category === cat).length;
      const opt = document.createElement('option');
      opt.value = cat;
      opt.textContent = `${cat} (${count})`;
      elCategoryFilter.appendChild(opt);
    });
    elCategoryFilter.value = state.categoryFilter || 'all';
  }

  // Check authentication and load state from LocalStorage
  checkAuthentication();
  loadState();

  // Active question pool based on filters
  filteredQuestions = getFilteredQuestions();

  if (state.currentIndex >= filteredQuestions.length) {
    state.currentIndex = 0;
  }

  // --- Dual-Language Hover Translation Helper ---
  function renderDualLanguageText(textDE, textTR) {
    if (!textDE) return '';
    const formattedDE = formatAnswerText(textDE);
    if (!textTR || textTR.trim() === textDE.trim()) {
      return `<div class="de-text-block">${formattedDE}</div>`;
    }
    
    const cleanTR = textTR.trim();

    return `<div class="translatable-box" data-tr="${escapeHtml(cleanTR)}" tabindex="0"><div class="de-text-block">${formattedDE}</div><div class="hover-tr-preview" aria-hidden="true"><span class="hover-tr-badge">🇹🇷</span><span class="hover-tr-content">${formatAnswerText(cleanTR)}</span></div></div>`;
  }

  function formatAnswerText(text) {
    if (!text) return '';
    return text
      .trim()
      .replace(/\r\n/g, '\n')
      .replace(/\r/g, '\n')
      .replace(/(?:\n|^)\s*•\s*/g, '\n• ')
      .replace(/\n{3,}/g, '\n\n')
      .replace(/\n\n/g, '<br><br>')
      .replace(/\n/g, '<br>')
      .replace(/(?:<br>\s*){3,}/g, '<br><br>')
      .replace(/([✅❌])/g, '<strong>$1</strong>');
  }

  function escapeHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  // --- 45-Minute Total Exam Simulation Timer ---
  function startExamSimulationTimer() {
    stopExamSimulationTimer();
    updateExamSimulationTimerUI();
    examSimulationTimerId = setInterval(() => {
      if (examSimulationTimeLeft > 0) {
        examSimulationTimeLeft--;
        updateExamSimulationTimerUI();
        if (examSimulationTimeLeft === 5 * 60) {
          playAudioTone(580, 'sine', 0.4); // 5-minute warning
        }
      } else {
        stopExamSimulationTimer();
        playAudioTone(440, 'triangle', 0.8);
        showToast('⏱️ Die 45-minütige mündliche Prüfungszeit ist abgelaufen!', 'warning', 6000);
      }
    }, 1000);
  }

  function stopExamSimulationTimer() {
    if (examSimulationTimerId) {
      clearInterval(examSimulationTimerId);
      examSimulationTimerId = null;
    }
  }

  function resetExamSimulationTimer() {
    examSimulationTimeLeft = 45 * 60;
    updateExamSimulationTimerUI();
  }

  function updateExamSimulationTimerUI() {
    if (!elExamTimer) return;
    const mins = Math.floor(examSimulationTimeLeft / 60);
    const secs = examSimulationTimeLeft % 60;
    elExamTimer.textContent = `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }

  // --- 60-Second Exam Step Timer Engine ---
  let sharedToneAudioCtx = null;
  function playAudioTone(frequency = 780, type = 'sine', duration = 0.22) {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      if (!sharedToneAudioCtx || sharedToneAudioCtx.state === 'closed') {
        sharedToneAudioCtx = new AudioCtx();
      }
      if (sharedToneAudioCtx.state === 'suspended') {
        sharedToneAudioCtx.resume().catch(() => {});
      }
      const ctx = sharedToneAudioCtx;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(frequency, ctx.currentTime);
      gain.gain.setValueAtTime(0.12, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + duration);
    } catch (err) {
      // Audio context error or blocked by autoplay; fail silently
    }
  }

  // --- Hoisted Speech Handler (Eliminates TDZ / ReferenceErrors everywhere in app.js) ---
  function speakText(textOrElement, triggerBtn = null, onEnd = null) {
    if (typeof speakMedicalText === 'function') {
      return speakMedicalText(textOrElement, triggerBtn, onEnd);
    }
  }

  function startStepTimer() {
    stopStepTimer();
    stepTimer.secondsLeft = 60;
    stepTimer.isRunning = true;
    updateStepTimerUI();

    if (elTimerMiniBar) elTimerMiniBar.style.display = 'block';

    stepTimer.interval = setInterval(() => {
      stepTimer.secondsLeft--;
      updateStepTimerUI();

      if (stepTimer.secondsLeft === 10) {
        playAudioTone(660, 'sine', 0.25); // 10-second warning alert
      }
      if (stepTimer.secondsLeft <= 0) {
        stopStepTimer();
        playAudioTone(440, 'triangle', 0.5); // Time up alert
      }
    }, 1000);
  }

  function stopStepTimer() {
    stepTimer.isRunning = false;
    if (stepTimer.interval) {
      clearInterval(stepTimer.interval);
      stepTimer.interval = null;
    }
    updateStepTimerUI();
  }

  function toggleStepTimer() {
    if (stepTimer.isRunning) {
      stopStepTimer();
    } else {
      startStepTimer();
    }
  }

  function updateStepTimerUI() {
    if (elTimerDisplayText) {
      if (stepTimer.isRunning) {
        elTimerDisplayText.textContent = `${stepTimer.secondsLeft}s`;
        if (elBtnToggleTimer) elBtnToggleTimer.classList.add('active');
        if (elTimerMiniFill) {
          const pct = Math.max(0, Math.min(100, (stepTimer.secondsLeft / 60) * 100));
          elTimerMiniFill.style.width = `${pct}%`;
          if (stepTimer.secondsLeft <= 10) {
            elTimerMiniFill.classList.add('urgent');
          } else {
            elTimerMiniFill.classList.remove('urgent');
          }
        }
      } else {
        elTimerDisplayText.textContent = '60s Stoppuhr (T)';
        if (elBtnToggleTimer) elBtnToggleTimer.classList.remove('active');
        if (elTimerMiniBar) elTimerMiniBar.style.display = 'none';
      }
    }

    if (elSimAnswerTimerDisplay) {
      if (stepTimer.isRunning) {
        elSimAnswerTimerDisplay.textContent = `${stepTimer.secondsLeft}s Antwortzeit`;
      } else {
        elSimAnswerTimerDisplay.textContent = '60s Antwortzeit';
      }
    }
  }

  if (elBtnToggleTimer) {
    elBtnToggleTimer.addEventListener('click', toggleStepTimer);
  }
  if (elBtnSimAnswerTimer) {
    elBtnSimAnswerTimer.addEventListener('click', toggleStepTimer);
  }

  // --- Voice Dictation, Speech Recognition & Clinical Evaluation Engine ---

  let baseRecordedText = '';
  let audioStream = null;
  let audioContext = null;
  let audioAnalyser = null;
  let audioSource = null;
  let audioAnimFrame = null;
  let mediaRecorder = null;
  let recordedAudioChunks = [];
  let recordedAudioBlob = null;
  let recordedAudioUrl = null;
  let recordingStartTime = 0;
  let recordingDurationInterval = null;
  let hasDetectedSoundInSession = false;
  let silenceFrameCounter = 0;
  let selectedAudioDeviceId = null;
  let currentMicDeviceName = 'Standard-Mikrofon';

  // --- Cloud STT fallback (Gemini) ---
  // Web Speech API is the primary real-time STT engine (modelled after DeutschLernen).
  // Gemini STT acts as cloud fallback only if Web Speech is missing or explicitly selected.
  const STT_ENGINE_KEY = 'facharzt_stt_engine'; // 'webspeech' | 'gemini' (persisted per browser)
  try {
    if (localStorage.getItem(STT_ENGINE_KEY) === 'gemini' && (window.SpeechRecognition || window.webkitSpeechRecognition)) {
      localStorage.removeItem(STT_ENGINE_KEY);
    }
  } catch (e) {}
  let webSpeechGotResult = false;
  let loudAudioFrames = 0;
  let isTranscribingWithGemini = false;
  let mediaRecorderStopResolver = null;

  function canUseGeminiStt() {
    return Boolean(geminiEvaluator && geminiEvaluator.hasApiKey() && typeof MediaRecorder !== 'undefined');
  }

  function getSttEngine() {
    try { return localStorage.getItem(STT_ENGINE_KEY) || 'webspeech'; } catch (e) { return 'webspeech'; }
  }

  function setSttEngine(engine) {
    try { localStorage.setItem(STT_ENGINE_KEY, engine); } catch (e) {}
  }

  function isGeminiSttMode() {
    if (!canUseGeminiStt()) return false;
    const hasWebSpeech = Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);
    return !hasWebSpeech || getSttEngine() === 'gemini';
  }

  function isTrSpeechUi() {
    return Boolean(speechRecognitionLang && speechRecognitionLang.startsWith('tr'));
  }

  function geminiRecordingHint() {
    return isTrSpeechUi()
      ? '🎙️ Kayıt alınıyor – durdurduğunuzda Gemini yazıya dökecek'
      : '🎙️ Aufnahme läuft – Gemini transkribiert nach dem Stoppen';
  }

  async function transcribeRecordingWithGemini(questionIdAtStop) {
    const blob = recordedAudioBlob;
    if (!blob || blob.size < 300) return;
    const isTr = isTrSpeechUi();
    isTranscribingWithGemini = true;
    if (elVoiceMicIndicator) elVoiceMicIndicator.style.display = 'flex';
    if (elVoiceMicHint) {
      elVoiceMicHint.textContent = isTr ? '⏳ Gemini kaydınızı yazıya döküyor...' : '⏳ Gemini transkribiert Ihre Aufnahme...';
    }
    if (elSpeechTranscriptInput) elSpeechTranscriptInput.classList.add('is-transcribing');

    try {
      const text = await geminiEvaluator.transcribeAudio(blob, speechRecognitionLang);
      const currentQ = filteredQuestions && filteredQuestions[state.currentIndex];
      if (questionIdAtStop && currentQ && currentQ.id !== questionIdAtStop) {
        return; // user already moved to another question – never paste the old answer there
      }
      if (text) {
        if (elSpeechTranscriptInput) {
          const existing = elSpeechTranscriptInput.value.trim();
          elSpeechTranscriptInput.value = existing ? `${existing} ${text}` : text;
          elSpeechTranscriptInput.scrollTop = elSpeechTranscriptInput.scrollHeight;
        }
        if (elSpeechTranscriptText) {
          elSpeechTranscriptText.textContent = elSpeechTranscriptInput ? elSpeechTranscriptInput.value : text;
        }
        showToast(isTr ? '✅ Gemini transkripti eklendi' : '✅ Gemini-Transkript eingefügt', 'success', 2500);
      } else {
        showToast(isTr ? 'Kayıtta konuşma algılanmadı.' : 'In der Aufnahme wurde keine Sprache erkannt.', 'warning', 3500);
      }
    } catch (err) {
      console.warn('[GeminiSTT] Transcription failed:', err);
      showToast(
        isTr
          ? '⚠️ Gemini transkripsiyonu başarısız. Alternatif: metin kutusunda 2× Fn (macOS dikte).'
          : '⚠️ Gemini-Transkription fehlgeschlagen. Alternativ: im Textfeld 2× Fn (macOS-Diktat).',
        'warning',
        5000
      );
    } finally {
      isTranscribingWithGemini = false;
      if (elSpeechTranscriptInput) elSpeechTranscriptInput.classList.remove('is-transcribing');
      if (!isRecordingVoice && elVoiceMicIndicator) elVoiceMicIndicator.style.display = 'none';
    }
  }

  function showMicWarning(title, desc) {
    if (elMicWarningBanner) {
      if (elMicWarningTitle) elMicWarningTitle.innerHTML = title;
      if (elMicWarningDesc) elMicWarningDesc.innerHTML = desc;
      elMicWarningBanner.style.display = 'flex';
    }
  }

  function hideMicWarning() {
    if (elMicWarningBanner) {
      elMicWarningBanner.style.display = 'none';
    }
  }

  function isVirtualMic(label) {
    const l = (label || '').toLowerCase();
    return l.includes('teams') || l.includes('virtual') || l.includes('loopback') ||
           l.includes('blackhole') || l.includes('soundflower') || l.includes('zoom audio') ||
           l.includes('aggregate');
  }

  function isBuiltInHardwareMic(label) {
    const l = (label || '').toLowerCase();
    return l.includes('macbook') || l.includes('built-in') || l.includes('dahili') ||
           l.includes('internal') || l.includes('integriert') || l.includes('air mikrofonu') ||
           l.includes('pro mikrofonu') || l.includes('apple');
  }

  async function refreshAudioDevicesList() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.enumerateDevices || !elMicDeviceSelect) {
      return;
    }
    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      const audioInputs = devices.filter(d => d.kind === 'audioinput');
      if (audioInputs.length === 0) {
        if (elMicDeviceWrapper) elMicDeviceWrapper.style.display = 'none';
        return;
      }

      // If browser privacy hides labels before permission, immediately pre-populate MacBook Air hardware mic
      const hasLabels = audioInputs.some(d => d.label && d.label.trim().length > 0);
      if (!hasLabels) {
        const isMac = /macintosh|mac os x/i.test(navigator.userAgent || '');
        const defaultLabel = isMac ? '⭐ MacBook Air Mikrofonu (Dahili - Varsayılan)' : '⭐ Standard-Mikrofon (Dahili Donanım)';
        elMicDeviceSelect.innerHTML = `<option value="default" selected>${escapeHtml(defaultLabel)}</option>`;
        if (elMicDeviceWrapper) elMicDeviceWrapper.style.display = 'inline-flex';
        return;
      }

      // Categorize: 1. Built-in physical hardware (MacBook Air), 2. Other hardware (AirPods, USB), 3. Virtual (Teams)
      const builtInList = audioInputs.filter(d => isBuiltInHardwareMic(d.label));
      const otherList = audioInputs.filter(d => !isBuiltInHardwareMic(d.label) && !isVirtualMic(d.label));
      const virtualList = audioInputs.filter(d => isVirtualMic(d.label));

      const sortedInputs = [...builtInList, ...otherList, ...virtualList];

      // Auto-prioritize physical hardware mic: NEVER stay on virtual driver (Teams)
      const savedPref = localStorage.getItem('preferred_audio_device_id');
      const isCurrentVirtual = virtualList.some(v => v.deviceId === selectedAudioDeviceId);

      if (!selectedAudioDeviceId || isCurrentVirtual) {
        let bestMic = null;
        if (savedPref && !virtualList.some(v => v.deviceId === savedPref)) {
          bestMic = sortedInputs.find(d => d.deviceId === savedPref);
        }
        if (!bestMic) {
          bestMic = builtInList[0] || otherList[0] || audioInputs[0];
        }
        if (bestMic) {
          selectedAudioDeviceId = bestMic.deviceId;
          currentMicDeviceName = bestMic.label || 'MacBook Air Mikrofonu';
          localStorage.setItem('preferred_audio_device_id', selectedAudioDeviceId);
        }
      }

      elMicDeviceSelect.innerHTML = sortedInputs.map(dev => {
        const isBuiltIn = isBuiltInHardwareMic(dev.label);
        const isVirt = isVirtualMic(dev.label);
        let badge = '';
        if (isBuiltIn) badge = '⭐ (MacBook Dahili - Varsayılan)';
        else if (isVirt) badge = '⚠️ (Teams Sanal - Ses Almaz)';

        const rawLabel = dev.label || `Mikrofon (${dev.deviceId.slice(0, 6)}...)`;
        const displayLabel = `${rawLabel} ${badge}`.trim();
        const selected = (selectedAudioDeviceId === dev.deviceId) ? 'selected' : '';
        return `<option value="${escapeHtml(dev.deviceId)}" ${selected} ${isVirt ? 'style="color:#9ca3af;"' : ''}>${escapeHtml(displayLabel)}</option>`;
      }).join('');

      if (elMicDeviceWrapper) elMicDeviceWrapper.style.display = 'inline-flex';
    } catch (e) {
      console.warn('Device enumeration error:', e);
    }
  }

  async function initMicrophoneHardware(preferredDeviceId = null) {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      return null;
    }

    if (audioStream) {
      try {
        audioStream.getTracks().forEach((t) => t.stop());
      } catch (e) {}
      audioStream = null;
    }

    // Always prioritize the selected physical hardware mic over Teams virtual
    let targetDeviceId = preferredDeviceId || selectedAudioDeviceId;
    if (!targetDeviceId) {
      const savedPref = localStorage.getItem('preferred_audio_device_id');
      if (savedPref) targetDeviceId = savedPref;
    }

    // Modelled after DeutschLernen: channelCount 1 with standard audio DSP
    const constraints = {
      audio: {
        channelCount: 1,
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
        ...(targetDeviceId ? { deviceId: { exact: targetDeviceId } } : {})
      }
    };

    try {
      try {
        audioStream = await navigator.mediaDevices.getUserMedia(constraints);
      } catch (firstErr) {
        console.warn('Advanced audio constraints failed, retrying basic:', firstErr);
        audioStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      }

      const tracks = audioStream.getAudioTracks();
      if (tracks && tracks.length > 0) {
        const t = tracks[0];
        currentMicDeviceName = t.label || 'MacBook Air Mikrofonu';
        if (elVoiceMicHint && isRecordingVoice) {
          if (isGeminiSttMode()) {
            elVoiceMicHint.textContent = geminiRecordingHint();
          } else {
            elVoiceMicHint.textContent = speechRecognitionLang.startsWith('tr')
              ? `🎙️ ${currentMicDeviceName}: Dinleniyor...`
              : `🎙️ ${currentMicDeviceName}: Höre zu...`;
          }
        }

        t.onended = () => {
          console.warn('Microphone hardware track ended');
          if (isRecordingVoice) {
            showMicWarning(
              'Mikrofon getrennt',
              'Die Verbindung zum Mikrofon wurde unterbrochen. Bitte überprüfen Sie das Audiogerät.'
            );
          }
        };

        t.onmute = () => {
          showMicWarning(
            'Mikrofon stummgeschaltet',
            'Ihr Mikrofon ist stummgeschaltet (Hardware-Schalter oder Systemeinstellungen).'
          );
        };

        t.onunmute = () => {
          hideMicWarning();
        };
      }

      refreshAudioDevicesList();
      return audioStream;
    } catch (err) {
      console.warn('Hardware getUserMedia error:', err);
      throw err;
    }
  }

  function setupAudioVisualizer(stream) {
    if (!stream) return false;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return false;

      if (!audioContext || audioContext.state === 'closed') {
        audioContext = new AudioCtx();
      }
      if (audioContext.state === 'suspended') {
        audioContext.resume().catch(() => {});
      }

      if (audioSource) {
        try { audioSource.disconnect(); } catch (e) {}
      }

      audioSource = audioContext.createMediaStreamSource(stream);
      audioAnalyser = audioContext.createAnalyser();
      audioAnalyser.fftSize = 64;
      audioAnalyser.smoothingTimeConstant = 0.4;
      audioSource.connect(audioAnalyser);

      const bufferLength = audioAnalyser.frequencyBinCount;
      const dataArray = new Uint8Array(bufferLength);
      const waveBars = elAudioWaveVisualizer ? elAudioWaveVisualizer.querySelectorAll('.wave-bar') : [];

      function drawWave() {
        if (!isRecordingVoice && (!elMicDiagPanel || elMicDiagPanel.style.display === 'none')) {
          return;
        }
        audioAnimFrame = requestAnimationFrame(drawWave);
        audioAnalyser.getByteFrequencyData(dataArray);

        let sum = 0;
        for (let i = 0; i < bufferLength; i++) {
          sum += dataArray[i];
        }
        const avgVol = sum / bufferLength; // 0..255
        const normalizedVol = Math.min(100, Math.round((avgVol / 120) * 100));

        // Update live VU meter in diagnostic panel if active
        if (elDiagVuFill) {
          elDiagVuFill.style.width = `${normalizedVol}%`;
        }
        if (elDiagVuLabel) {
          elDiagVuLabel.textContent = `${normalizedVol}%`;
        }

        if (avgVol > 6) {
          hasDetectedSoundInSession = true;
          silenceFrameCounter = 0;
          if (isRecordingVoice && avgVol > 12) loudAudioFrames++;
          hideMicWarning();
          if (elAudioWaveVisualizer) {
            elAudioWaveVisualizer.classList.add('audio-detected');
            elAudioWaveVisualizer.classList.remove('pulsing');
          }
        } else {
          silenceFrameCounter++;
          // ~3.5 seconds of silence
          if (silenceFrameCounter > 210 && !hasDetectedSoundInSession && isRecordingVoice) {
            showMicWarning(
              'Kein Tonsignal erfasst (Eingangslautstärke 0)',
              'Das Mikrofon liefert keine Töne. Bitte prüfen Sie in den Systemeinstellungen die Mikrofon-Lautstärke oder wählen Sie oben das aktive Eingabegerät aus.'
            );
          }
        }

        if (waveBars && waveBars.length) {
          for (let i = 0; i < waveBars.length; i++) {
            const freqIdx = Math.floor((i / waveBars.length) * bufferLength);
            const val = dataArray[freqIdx] || avgVol;
            const h = Math.max(5, Math.min(26, Math.round(5 + (val / 255) * 21)));
            waveBars[i].style.height = `${h}px`;
            if (avgVol > 6) {
              waveBars[i].style.background = '#10b981';
              waveBars[i].style.boxShadow = '0 0 6px rgba(16, 185, 129, 0.7)';
            } else {
              waveBars[i].style.height = '6px';
              waveBars[i].style.background = '#ef4444';
              waveBars[i].style.boxShadow = 'none';
            }
          }
        }
      }

      drawWave();
      return true;
    } catch (err) {
      console.warn('Audio visualizer setup error:', err);
      return false;
    }
  }

  function stopMicrophoneHardware() {
    if (audioAnimFrame) {
      cancelAnimationFrame(audioAnimFrame);
      audioAnimFrame = null;
    }
    if (audioSource) {
      try { audioSource.disconnect(); } catch (e) {}
      audioSource = null;
    }
    if (audioAnalyser) {
      try { audioAnalyser.disconnect(); } catch (e) {}
      audioAnalyser = null;
    }
    if (audioContext && audioContext.state !== 'closed') {
      try { audioContext.close(); } catch (e) {}
      audioContext = null;
    }
    if (audioStream) {
      try {
        audioStream.getTracks().forEach(t => t.stop());
      } catch (e) {}
      audioStream = null;
    }
    // Prevent UI freeze: always reset VU meter bar to 0% so it never looks stuck
    if (elDiagVuFill) {
      elDiagVuFill.style.width = '0%';
    }
    if (elDiagVuLabel) {
      elDiagVuLabel.textContent = '0%';
    }
  }

  function setupMediaRecorder(stream) {
    if (typeof MediaRecorder === 'undefined' || !stream) return;
    try {
      let mimeType = '';
      const preferredMimes = [
        'audio/webm;codecs=opus',
        'audio/webm',
        'audio/mp4',
        'audio/ogg'
      ];
      for (const m of preferredMimes) {
        if (MediaRecorder.isTypeSupported(m)) {
          mimeType = m;
          break;
        }
      }

      mediaRecorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
      recordedAudioChunks = [];
      recordedAudioBlob = null;

      mediaRecorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) {
          recordedAudioChunks.push(e.data);
        }
      };

      mediaRecorder.onstop = () => {
        if (recordedAudioChunks.length > 0) {
          try {
            recordedAudioBlob = new Blob(recordedAudioChunks, { type: mediaRecorder.mimeType || 'audio/webm' });
            if (recordedAudioUrl) {
              URL.revokeObjectURL(recordedAudioUrl);
            }
            recordedAudioUrl = URL.createObjectURL(recordedAudioBlob);
            if (elVoiceRecordedAudio) {
              elVoiceRecordedAudio.src = recordedAudioUrl;
              elVoiceRecordedAudio.load();
            }
            if (elVoicePlaybackBox) {
              elVoicePlaybackBox.style.display = 'flex';
            }
          } catch (blobErr) {
            console.warn('Error creating audio blob:', blobErr);
          }
        }
        // Safely close audio stream tracks only after MediaRecorder has completely flushed data
        if (audioStream) {
          try {
            audioStream.getTracks().forEach(t => t.stop());
          } catch (e) {}
          audioStream = null;
        }
        if (mediaRecorderStopResolver) {
          const resolveStop = mediaRecorderStopResolver;
          mediaRecorderStopResolver = null;
          resolveStop();
        }
      };

      mediaRecorder.start(250);
    } catch (e) {
      console.warn('MediaRecorder setup error:', e);
    }
  }

  function createSpeechRecognizerInstance() {
    const SpeechAPI = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechAPI) return null;

    try {
      const rec = new SpeechAPI();
      rec.lang = speechRecognitionLang;
      rec.continuous = true;
      rec.interimResults = true;
      rec.maxAlternatives = 1;

      rec.onstart = () => {
        isRecordingVoice = true;
        updateRecordingUIState(true);
        if (elVoiceMicHint) {
          elVoiceMicHint.textContent = speechRecognitionLang.startsWith('tr')
            ? `🎙️ ${currentMicDeviceName}: Dinleniyor... (Lütfen konuşun veya yazın)`
            : `🎙️ ${currentMicDeviceName}: Höre zu... (Sprechen Sie frei oder tippen Sie)`;
        }
      };

      rec.onaudiostart = () => {
        if (elAudioWaveVisualizer) {
          elAudioWaveVisualizer.style.display = 'inline-flex';
        }
      };

      rec.onspeechstart = () => {
        hasDetectedSoundInSession = true;
        hideMicWarning();
        if (elAudioWaveVisualizer) {
          elAudioWaveVisualizer.classList.add('audio-detected');
        }
        if (elVoiceMicHint) {
          elVoiceMicHint.textContent = speechRecognitionLang.startsWith('tr')
            ? '🗣️ Ses algılandı – Yazıya dönüştürülüyor...'
            : '🗣️ Sprache erkannt – Transkription läuft...';
        }
      };

      rec.onspeechend = () => {
        if (elAudioWaveVisualizer) {
          elAudioWaveVisualizer.classList.remove('audio-detected');
        }
      };

      rec.onresult = (event) => {
        hasDetectedSoundInSession = true;
        webSpeechGotResult = true;
        hideMicWarning();

        let interim = '';
        let finalInSession = '';
        for (let i = 0; i < event.results.length; ++i) {
          const res = event.results[i];
          if (res && res[0]) {
            if (res.isFinal) {
              finalInSession += res[0].transcript + ' ';
            } else {
              interim += res[0].transcript;
            }
          }
        }

        const fullSpoken = (baseRecordedText + finalInSession + interim).trim();
        if (elSpeechTranscriptInput) {
          elSpeechTranscriptInput.value = fullSpoken;
          elSpeechTranscriptInput.scrollTop = elSpeechTranscriptInput.scrollHeight;
        }
        if (elSpeechTranscriptText) {
          elSpeechTranscriptText.textContent = fullSpoken || 'Sprechen Sie jetzt frei Ihre Antwort ein...';
        }
        if (elVoiceMicHint) {
          const preview = (interim || finalInSession).trim();
          if (preview) {
            elVoiceMicHint.textContent = `✍️ "${preview.length > 35 ? '...' + preview.slice(-35) : preview}"`;
          }
        }
      };

      rec.onerror = (e) => {
        console.warn('[Speech Recognition] Error:', e.error, e.message);
        if (e.error === 'aborted') {
          // Normal during stop/restart or instance switch - do not show error banner
          return;
        }
        if (e.error === 'not-allowed' || e.error === 'service-not-allowed') {
          showToast('🎙️ Mikrofonzugriff verweigert. Bitte in den Browsereinstellungen (Schloss-Symbol) freigeben.', 'warning', 6000);
          if (elVoiceMicHint) elVoiceMicHint.textContent = '❌ Mikrofonzugriff verweigert (Schloss-Symbol in Adressleiste prüfen)';
          showMicWarning(
            'Mikrofonzugriff verweigert',
            'Der Browser hat den Zugriff auf das Mikrofon verweigert. Bitte Schloss-Symbol in der Adressleiste anklicken und freigeben.'
          );
          stopVoiceRecording();
        } else if (e.error === 'network') {
          showMicWarning(
            'Google-Sprachdienst nicht erreichbar (VPN / AdBlocker / Brave)',
            'Der Cloud-Sprachdienst antwortet nicht. Ihre lokale Audioaufnahme läuft weiter! Sie können Stichpunkte auch direkt tippen.'
          );
        } else if (e.error === 'audio-capture') {
          showToast('🎙️ Kein Audiosignal erfasst. Bitte Systemeinstellungen / Standardmikrofon prüfen.', 'warning', 6000);
          if (elVoiceMicHint) elVoiceMicHint.textContent = '❌ Kein Audiosignal (Mikrofon prüfen)';
          showMicWarning(
            'Kein Audiosignal erfasst',
            'Es konnte kein Audiosignal empfangen werden. Bitte prüfen Sie Ihr Standardmikrofon in den Systemeinstellungen.'
          );
          stopVoiceRecording();
        } else if (e.error === 'no-speech') {
          if (elVoiceMicHint && !hasDetectedSoundInSession) {
            const isTr = isTrSpeechUi();
            elVoiceMicHint.textContent = isTr
              ? '⏳ Ses bekleniyor... (Lütfen konuşun veya yazın)'
              : '⏳ Höre zu... (Sprechen Sie frei oder tippen Sie)';
          }
        }
      };

      rec.onend = () => {
        speechRecognizer = null;
        if (isRecordingVoice && isGeminiSttMode()) {
          // Recording continues via MediaRecorder; Gemini transcribes on stop.
          return;
        }
        if (isRecordingVoice) {
          // Commit current text in input so recognizer restart does not lose or duplicate words
          if (elSpeechTranscriptInput) {
            const currentVal = elSpeechTranscriptInput.value.trim();
            baseRecordedText = currentVal ? currentVal + ' ' : '';
          }
          if (speechRestartTimer) clearTimeout(speechRestartTimer);
          speechRestartTimer = setTimeout(() => {
            if (isRecordingVoice) {
              startSpeechRecognizerLoop();
            }
          }, 250);
        } else {
          updateRecordingUIState(false);
        }
      };

      return rec;
    } catch (e) {
      console.warn('Speech API creation error:', e);
      return null;
    }
  }

  function startSpeechRecognizerLoop() {
    if (!isRecordingVoice) return;
    if (speechRecognizer) {
      try {
        speechRecognizer.onend = null;
        speechRecognizer.stop();
      } catch (e) {}
      speechRecognizer = null;
    }

    speechRecognizer = createSpeechRecognizerInstance();
    if (!speechRecognizer) return;

    try {
      speechRecognizer.start();
    } catch (startErr) {
      console.warn('Speech recognition start error:', startErr);
      speechRecognizer = null;
      if (speechRestartTimer) clearTimeout(speechRestartTimer);
      speechRestartTimer = setTimeout(() => {
        if (isRecordingVoice) {
          startSpeechRecognizerLoop();
        }
      }, 350);
    }
  }

  // Screen Wake Lock (keeps iPhone awake while recording / during exam)
  let screenWakeLock = null;
  async function acquireWakeLock() {
    try {
      if ('wakeLock' in navigator && !screenWakeLock) {
        screenWakeLock = await navigator.wakeLock.request('screen');
        screenWakeLock.addEventListener('release', () => { screenWakeLock = null; });
      }
    } catch (e) { screenWakeLock = null; }
  }
  function releaseWakeLock() {
    try {
      const isExam = (state.viewMode === 'exam') || (typeof mockExamState !== 'undefined' && mockExamState && mockExamState.isActive);
      if (screenWakeLock && !isExam) { screenWakeLock.release(); screenWakeLock = null; }
    } catch (e) { screenWakeLock = null; }
  }
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && isRecordingVoice) acquireWakeLock();
  });

  function updateRecordingUIState(isRec) {
    if (isRec) {
      // iOS audio-ducking fix: stop any running TTS so the mic does not record the speaker
      try { if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch (e) {}
      const elStopTts = document.getElementById('btn-audio-stop');
      if (elStopTts && elStopTts.offsetParent !== null) elStopTts.click();
      acquireWakeLock();
      if (elBtnToggleMic) elBtnToggleMic.classList.add('recording');
      if (elMicStatusText) elMicStatusText.innerHTML = '🔴 Aufnahme läuft... <kbd class="kbd-hint">V</kbd>';
      if (elSpeechTranscriptBox) elSpeechTranscriptBox.style.display = 'block';
      if (elVoiceMicIndicator) elVoiceMicIndicator.style.display = 'flex';
      if (elAudioWaveVisualizer) {
        elAudioWaveVisualizer.style.display = 'inline-flex';
        elAudioWaveVisualizer.classList.add('pulsing');
      }
    } else {
      releaseWakeLock();
      if (elBtnToggleMic) elBtnToggleMic.classList.remove('recording');
      if (elMicStatusText) elMicStatusText.innerHTML = 'Antwort einsprechen <kbd class="kbd-hint">V</kbd>';
      if (elVoiceMicIndicator) elVoiceMicIndicator.style.display = 'none';
      if (elAudioWaveVisualizer) {
        elAudioWaveVisualizer.classList.remove('pulsing');
        elAudioWaveVisualizer.classList.remove('audio-detected');
        elAudioWaveVisualizer.style.display = 'none';
        const waveBars = elAudioWaveVisualizer.querySelectorAll('.wave-bar');
        waveBars.forEach(bar => {
          bar.style.height = '6px';
          bar.style.background = '#ef4444';
          bar.style.boxShadow = 'none';
        });
      }
    }

    const tbMic = document.getElementById('tb-mic');
    if (tbMic) {
      tbMic.classList.toggle('is-active', isRec);
      const small = tbMic.querySelector('small');
      if (small) small.textContent = isRec ? 'Aufnahme...' : 'Sprechen';
    }
  }

  function startVoiceRecording() {
    if (isTranscribingWithGemini) {
      showToast(isTrSpeechUi() ? '⏳ Önceki kayıt hâlâ yazıya dökülüyor...' : '⏳ Vorherige Aufnahme wird noch transkribiert...', 'info', 2500);
      return;
    }
    isRecordingVoice = true;
    hasDetectedSoundInSession = false;
    silenceFrameCounter = 0;
    webSpeechGotResult = false;
    loudAudioFrames = 0;
    hideMicWarning();

    baseRecordedText = elSpeechTranscriptInput ? elSpeechTranscriptInput.value.trim() : '';
    if (baseRecordedText && !baseRecordedText.endsWith(' ')) {
      baseRecordedText += ' ';
    }

    updateRecordingUIState(true);
    if (elSpeechTranscriptInput) elSpeechTranscriptInput.focus();

    // 1. Release any test recognizer instance
    if (diagSpeechTestRecognizer) {
      const oldRec = diagSpeechTestRecognizer;
      diagSpeechTestRecognizer = null;
      oldRec.onstart = null;
      oldRec.onaudiostart = null;
      oldRec.onsoundstart = null;
      oldRec.onspeechstart = null;
      oldRec.onspeechend = null;
      oldRec.onsoundend = null;
      oldRec.onresult = null;
      oldRec.onerror = null;
      oldRec.onend = null;
      try { oldRec.abort(); } catch (e) {}
    }

    // 2. Speech Recognizer Loop: Start immediately and synchronously within user gesture (modelled after DeutschLernen)
    const SpeechAPI = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechAPI && !isGeminiSttMode()) {
      startSpeechRecognizerLoop();
    } else if (isGeminiSttMode()) {
      if (elVoiceMicHint) elVoiceMicHint.textContent = geminiRecordingHint();
    } else {
      const isTr = isTrSpeechUi();
      showToast(
        isTr
          ? 'ℹ️ Bu tarayıcıda doğrudan ses tanıma desteklenmiyor. Ses kaydınız alınıyor; cevabınızı doğrudan da yazabilirsiniz.'
          : 'ℹ️ Spracherkennung in diesem Browser nicht nativ verfügbar. Lokale Audioaufnahme läuft – Sie können Stichpunkte auch direkt tippen!',
        'info',
        5000
      );
    }

    // 3. Hardware microphone stream for real VU-meter and MediaRecorder backup
    initMicrophoneHardware(selectedAudioDeviceId).then((stream) => {
      if (stream && isRecordingVoice) {
        setupAudioVisualizer(stream);
        setupMediaRecorder(stream);
      } else if (stream && !isRecordingVoice) {
        // User stopped before the mic opened – release it so the macOS mic indicator turns off
        stopMicrophoneHardware();
      }
    }).catch((micErr) => {
      console.warn('Hardware microphone error:', micErr);
      if (isGeminiSttMode()) {
        showToast(isTrSpeechUi() ? '🎙️ Mikrofon açılamadı. Tarayıcı izinlerini kontrol edin.' : '🎙️ Mikrofon konnte nicht geöffnet werden. Bitte Browser-Berechtigung prüfen.', 'warning', 5000);
      }
    });

    // Duration timer for recording
    recordingStartTime = Date.now();
    if (recordingDurationInterval) clearInterval(recordingDurationInterval);
    recordingDurationInterval = setInterval(() => {
      if (!isRecordingVoice) {
        clearInterval(recordingDurationInterval);
        return;
      }
      const elapsedSec = Math.floor((Date.now() - recordingStartTime) / 1000);
      const m = Math.floor(elapsedSec / 60);
      const s = String(elapsedSec % 60).padStart(2, '0');
      if (elVoiceRecordingDuration) elVoiceRecordingDuration.textContent = `${m}:${s}`;
    }, 1000);
  }

  function stopVoiceRecording() {
    const wasRecording = isRecordingVoice;
    const geminiModeAtStop = isGeminiSttMode();
    const sessionMs = recordingStartTime ? Date.now() - recordingStartTime : 0;
    const currentQAtStop = filteredQuestions && filteredQuestions[state.currentIndex];
    const questionIdAtStop = currentQAtStop ? currentQAtStop.id : null;
    isRecordingVoice = false;
    if (speechRestartTimer) {
      clearTimeout(speechRestartTimer);
      speechRestartTimer = null;
    }

    if (recordingDurationInterval) {
      clearInterval(recordingDurationInterval);
      recordingDurationInterval = null;
    }

    if (speechRecognizer) {
      try {
        speechRecognizer.onstart = null;
        speechRecognizer.onaudiostart = null;
        speechRecognizer.onsoundstart = null;
        speechRecognizer.onspeechstart = null;
        speechRecognizer.onspeechend = null;
        speechRecognizer.onsoundend = null;
        speechRecognizer.onresult = null;
        speechRecognizer.onerror = null;
        speechRecognizer.onend = null;
        speechRecognizer.stop();
      } catch (err) {}
      speechRecognizer = null;
    }

    // Stop MediaRecorder and flush final buffer (resolves once onstop has built recordedAudioBlob)
    const recorderStopped = new Promise((resolve) => {
      if (mediaRecorder && mediaRecorder.state !== 'inactive') {
        let safetyTimer = null;
        const finishStop = () => {
          if (safetyTimer) {
            clearTimeout(safetyTimer);
            safetyTimer = null;
          }
          resolve();
        };
        mediaRecorderStopResolver = finishStop;
        try {
          if (typeof mediaRecorder.requestData === 'function') {
            mediaRecorder.requestData();
          }
          mediaRecorder.stop();
        } catch (e) {
          console.warn('MediaRecorder stop error:', e);
          stopMicrophoneHardware();
          finishStop();
          return;
        }
        safetyTimer = setTimeout(() => {
          stopMicrophoneHardware();
          finishStop();
        }, 2000); // safety net
      } else {
        stopMicrophoneHardware();
        resolve();
      }
    });

    updateRecordingUIState(false);

    // Gemini transcription when the browser's own recognizer produced nothing or when Gemini mode is active
    const shouldTranscribe = wasRecording && !webSpeechGotResult && canUseGeminiStt() && sessionMs >= 400;
    if (!shouldTranscribe) return recorderStopped;
    return recorderStopped.then(() => transcribeRecordingWithGemini(questionIdAtStop));
  }

  function toggleVoiceRecording() {
    if (isRecordingVoice) {
      stopVoiceRecording();
    } else {
      startVoiceRecording();
    }
  }

  function setSpeechLanguage(lang) {
    speechRecognitionLang = lang;
    if (elBtnVoiceLangDe && elBtnVoiceLangTr) {
      if (lang.startsWith('de')) {
        elBtnVoiceLangDe.classList.add('active');
        elBtnVoiceLangTr.classList.remove('active');
        showToast('🇩🇪 Spracherkennung: Deutsch (de-DE) aktiv', 'info', 3000);
      } else {
        elBtnVoiceLangTr.classList.add('active');
        elBtnVoiceLangDe.classList.remove('active');
        showToast('🇹🇷 Ses tanıma: Türkçe (tr-TR) aktif', 'info', 3000);
      }
    }
    if (isRecordingVoice && !isGeminiSttMode()) {
      if (speechRecognizer) {
        try { speechRecognizer.stop(); } catch (e) {}
        // onend will handle the restart with the new language
      } else {
        startSpeechRecognizerLoop();
      }
    }
  }

  async function runMicrophoneDiagnostics() {
    if (!elMicDiagPanel) return;
    const isVisible = (elMicDiagPanel.style.display !== 'none');
    if (isVisible) {
      stopMicrophoneHardware();
      if (diagSpeechTestRecognizer) {
        try { diagSpeechTestRecognizer.abort(); } catch (e) {}
        diagSpeechTestRecognizer = null;
      }
      elMicDiagPanel.style.display = 'none';
      return;
    }

    elMicDiagPanel.style.display = 'block';

    // 1. Web Speech API
    const SpeechAPI = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (elDiagSpeechStatus) {
      if (SpeechAPI) {
        elDiagSpeechStatus.textContent = '✅ Verfügbar (Web Speech API)';
        elDiagSpeechStatus.className = 'diag-val success';
      } else {
        elDiagSpeechStatus.textContent = '⚠️ Nicht nativ verfügbar (Nur lokale Audioaufnahme)';
        elDiagSpeechStatus.className = 'diag-val warning';
      }
    }

    // 2. Microphone Permissions API
    if (elDiagPermStatus) {
      if (navigator.permissions && navigator.permissions.query) {
        try {
          const p = await navigator.permissions.query({ name: 'microphone' });
          if (p.state === 'granted') {
            elDiagPermStatus.textContent = '✅ Erteilt (Mikrofonzugriff aktiv)';
            elDiagPermStatus.className = 'diag-val success';
          } else if (p.state === 'prompt') {
            elDiagPermStatus.textContent = '⏳ Wird abgefragt (Klicken Sie auf Zulassen)';
            elDiagPermStatus.className = 'diag-val warning';
          } else {
            elDiagPermStatus.textContent = '❌ Verweigert (In Browsereinstellungen gesperrt)';
            elDiagPermStatus.className = 'diag-val error';
          }
        } catch (e) {
          elDiagPermStatus.textContent = '✅ Standard (Bereit)';
          elDiagPermStatus.className = 'diag-val';
        }
      } else {
        elDiagPermStatus.textContent = '✅ Standard (Bereit)';
        elDiagPermStatus.className = 'diag-val';
      }
    }

    // 3. Audio Device Check & Real VU Meter Live Probe
    try {
      const probeStream = await initMicrophoneHardware(selectedAudioDeviceId);
      if (probeStream) {
        const track = probeStream.getAudioTracks()[0];
        if (track && elDiagDeviceName) {
          currentMicDeviceName = track.label || 'MacBook Air Mikrofonu';
          elDiagDeviceName.textContent = currentMicDeviceName;
        }
        setupAudioVisualizer(probeStream);
        refreshAudioDevicesList();
      }
    } catch (probeErr) {
      if (elDiagPermStatus) {
        elDiagPermStatus.textContent = '❌ Fehler: ' + probeErr.message;
        elDiagPermStatus.className = 'diag-val error';
      }
    }
  }

  let diagSpeechTestRecognizer = null;
  let diagSpeechTestTimer = null;
  function runDiagSpeechTest() {
    const SpeechAPI = window.SpeechRecognition || window.webkitSpeechRecognition;
    const elDiagTestBtn = document.getElementById('btn-diag-speech-test');
    const elDiagTestRes = document.getElementById('diag-speech-test-result');
    if (!SpeechAPI) {
      if (elDiagTestRes) elDiagTestRes.textContent = '⚠️ Web Speech API bu tarayıcıda desteklenmiyor.';
      return;
    }

    if (diagSpeechTestTimer) {
      clearTimeout(diagSpeechTestTimer);
      diagSpeechTestTimer = null;
    }

    // 1. If test is currently active, clicking again gracefully finalizes / stops it
    if (diagSpeechTestRecognizer) {
      try { diagSpeechTestRecognizer.stop(); } catch (e) {}
      diagSpeechTestRecognizer = null;
      const isGerman = !speechRecognitionLang || speechRecognitionLang.startsWith('de');
      if (elDiagTestBtn) elDiagTestBtn.textContent = isGerman ? '🗣️ Test wiederholen' : '🗣️ Yeniden Test Et';
      if (elDiagTestRes && (elDiagTestRes.textContent.includes('Dinleniyor') || elDiagTestRes.textContent.includes('Höre zu'))) {
        elDiagTestRes.innerHTML = isGerman ? '⏹️ Test beendet.' : '⏹️ Test durduruldu.';
      }
      return;
    }

    // 2. Stop any ongoing voice recording session to avoid recognition collision
    if (isRecordingVoice) {
      stopVoiceRecording();
    }
    // CRITICAL: On macOS Chrome, any active getUserMedia / AudioContext stream locks CoreAudio and starves SpeechRecognition.
    stopMicrophoneHardware();

    const startTest = () => {
      const isGerman = !speechRecognitionLang || speechRecognitionLang.startsWith('de');
      const promptWord = isGerman ? '"Hallo"' : '"Merhaba"';
      let hasDetectedResult = false;

      function appendDiagLog(msg, color = '#94a3b8') {
        const elLog = document.getElementById('diag-live-log');
        if (!elLog) return;
        elLog.style.display = 'block';
        const now = new Date().toLocaleTimeString();
        const line = document.createElement('div');
        line.style.color = color;
        line.textContent = `[${now}] ${msg}`;
        elLog.appendChild(line);
        elLog.scrollTop = elLog.scrollHeight;
      }

      appendDiagLog(
        isGerman
          ? `▶️ Test gestartet (Sprache: ${speechRecognitionLang || 'de-DE'}, Erwartet: ${promptWord})...`
          : `▶️ Test başlatılıyor (Dil: ${speechRecognitionLang || 'de-DE'}, Beklenen: ${promptWord})...`,
        '#38bdf8'
      );

      try {
        const rec = new SpeechAPI();
        diagSpeechTestRecognizer = rec;

        rec.lang = speechRecognitionLang || 'de-DE';
        rec.continuous = false; // Fast single-utterance mode: instant finalization upon word completion
        rec.interimResults = true;
        rec.maxAlternatives = 1;

        rec.onstart = () => {
          appendDiagLog(
            isGerman
              ? '🟢 onstart: Web Speech API aktiv, Mikrofon hört zu'
              : '🟢 onstart: Web Speech API oturumu açıldı, mikrofon dinliyor',
            '#10b981'
          );
          if (elDiagTestBtn) elDiagTestBtn.textContent = isGerman ? '🔴 Höre zu... (Klicken zum Beenden)' : '🔴 Dinleniyor... (Durdurmak için tıkla)';
          if (elDiagTestRes) {
            elDiagTestRes.style.color = '#38bdf8';
            elDiagTestRes.innerHTML = isGerman
              ? `🎙️ <strong>Mikrofon aktiv!</strong> Bitte sagen Sie jetzt laut ${promptWord}...`
              : `🎙️ <strong>Mikrofon dinliyor!</strong> Lütfen şimdi sesli olarak ${promptWord} deyin...`;
          }
        };

        rec.onaudiostart = () => {
          appendDiagLog(
            isGerman
              ? '👂 onaudiostart: Audiostream des Systems verbunden'
              : '👂 onaudiostart: macOS ses kartı akışı bağlandı',
            '#10b981'
          );
          if (elDiagTestRes && !hasDetectedResult) {
            elDiagTestRes.style.color = '#10b981';
            elDiagTestRes.innerHTML = isGerman
              ? `👂 Audiosignal empfangen... Bitte sprechen: ${promptWord}`
              : `👂 Ses sinyali alınıyor... Lütfen şimdi konuşun: ${promptWord}`;
          }
        };

        rec.onsoundstart = () => {
          appendDiagLog(
            isGerman
              ? '🔊 onsoundstart: Schallwelle / Audioenergie erkannt'
              : '🔊 onsoundstart: Ses enerjisi / dalga algılandı',
            '#38bdf8'
          );
        };

        rec.onspeechstart = () => {
          appendDiagLog(
            isGerman
              ? '🗣️ onspeechstart: Menschliche Sprache erkannt, Erkennung läuft...'
              : '🗣️ onspeechstart: İnsan konuşması tespit edildi, Google sunucusuna iletiliyor...',
            '#38bdf8'
          );
          if (elDiagTestRes && !hasDetectedResult) {
            elDiagTestRes.style.color = '#10b981';
            elDiagTestRes.innerHTML = isGerman
              ? '🗣️ Sprache erkannt, wird transkribiert...'
              : '🗣️ Konuşma algılandı, çözümleniyor...';
          }
        };

        rec.onspeechend = () => {
          appendDiagLog(
            isGerman
              ? '⏳ onspeechend: Sprache beendet, Transkript wird erwartet...'
              : '⏳ onspeechend: Konuşma durakladı, transkript bekleniyor...',
            '#f59e0b'
          );
          if (elDiagTestRes && !hasDetectedResult) {
            elDiagTestRes.innerHTML = isGerman
              ? '⏳ Sprache beendet, Text wird verarbeitet...'
              : '⏳ Ses tamamlandı, metin oluşturuluyor...';
          }
        };

        rec.onresult = (evt) => {
          let text = '';
          for (let i = 0; i < evt.results.length; i++) {
            if (evt.results[i] && evt.results[i][0]) {
              text += evt.results[i][0].transcript;
            }
          }
          text = text.trim();
          if (text) {
            hasDetectedResult = true;
            setSttEngine('webspeech'); // browser recognizer works (again) -> prefer live transcription
            appendDiagLog(
              isGerman
                ? `🎉 onresult: Erfolgreich erkannt -> "${text}"`
                : `🎉 onresult: Başarıyla algılandı -> "${text}"`,
              '#10b981'
            );
            if (elDiagTestRes) {
              elDiagTestRes.style.color = '#10b981';
              elDiagTestRes.innerHTML = isGerman
                ? `✅ <strong>Erkannt:</strong> "${escapeHtml(text)}" (Spracherkennung funktioniert einwandfrei!)`
                : `✅ <strong>Algılandı:</strong> "${escapeHtml(text)}" (Ses tanıma başarıyla çalışıyor!)`;
            }
            if (elSpeechTranscriptInput && !elSpeechTranscriptInput.value.trim()) {
              elSpeechTranscriptInput.value = text;
            }
            if (elDiagTestBtn) elDiagTestBtn.textContent = isGerman ? '🗣️ Test wiederholen' : '🗣️ Yeniden Test Et';

            if (diagSpeechTestTimer) clearTimeout(diagSpeechTestTimer);
            diagSpeechTestTimer = setTimeout(() => {
              if (diagSpeechTestRecognizer) {
                try { diagSpeechTestRecognizer.stop(); } catch (e) {}
                diagSpeechTestRecognizer = null;
              }
            }, 1200);
          }
        };

        rec.onerror = (err) => {
          console.warn('Diag speech test error:', err.error);
          const errDetail = err.error === 'no-speech'
            ? (isGerman ? ' (Kein Ton / Mikrofon stumm)' : ' (Ses duyulmadı / mikrofon sessiz)')
            : '';
          appendDiagLog(`❌ onerror: ${err.error}${errDetail}`, '#ef4444');
          if (err.error === 'aborted') return;
          if (elDiagTestBtn) elDiagTestBtn.textContent = isGerman ? '🗣️ Test wiederholen' : '🗣️ Yeniden Test Et';
          if (elDiagTestRes) {
            elDiagTestRes.style.color = '#ef4444';
            if (err.error === 'not-allowed') {
              elDiagTestRes.innerHTML = isGerman
                ? '❌ <strong>Zugriff verweigert:</strong> Browser hat den Mikrofonzugriff blockiert. Bitte Berechtigung in der Adressleiste erteilen.'
                : '❌ <strong>İzin Verilmedi:</strong> Chrome bu adres için mikrofonu engelledi. Adres çubuğundaki kilit simgesinden izin verin.';
            } else if (err.error === 'no-speech') {
              elDiagTestRes.innerHTML = isGerman
                ? `⏳ <strong>Keine Sprache erfasst:</strong> Bitte lauter und deutlicher sprechen (z. B. "${escapeHtml(promptWord)}").`
                : `⏳ <strong>Ses algılanamadı:</strong> Lütfen mikrofona biraz daha yakın ve sesli konuşun (örneğin "${escapeHtml(promptWord)}").`;
            } else if (err.error === 'network') {
              elDiagTestRes.innerHTML = isGerman
                ? '🌐 <strong>Netzwerkfehler:</strong> Spracherkennungsdienst nicht erreichbar. Bitte VPN / AdBlocker prüfen.'
                : '🌐 <strong>Ağ Hatası:</strong> Google konuşma sunucusuna erişilemedi. VPN / AdBlocker varsa kapatıp tekrar deneyin.';
            } else if (err.error === 'audio-capture') {
              elDiagTestRes.innerHTML = isGerman
                ? '⚠️ <strong>Audio-Fehler:</strong> Kein Audioeingang erkannt. Bitte Systemeinstellungen prüfen.'
                : '⚠️ <strong>Donanım Hatası:</strong> Ses girişi yakalanamadı. Mac sistem ayarlarından mikrofonu kontrol edin.';
            } else {
              elDiagTestRes.innerHTML = isGerman
                ? `⚠️ <strong>Fehler (${escapeHtml(err.error)}):</strong> Bitte erneut versuchen.`
                : `⚠️ <strong>Hata (${escapeHtml(err.error)}):</strong> Lütfen tekrar deneyin.`;
            }
          }
        };

        rec.onend = () => {
          appendDiagLog(isGerman ? '⏹️ onend: Sitzung beendet' : '⏹️ onend: Oturum kapandı', '#94a3b8');
          diagSpeechTestRecognizer = null;
          if (diagSpeechTestTimer) {
            clearTimeout(diagSpeechTestTimer);
            diagSpeechTestTimer = null;
          }
          if (elDiagTestBtn) elDiagTestBtn.textContent = isGerman ? '🗣️ Test wiederholen' : '🗣️ Yeniden Test Et';
          if (!hasDetectedResult) {
            if (elDiagTestRes && !elDiagTestRes.textContent.includes('❌') && !elDiagTestRes.textContent.includes('✅')) {
              elDiagTestRes.style.color = '#f59e0b';
              elDiagTestRes.innerHTML = isGerman
                ? `⏳ <strong>Kein Wort erkannt.</strong> Bitte näher an das Mikrofon gehen und laut ${promptWord} sagen.`
                : `⏳ <strong>Kelime çözümlenemedi.</strong> Mikrofona daha yakın sesli ${promptWord} deyin.`;
            }
          }
        };

        diagSpeechTestTimer = setTimeout(() => {
          if (diagSpeechTestRecognizer && !hasDetectedResult) {
            try { diagSpeechTestRecognizer.stop(); } catch (e) {}
          }
        }, 8500);

        rec.start();
      } catch (e) {
        appendDiagLog(
          isGerman ? `❌ Initialisierungsfehler: ${e.message}` : `❌ Başlatma hatası: ${e.message}`,
          '#ef4444'
        );
        if (elDiagTestRes) elDiagTestRes.textContent = (isGerman ? 'Initialisierungsfehler: ' : 'Başlatma hatası: ') + e.message;
        if (elDiagTestBtn) elDiagTestBtn.textContent = isGerman ? '🗣️ Test wiederholen' : '🗣️ Yeniden Test Et';
      }
    };
    startTest();
  }

  async function evaluateVoiceAnswer() {
    // Wait for a pending Gemini transcription so the evaluation uses the full spoken answer
    await stopVoiceRecording();

    const spokenText = elSpeechTranscriptInput ? elSpeechTranscriptInput.value.trim() : '';
    if (!spokenText) {
      showToast('⚠️ Bitte sprechen Sie zuerst Ihre Antwort ein oder notieren Sie Stichpunkte im Textfeld.', 'warning', 4000);
      if (elSpeechTranscriptInput) elSpeechTranscriptInput.focus();
      return;
    }

    filteredQuestions = getFilteredQuestions();
    const currentQ = filteredQuestions[state.currentIndex];
    if (!currentQ) return;
    const parsedCase = parseOralExamCase(currentQ);
    const examinerProfile = getExaminerProfileForCase(currentQ) || {
      name: 'Prof. Dr. med. Andreas Hohn',
      hospital: 'Kliniken der Stadt Köln / Universität zu Köln · Leitender Thoraxanästhesist',
      focus: 'Thoraxanästhesie, DLT, Einlungenventilation, 5-Stufen-Hypoxämieschema',
      trap: 'Hektisches Reagieren ohne strukturiertes 5-Stufen-Rettungskonzept'
    };

    const targetRubric = (parsedCase.checklist && parsedCase.checklist.length)
      ? parsedCase.checklist
      : [currentQ.answer_de || ''];

    // 1. Check if Gemini AI Evaluator is available and has user key
    const hasGeminiKey = Boolean(geminiEvaluator && geminiEvaluator.hasApiKey());

    if (hasGeminiKey) {
      if (elVoiceEvalCard) elVoiceEvalCard.style.display = 'block';
      if (elEvalScoreBadge) {
        elEvalScoreBadge.textContent = '🤖 KI-Prüfung läuft...';
        elEvalScoreBadge.className = 'eval-score-badge ai-loading';
      }
      if (elEvalStatusMsg) {
        elEvalStatusMsg.textContent = `${examinerProfile.name} analysiert die klinische Logik Ihrer Antwort...`;
      }
      if (elAiExaminerCommentBox) elAiExaminerCommentBox.style.display = 'none';

      try {
        const aiRes = await geminiEvaluator.evaluateAnswer({
          questionId: currentQ.id,
          category: currentQ.category,
          questionText: currentQ.question_de || currentQ.stem_de,
          officialAnswer: currentQ.answer_de,
          rubricList: targetRubric,
          spokenTranscript: spokenText,
          examinerName: examinerProfile.name,
          examinerHospital: examinerProfile.hospital,
          examinerFocus: examinerProfile.focus,
          examinerTrap: examinerProfile.trap
        });

        // Render AI Results
        if (elEvalScoreBadge) {
          elEvalScoreBadge.textContent = `🎯 ${aiRes.score}% Treffer · ${aiRes.grade}`;
          elEvalScoreBadge.className = 'eval-score-badge ' + (aiRes.score >= 70 ? '' : (aiRes.score >= 40 ? 'mid' : 'low'));
        }

        if (elEvalStatusMsg) {
          elEvalStatusMsg.textContent = aiRes.passed
            ? `🎉 ÄKNO-Urteil: ${aiRes.grade}!`
            : `⚠️ Nachbesserung erforderlich: ${aiRes.grade}`;
        }

        if (elAiExaminerCommentBox) {
          elAiExaminerCommentBox.style.display = 'block';
          if (elAiExaminerName) elAiExaminerName.textContent = examinerProfile.name;
          if (elAiExaminerFeedbackDE) {
            elAiExaminerFeedbackDE.innerHTML = escapeHtml(aiRes.verdictDE || '');
          }
          if (elAiExaminerFeedbackTR) {
            elAiExaminerFeedbackTR.innerHTML = aiRes.verdictTR
              ? `🇹🇷 <strong>Klinik Özet:</strong> ${escapeHtml(aiRes.verdictTR)}`
              : '';
          }
        }

        if (elEvalMatchedTags) {
          const matchedList = (aiRes.matchedCriteria && Array.isArray(aiRes.matchedCriteria))
            ? aiRes.matchedCriteria.filter(Boolean)
            : [];
          if (matchedList.length > 0) {
            elEvalMatchedTags.innerHTML = matchedList.map(kw => `<span class="keyword-tag matched">✓ ${escapeHtml(kw)}</span>`).join('');
          } else {
            elEvalMatchedTags.innerHTML = '<span class="eval-empty-hint">Keine spezifischen Fachkriterien genannt (z. B. nur Begrüßung / henüz eşleşen kriter yok)</span>';
          }
        }

        if (elEvalMissedTags) {
          const missedList = (aiRes.missedCriteria && aiRes.missedCriteria.length)
            ? aiRes.missedCriteria
            : [];
          if (missedList.length > 0) {
            elEvalMissedTags.innerHTML = missedList.map(item => `<span class="keyword-tag missed">○ ${escapeHtml(item)}</span>`).join('');
          } else {
            elEvalMissedTags.innerHTML = '<span class="eval-empty-hint">Alle Kernkriterien abgedeckt! 🌟</span>';
          }
        }

        if (aiRes.koViolated) {
          playAudioTone(330, 'sawtooth', 0.6);
        } else {
          playAudioTone(587.33, 'triangle', 0.35);
        }

        // Automatically reveal model answer
        revealAnswer();
        return;
      } catch (aiErr) {
        console.warn('[GeminiAI] Evaluation call failed, gracefully falling back to local engine:', aiErr);
        showToast('⚠️ KI-Auswertung vorübergehend nicht erreichbar. Lokale Facharzt-Auswertung wird angewendet.', 'warning', 4500);
      }
    }

    // 2. Local Fallback / Heuristic Engine (Enhanced with speech normalization & full checklist)
    let evalResult = { matchedIndices: [], matchRatio: 0, keywordsMatched: [] };
    if (typeof VoiceExamEngine !== 'undefined' && VoiceExamEngine.evaluateSpokenAnswer) {
      evalResult = VoiceExamEngine.evaluateSpokenAnswer(spokenText, targetRubric);
      if (evalResult.matchRatio < 0.4 && parsedCase.checklistTR && parsedCase.checklistTR.length) {
        const evalTr = VoiceExamEngine.evaluateSpokenAnswer(spokenText, parsedCase.checklistTR);
        if (evalTr.matchRatio > evalResult.matchRatio) {
          evalResult = evalTr;
        }
      }
    }

    const pct = Math.round(evalResult.matchRatio * 100);

    if (elVoiceEvalCard) {
      elVoiceEvalCard.style.display = 'block';

      if (elEvalScoreBadge) {
        elEvalScoreBadge.textContent = `🎯 ${pct}% Treffer (${evalResult.matchedIndices.length}/${targetRubric.length} Kriterien)`;
        elEvalScoreBadge.className = 'eval-score-badge ' + (pct >= 70 ? '' : (pct >= 40 ? 'mid' : 'low'));
      }

      if (elEvalStatusMsg) {
        if (pct >= 70) {
          elEvalStatusMsg.textContent = '🎉 Ausgezeichnet! Sie haben die entscheidenden ÄKNO-Leitlinienkriterien genannt.';
        } else if (pct >= 40) {
          elEvalStatusMsg.textContent = '👍 Solide Struktur! Einige wichtige Signalbegriffe fehlen noch (siehe unten).';
        } else {
          elEvalStatusMsg.textContent = '⚠️ Wichtige K.O.-Kriterien oder Leitlinienpunkte ausgelassen. Vergleichen Sie mit der Musterantwort.';
        }
      }

      // Friendly AI activation hint if user doesn't have an API key yet
      if (elAiExaminerCommentBox && !hasGeminiKey) {
        elAiExaminerCommentBox.style.display = 'block';
        if (elAiExaminerName) elAiExaminerName.textContent = examinerProfile.name;
        if (elAiExaminerFeedbackDE) {
        if (localStorage.getItem(AUTH_KEY) !== 'true') {
          elAiExaminerFeedbackDE.innerHTML = `💡 <strong>Tipp für KI-Facharztprüfer Noten:</strong> Hinterlegen Sie Ihren kostenlosen <em>Google Gemini API-Key</em> in den Einstellungen (dauert 30 Sek. bei Google AI Studio). Damit bewertet die KI Ihre klinische Logik direkt und unabhängig von Spracherkennungs-Tippfehlern!`;
        } else {
          elAiExaminerFeedbackDE.textContent = '✓ Lokale Facharzt-Rubrikbewertung aktiv.';
        }
        }
        if (elAiExaminerFeedbackTR) {
          elAiExaminerFeedbackTR.innerHTML = `🇹🇷 <strong>İpucu:</strong> Ayarlar menüsünden ücretsiz Gemini API anahtarınızı girerek jürinin Türkçe/Almanca detaylı klinik yorum ve notunu anında alabilirsiniz.`;
        }
      }

      if (elEvalMatchedTags) {
        if (evalResult.keywordsMatched.length > 0) {
          elEvalMatchedTags.innerHTML = evalResult.keywordsMatched.map(kw => `<span class="keyword-tag matched">✓ ${escapeHtml(kw)}</span>`).join('');
        } else {
          elEvalMatchedTags.innerHTML = '<span class="eval-empty-hint">Keine spezifischen Signalwörter erkannt</span>';
        }
      }

      if (elEvalMissedTags) {
        const missed = targetRubric.filter((_, idx) => !evalResult.matchedIndices.includes(idx));
        if (missed.length > 0) {
          elEvalMissedTags.innerHTML = missed.map(item => {
            const cleanItem = item.replace(/<[^>]*>/g, '').substring(0, 85);
            return `<span class="keyword-tag missed">○ ${escapeHtml(cleanItem)}${item.length > 85 ? '...' : ''}</span>`;
          }).join('');
        } else {
          elEvalMissedTags.innerHTML = '<span class="eval-empty-hint">Alle Kernkriterien abgedeckt! 🌟</span>';
        }
      }
    }

    // ÄKNO Düsseldorf Simulation Evaluation & K.O.-Criteria Check
    const isSimMode = (state.studyMode === 'simulation');
    if (isSimMode && typeof MockExamSimulation !== 'undefined' && MockExamSimulation.evaluateCandidateAnswer) {
      const simEval = MockExamSimulation.evaluateCandidateAnswer(currentQ.id, spokenText, targetRubric);
      if (elSimKoRadarDisplay) {
        elSimKoRadarDisplay.style.display = 'block';
        if (elSimEvalGradeBadge) {
          elSimEvalGradeBadge.textContent = simEval.gradeText;
          elSimEvalGradeBadge.style.color = simEval.passed ? 'var(--primary)' : '#dc2626';
        }

        if (simEval.koViolated) {
          if (elSimKoAlertBox) {
            elSimKoAlertBox.style.display = 'block';
            if (elSimKoAlertBody) elSimKoAlertBody.textContent = simEval.koReason;
          }
          if (elSimSafeBadge) elSimSafeBadge.style.display = 'none';
          playAudioTone(330, 'sawtooth', 0.6); // Harsh fail tone
        } else {
          if (elSimKoAlertBox) elSimKoAlertBox.style.display = 'none';
          if (elSimSafeBadge) elSimSafeBadge.style.display = 'block';
          playAudioTone(587.33, 'triangle', 0.35); // Success tone
        }

        if (elSimStatementText) {
          elSimStatementText.textContent = simEval.examinerFeedback;
        }
      }
    }

    // Automatically reveal model answer
    revealAnswer();

    // Highlight matched items in the checklist
    if (elRubricChecklistItems) {
      const rows = elRubricChecklistItems.querySelectorAll('.checklist-item-row');
      rows.forEach((row, idx) => {
        if (evalResult.matchedIndices.includes(idx)) {
          row.style.background = 'rgba(16, 185, 129, 0.12)';
          row.style.borderRadius = '6px';
        }
      });
    }
  }

  if (elBtnToggleMic) {
    elBtnToggleMic.addEventListener('click', toggleVoiceRecording);
  }

  if (elBtnEvaluateVoice) {
    elBtnEvaluateVoice.addEventListener('click', evaluateVoiceAnswer);
  }

  if (elBtnQuickReveal) {
    elBtnQuickReveal.addEventListener('click', () => {
      stopVoiceRecording();
      revealAnswer();
    });
  }

  if (elBtnClearTranscript) {
    elBtnClearTranscript.addEventListener('click', () => {
      finalSpokenTranscript = '';
      if (elSpeechTranscriptInput) elSpeechTranscriptInput.value = '';
      if (elSpeechTranscriptText) elSpeechTranscriptText.textContent = 'Sprechen Sie jetzt frei Ihre Antwort ein...';
      if (elVoiceEvalCard) elVoiceEvalCard.style.display = 'none';
      if (elSimKoRadarDisplay) elSimKoRadarDisplay.style.display = 'none';
    });
  }

  if (elBtnVoiceLangDe) {
    elBtnVoiceLangDe.addEventListener('click', () => setSpeechLanguage('de-DE'));
  }
  if (elBtnVoiceLangTr) {
    elBtnVoiceLangTr.addEventListener('click', () => setSpeechLanguage('tr-TR'));
  }

  if (elBtnMicDiagnosis) {
    elBtnMicDiagnosis.addEventListener('click', runMicrophoneDiagnostics);
  }
  if (elBtnCloseMicDiag) {
    elBtnCloseMicDiag.addEventListener('click', () => {
      stopMicrophoneHardware();
      if (diagSpeechTestRecognizer) {
        try { diagSpeechTestRecognizer.abort(); } catch (e) {}
        diagSpeechTestRecognizer = null;
      }
      if (elMicDiagPanel) elMicDiagPanel.style.display = 'none';
    });
  }
  const elBtnDiagSpeechTest = document.getElementById('btn-diag-speech-test');
  if (elBtnDiagSpeechTest) {
    elBtnDiagSpeechTest.addEventListener('click', runDiagSpeechTest);
  }
  const elBtnForceCacheClear = document.getElementById('btn-force-cache-clear');
  if (elBtnForceCacheClear) {
    elBtnForceCacheClear.addEventListener('click', async () => {
      const isTr = speechRecognitionLang && speechRecognitionLang.startsWith('tr');
      showToast(
        isTr
          ? '🔄 Tüm önbellek temizleniyor ve uygulama en güncel haliyle yeniden yükleniyor...'
          : '🔄 Alle Caches werden geleert und die Applikation wird neu geladen...',
        'info',
        4000
      );
      try {
        if ('caches' in window) {
          const keys = await caches.keys();
          await Promise.all(keys.map(k => caches.delete(k)));
        }
        if (navigator.serviceWorker) {
          const regs = await navigator.serviceWorker.getRegistrations();
          for (let r of regs) await r.unregister();
        }
      } catch (e) {}
      setTimeout(() => {
        window.location.reload(true);
      }, 600);
    });
  }
  if (elBtnCloseMicWarning) {
    elBtnCloseMicWarning.addEventListener('click', hideMicWarning);
  }
  if (elMicDeviceSelect) {
    elMicDeviceSelect.addEventListener('change', async (e) => {
      selectedAudioDeviceId = e.target.value;
      if (isRecordingVoice) {
        stopVoiceRecording();
        startVoiceRecording();
      }
    });
  }
  if (elBtnReRecordVoice) {
    elBtnReRecordVoice.addEventListener('click', () => {
      if (elVoicePlaybackBox) elVoicePlaybackBox.style.display = 'none';
      if (elSpeechTranscriptInput) elSpeechTranscriptInput.value = '';
      startVoiceRecording();
    });
  }

  if (elBtnSampleVoice) {
    elBtnSampleVoice.addEventListener('click', () => {
      filteredQuestions = getFilteredQuestions();
      const currentQ = filteredQuestions[state.currentIndex];
      if (!currentQ) return;
      const parsedCase = parseOralExamCase(currentQ);
      
      let sampleText = '';
      if (speechRecognitionLang.startsWith('tr')) {
        if (parsedCase.checklistTR && parsedCase.checklistTR.length) {
          sampleText = parsedCase.checklistTR.slice(0, 3).join('. ') + '.';
        } else {
          sampleText = currentQ.answer_tr ? currentQ.answer_tr.slice(0, 150) + '...' : '';
        }
      } else {
        if (parsedCase.checklist && parsedCase.checklist.length) {
          sampleText = parsedCase.checklist.slice(0, 3).join('. ') + '.';
        } else if (parsedCase.verbalFramework) {
          sampleText = parsedCase.verbalFramework;
        } else {
          sampleText = currentQ.answer_de ? currentQ.answer_de.slice(0, 150) + '...' : '';
        }
      }
      
      if (elSpeechTranscriptInput && sampleText) {
        const existing = elSpeechTranscriptInput.value.trim();
        elSpeechTranscriptInput.value = existing ? `${existing} ${sampleText}` : sampleText;
        elSpeechTranscriptInput.focus();
        showToast('💡 Beispiel-Stichpunkte eingefügt!', 'info', 3000);
      }
    });
  }

  // --- Dynamic ÄKNO Düsseldorf Live Cockpit Event Listeners ---
  if (elBtnSimSpeakStem) {
    elBtnSimSpeakStem.addEventListener('click', () => {
      filteredQuestions = getFilteredQuestions();
      const currentQ = filteredQuestions[state.currentIndex];
      if (!currentQ) return;
      const reg = (typeof MockExamSimulation !== 'undefined' && MockExamSimulation.getRegistry)
        ? MockExamSimulation.getRegistry(currentQ.id)
        : null;
      const textToSpeak = reg ? reg.speechIntro : (currentQ.stem_de || currentQ.question_de);
      speakText(getCleanSpeechText(textToSpeak), elBtnSimSpeakStem);
    });
  }

  if (elBtnSimPeekStem) {
    elBtnSimPeekStem.addEventListener('click', () => {
      if (!elQuestionText) return;
      const isHidden = (elQuestionText.style.display === 'none');
      elQuestionText.style.display = isHidden ? 'block' : 'none';
      if (elSimPeekLabel) {
        elSimPeekLabel.textContent = isHidden ? 'Text verbergen' : 'Text einblenden';
      }
    });
  }

  function triggerCrisisComplication(options = {}) {
    const playAudio = !!(options && options.playAudio === true);
    filteredQuestions = getFilteredQuestions();
    const currentQ = filteredQuestions[state.currentIndex];
    if (!currentQ) return;
    const reg = (typeof MockExamSimulation !== 'undefined' && MockExamSimulation.getRegistry)
      ? MockExamSimulation.getRegistry(currentQ.id)
      : null;
    const parsed = parseOralExamCase(currentQ);
    const crisisObj = (reg && reg.crisis) ? reg.crisis : {
      title: '⚡ PRÜFER-ZWISCHENFALL (ÄKNO DÜSSELDORF)',
      title_tr: 'JÜRİ AKUT MÜDAHALESİ',
      prompt_de: parsed.examinerIntervention,
      prompt_tr: parsed.examinerInterventionTR,
      targetAction: parsed.examinerAnswer,
      targetAction_tr: parsed.examinerAnswerTR,
      vitals: parsed.vitals
    };
    if (!crisisObj || !crisisObj.prompt_de) return;

    if (elSimCrisisBanner) {
      elSimCrisisBanner.style.display = 'block';
      if (elSimCrisisTitle) {
        elSimCrisisTitle.innerHTML = crisisObj.title_tr 
          ? `<span>${escapeHtml(crisisObj.title)}</span> <span class="turkish-subtext" style="font-size:0.8rem; font-weight:normal; opacity:0.85; margin-left:8px;">🇹🇷 ${escapeHtml(crisisObj.title_tr)}</span>`
          : escapeHtml(crisisObj.title);
      }
      if (elSimCrisisPrompt) {
        elSimCrisisPrompt.innerHTML = renderDualLanguageText(crisisObj.prompt_de, crisisObj.prompt_tr);
      }
    }

    if (elSimCrisisSolutionCard) {
      elSimCrisisSolutionCard.style.display = 'none';
    }
    if (elBtnSimToggleCrisisSolution) {
      elBtnSimToggleCrisisSolution.innerHTML = '<span>💡</span> Lösung anzeigen';
    }
    if (elSimCrisisSolutionText) {
      elSimCrisisSolutionText.innerHTML = renderDualLanguageText(
        highlightDosagesAndUnits(crisisObj.targetAction),
        highlightDosagesAndUnits(crisisObj.targetAction_tr)
      );
    }
    if (elSimCrisisKoText) {
      const koDE = (reg && reg.koCriteria && reg.koCriteria.failureReason) ? reg.koCriteria.failureReason : (parsed.pitfalls || 'Vitale Kontraindikationen beachten!');
      const koTR = (reg && reg.koCriteria && reg.koCriteria.failureReason_tr) ? reg.koCriteria.failureReason_tr : (parsed.pitfallsTR || 'Hayati kontrendikasyonlara dikkat edilmelidir!');
      elSimCrisisKoText.innerHTML = renderDualLanguageText(koDE, koTR);
    }

    // Update vital numbers to crisis state
    const v = crisisObj.vitals;
    if (v) {
      const setElemText = (id, txt) => {
        const el = document.getElementById(id);
        if (el) el.textContent = txt;
      };
      if (v.spo2) setElemText('vital-val-spo2', v.spo2);
      if (v.bp) setElemText('vital-val-bp', v.bp);
      if (v.map) setElemText('vital-val-map', `(MAP ${v.map})`);
      if (v.hr) setElemText('vital-val-hr', v.hr);
      if (v.rhythm) setElemText('vital-val-rhythm', v.rhythm);
      if (v.etco2) setElemText('vital-val-etco2', v.etco2);
    }

    const elMonDashboard = document.getElementById('clinical-monitor-dashboard');
    if (elMonDashboard) elMonDashboard.classList.add('vital-crisis-flash');

    toggleStep2(true); // Open vitals panel if closed
    if (playAudio) {
      playAudioTone(880, 'sine', 0.35); // Emergency alert beep
      speakText(crisisObj.prompt_de);
    }
  }

  if (elBtnSimTriggerCrisis) {
    elBtnSimTriggerCrisis.addEventListener('click', () => triggerCrisisComplication({ playAudio: false }));
  }

  if (elBtnSimSpeakCrisis) {
    elBtnSimSpeakCrisis.addEventListener('click', () => {
      filteredQuestions = getFilteredQuestions();
      const currentQ = filteredQuestions[state.currentIndex];
      if (!currentQ) return;
      const reg = (typeof MockExamSimulation !== 'undefined' && MockExamSimulation.getRegistry)
        ? MockExamSimulation.getRegistry(currentQ.id)
        : null;
      const promptDe = (reg && reg.crisis && reg.crisis.prompt_de) ? reg.crisis.prompt_de : parseOralExamCase(currentQ).examinerIntervention;
      if (promptDe) speakText(getCleanSpeechText(promptDe), elBtnSimSpeakCrisis);
    });
  }

  if (elBtnSimToggleCrisisSolution) {
    elBtnSimToggleCrisisSolution.addEventListener('click', () => {
      if (!elSimCrisisSolutionCard) return;
      const isHidden = (elSimCrisisSolutionCard.style.display === 'none');
      elSimCrisisSolutionCard.style.display = isHidden ? 'block' : 'none';
      if (elBtnSimToggleCrisisSolution) {
        elBtnSimToggleCrisisSolution.innerHTML = isHidden
          ? '<span>✕</span> Lösung verbergen'
          : '<span>💡</span> Lösung anzeigen';
      }
    });
  }

  if (elBtnAudioSpeakCrisisSolution) {
    elBtnAudioSpeakCrisisSolution.addEventListener('click', () => {
      filteredQuestions = getFilteredQuestions();
      const currentQ = filteredQuestions[state.currentIndex];
      if (!currentQ) return;
      const reg = (typeof MockExamSimulation !== 'undefined' && MockExamSimulation.getRegistry)
        ? MockExamSimulation.getRegistry(currentQ.id)
        : null;
      const targetActionDe = (reg && reg.crisis && reg.crisis.targetAction) ? reg.crisis.targetAction : parseOralExamCase(currentQ).examinerAnswer;
      if (targetActionDe) {
        speakText(getCleanSpeechText(targetActionDe), elBtnAudioSpeakCrisisSolution);
      }
    });
  }

  function toggleSimExaminerDrawer() {
    if (!elSimExaminerDrawer) return;
    const isHidden = (elSimExaminerDrawer.style.display === 'none' || !elSimExaminerDrawer.style.display);
    elSimExaminerDrawer.style.display = isHidden ? 'block' : 'none';
    if (elSimProfileBtnLabel) {
      elSimProfileBtnLabel.textContent = isHidden ? '✕ Profil schließen' : 'Prüfer-Profil';
    }
    const elPillTrigger = document.getElementById('examiner-pill-trigger');
    if (elPillTrigger) {
      elPillTrigger.classList.toggle('active', isHidden);
      const tag = elPillTrigger.querySelector('.examiner-pill-tag');
      if (tag) tag.textContent = isHidden ? '✕ Schließen' : 'Profil ℹ️';
    }
  }

  if (elBtnSimToggleExaminerProfile) {
    elBtnSimToggleExaminerProfile.addEventListener('click', toggleSimExaminerDrawer);
  }
  if (elSimExaminerAvatarBox) {
    elSimExaminerAvatarBox.addEventListener('click', toggleSimExaminerDrawer);
  }

  // 4-Phase Rhetoric Buttons with Bilingual Oral Sentence Starters
  const RHETORIC_PHASE_HINTS = {
    '1': {
      de: '🇩🇪 „Zusammenfassend handelt es sich um einen Hochrisikopatienten mit akuter Gefährdung durch Hypoxie und hämodynamische Instabilität.“',
      tr: '🇹🇷 „Özetle, hipoksi ve hemodinamik instabilite açısından akut hayati tehlike altında olan yüksek riskli bir hasta söz konusudur.“'
    },
    '2': {
      de: '🇩🇪 „Vor der Einleitung sichere ich zwei großlumige Zugänge, etabliere ein erweitertes Monitoring inklusive invasiver Blutdruckmessung und halte Notfallmedikamente bereit.“',
      tr: '🇹🇷 „İndüksiyondan önce iki geniş damar yolu açıyor, invaziv arteriyel basınç dahil genişletilmiş monitörizasyonu kuruyor ve acil ilaçları hazır bulunduruyorum.“'
    },
    '3': {
      de: '🇩🇪 „Nach suffizienter Präoxygenierung führe ich eine hämodynamisch stabile Narkoseeinleitung durch und sichere den Atemweg primär mittels Videolaryngoskopie.“',
      tr: '🇹🇷 „Yeterli preoksijenizasyonun ardından hemodinamik açıdan stabil bir anestezi indüksiyonu uyguluyor ve havayolunu öncelikle videolaringoskopi ile güvenceye alıyorum.“'
    },
    '4': {
      de: '🇩🇪 „Bei akuter Dekompensation arbeite ich strikt nach dem ABCDE-Schema, rufe sofort Hilfe (CRM) und therapiere kausal unter Vermeidung jeglicher K.O.-Kriterien.“',
      tr: '🇹🇷 „Akut dekompansasyon durumunda kesinlikle ABCDE algoritmasına göre hareket ediyor, derhal yardım çağırıyor (CRM) ve K.O. kriterlerinden kaçınarak nedensel tedaviyi uyguluyorum.“'
    }
  };
  const elRhetoricPhases = document.querySelectorAll('.sim-rhetoric-phase');
  elRhetoricPhases.forEach(btn => {
    btn.addEventListener('click', () => {
      elRhetoricPhases.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const phaseKey = btn.getAttribute('data-phase') || '1';
      const hint = RHETORIC_PHASE_HINTS[phaseKey] || RHETORIC_PHASE_HINTS['1'];
      const elHintDe = document.getElementById('sim-rhetoric-hint-de');
      const elHintTr = document.getElementById('sim-rhetoric-hint-tr');
      if (elHintDe) elHintDe.textContent = hint.de;
      if (elHintTr) elHintTr.textContent = hint.tr;
    });
  });

  // --- Medical EdTech Dialogue Parser & Clinical Synthesizer ---
  function parseOralExamCase(q) {
    const category = q.category || 'Allgemeine Anästhesie';
    const stem = q.stem_de || q.question_de || '';
    const answer = q.answer_de || q.explanation_de || (q.options ? q.options.map(o => o.text_de + ': ' + o.explanation_de).join('\n') : '');
    const answerTr = q.answer_tr || q.explanation_tr || (q.options ? q.options.map(o => o.text_tr + ': ' + o.explanation_tr).join('\n') : '');

    // 1. Context & Leitsymptom
    let clinicalContext = 'Klinischer ÄKNO-Falldialog';
    if (category.includes('Atemweg')) clinicalContext = 'Atemwegsmanagement & Narkoseeinleitung';
    else if (category.includes('Herz') || category.includes('Hämo')) clinicalContext = 'Kardiovaskuläres Notfallmanagement';
    else if (category.includes('Chemie') || category.includes('Elektrolyt')) clinicalContext = 'Klinische Chemie & Elektrolyt-Homöostase';
    else if (category.includes('Säure') || category.includes('Blutgase')) clinicalContext = 'Säure-Basen-Haushalt & Blutgase';
    else if (category.includes('Pharmakologie')) clinicalContext = 'Klinische Pharmakologie & Spezifische Antidote';
    else if (category.includes('Kinder') || category.includes('Pädiatrie')) clinicalContext = 'Pädiatrische Anästhesie & Notfälle';
    else if (category.includes('Regional')) clinicalContext = 'Ultraschallgestützte Regionalanästhesie';
    else if (category.includes('Notfall') || category.includes('Reanimation')) clinicalContext = 'Erweiterte Reanimation (ALS / ERC)';
    else if (category.includes('Intensiv') || category.includes('Sepsis')) clinicalContext = 'Intensivmedizin & Schocktherapie';
    else if (category.includes('Transfusion') || category.includes('Hämostase')) clinicalContext = 'Massivtransfusion & Gerinnungsmanagement';
    else if (category.includes('Palliativ') || category.includes('Ethik')) clinicalContext = 'Palliativmedizin & Ethische Entscheidungen';
    else if (category.includes('Geriatrie') || category.includes('Delir')) clinicalContext = 'Geriatrische Anästhesie & Delirmanagement';
    else if (category.includes('Bariatrie') || category.includes('Adipositas')) clinicalContext = 'Bariatrische Anästhesie & Adipositas';
    else if (category.includes('Schrittmacher') || category.includes('ICD')) clinicalContext = 'Kardiale Implantate (Schrittmacher / ICD)';
    else if (category.includes('Weaning')) clinicalContext = 'Respiratorentwöhnung (Weaning) & Tracheotomie';
    else if (category.includes('Schmerz') || category.includes('CRPS')) clinicalContext = 'Spezielle Schmerztherapie & Chronischer Schmerz';
    else if (category.includes('Hirntod')) clinicalContext = 'Irreversibler Hirnfunktionsausfall (IHA)';

    // 2. Realistic Vitals & BGA Panel tailored to topic
    const vitals = getRealisticVitalsForCase(category, stem, answer);

    // 3. Examiner Steering / Follow-up challenge & Full Clinical Model Solution
    let examinerIntervention = '';
    let examinerInterventionTR = '';
    let examinerAnswer = '';
    let examinerAnswerTR = '';

    // Check 1: Authentic ÄKNO Düsseldorf Protocol Registry (MockExamSimulation)
    const reg = (typeof MockExamSimulation !== 'undefined' && MockExamSimulation.getRegistry)
      ? MockExamSimulation.getRegistry(q.id)
      : null;

    if (reg && reg.crisis) {
      examinerIntervention = reg.crisis.prompt_de;
      examinerInterventionTR = reg.crisis.prompt_tr || (q.stem_tr ? `Jüri müdahale ediyor: ${q.stem_tr}` : 'Jüri vakaya aniden müdahale ediyor ve acil çözüm bekliyor.');
      examinerAnswer = reg.crisis.targetAction;
      examinerAnswerTR = reg.crisis.targetAction_tr || (q.answer_tr || examinerAnswer);
      if (reg.koCriteria && reg.koCriteria.failureReason) {
        examinerAnswer += `\n\n⚠️ K.O.-Kriterium / Prüfungsfalle:\n${reg.koCriteria.failureReason}`;
        const koTR = reg.koCriteria.failureReason_tr || 'Bu ölümcül tuzağa düşülmemeli ve kılavuz basamakları sırasıyla uygulanmalıdır.';
        examinerAnswerTR += `\n\n⚠️ K.O. Kriteri / Sınav Tuzağı:\n${koTR}`;
      }
    } else if (q.examiner_intervention && q.examiner_answer) {
      examinerIntervention = q.examiner_intervention;
      examinerInterventionTR = q.examiner_intervention_tr || (q.stem_tr ? `Jüri müdahalesi: ${q.stem_tr}` : 'Jüri vaka seyrini acil bir komplikasyonla yönlendiriyor.');
      examinerAnswer = q.examiner_answer;
      examinerAnswerTR = q.examiner_answer_tr || (q.answer_tr || examinerAnswer);
    } else {
      // Check 2: Clean subquestion from textbook answer if present
      const subqRegex = /(?:^|[.!?\n])\s*([A-ZÄÖÜ][^.!?\n•–—]{8,85}\?)\s*([\s\S]+)$/;
      const match = answer.match(subqRegex);
      if (match && match[1].length > 15 && match[2].trim().length > 35 && !match[1].includes('•') && !match[1].includes('–')) {
        examinerIntervention = `Der Prüfer hakt gezielt nach: "${match[1].trim()}"`;
        examinerAnswer = match[2].trim();
        const matchTR = answerTr ? answerTr.match(subqRegex) : null;
        if (matchTR && matchTR[1]) {
          examinerInterventionTR = `Jüri özellikle sorguluyor: "${matchTR[1].trim()}"`;
          examinerAnswerTR = matchTR[2].trim();
        } else {
          examinerInterventionTR = `Jüri özellikle sorguluyor: "${match[1].trim()}"`;
          examinerAnswerTR = answerTr ? answerTr.trim() : examinerAnswer;
        }
      } else {
        // Check 3: Domain-specific dynamic clinical complication & model answer
        const dynamicEntry = getDynamicExaminerCase(category, stem, q);
        examinerIntervention = dynamicEntry.question_de;
        examinerInterventionTR = dynamicEntry.question_tr;
        examinerAnswer = dynamicEntry.answer_de;
        examinerAnswerTR = dynamicEntry.answer_tr;
      }
    }

    // 4. Three High-Impact Model Answer Micro-Cards + Examiner Solution
    const verbalFramework = generateVerbalFramework(category, stem, answer);
    const verbalFrameworkTR = generateVerbalFrameworkTR(category, stem, answer);
    const checklist = generateChecklist(category, stem, answer, q.options);
    const checklistTR = generateChecklistTR(category, stem, answerTr, q.options);
    const pitfalls = generatePitfalls(category, stem, answer);
    const pitfallsTR = generatePitfallsTR(category, stem, answer);

    // 5. Clinical Findings & Vitals Interpretation (Schritt 2)
    const vitalsInterpretation = generateVitalsInterpretation(category, stem, answer, vitals, q);

    return {
      clinicalContext,
      stem,
      vitals,
      vitalsInterpretationDE: vitalsInterpretation.de,
      vitalsInterpretationTR: vitalsInterpretation.tr,
      examinerIntervention,
      examinerInterventionTR,
      examinerAnswer,
      examinerAnswerTR,
      verbalFramework,
      verbalFrameworkTR,
      checklist,
      checklistTR,
      pitfalls,
      pitfallsTR,
      fullTextDE: answer,
      fullTextTR: answerTr
    };
  }

  function getExaminerProfileForCase(q) {
    if (!q) return null;
    if (typeof MockExamSimulation !== 'undefined' && MockExamSimulation.getRegistry) {
      const reg = MockExamSimulation.getRegistry(q.id);
      if (reg && reg.examiner) return reg.examiner;
    }
    if (q.examiner_profile) return q.examiner_profile;
    const text = ((q.stem_de || '') + ' ' + (q.question_de || '') + ' ' + (q.answer_de || '') + ' ' + (q.source_book || '') + ' ' + (q.category || '')).toLowerCase();

    if (text.includes('aortenklappen') || text.includes('einlungenventilation') || text.includes('dlt') || text.includes('annecke') || text.includes('doppellumentubus')) {
      return {
        name: 'Prof. Dr. med. Thorsten Annecke',
        hospital: 'Direktor Klinikum Leverkusen / ehem. UK Köln · ÄKNO Prüfungsvorsitzender',
        focus: 'Aortenklappenstenose (keine SPA!), Einlungenventilation & 5-Stufen-Hypoxämie-Algorithmus, DGAI-Atemwegs-Stufen',
        focus_tr: 'Aort kapak darlığı (kesinlikle SPA yok!), Tek akciğer ventilasyonu & 5 basamaklı hipoksemi algoritması, DGAI havayolu basamakları',
        trap: 'Vorschlag einer Spinalanästhesie bei Aortenklappenstenose oder Hektik ohne Fiberoptik bei DLT-Fehllage',
        trap_tr: 'Aort darlığında spinal anestezi önermek veya DLT tüp kaymasında fiberoptiksiz paniklemek',
        keywords: 'SVR hochhalten, Noradrenalin/Phenylephrin, Arterie VOR Einleitung, 100% FiO₂ → CPAP kollabierte Lunge',
        keywords_tr: "SVR'yi yüksek tut, Noradrenalin/Fenilefrin, İndüksiyondan ÖNCE arter, %100 FiO2 -> Kollabe akciğere CPAP"
      };
    } else if (text.includes('sugammadex') || text.includes('relaxometrie') || text.includes('tof') || text.includes('hohn') || text.includes('aufwachraum') || text.includes('rocuronium')) {
      return {
        name: 'Prof. Dr. med. Andreas Hohn',
        hospital: 'Chefarzt Ev. Krankenhaus Köln-Kalk / ehem. UK Köln · ÄKNO Fachprüfer',
        focus: 'Quantitative Relaxometrie (TOF-Ratio ≥ 0.9), Sugammadex-Dosierungen (2 vs. 4 vs. 16 mg/kg), ZAS vs. Überhang',
        focus_tr: 'Kantitatif Relaksometri (TOF oranı >= 0.9), Sugammadeks dozları (2 vs 4 vs 16 mg/kg), ZAS vs Kas gevşetici kalıntısı',
        trap: 'Extubation ohne Relaxometrie-Nachweis oder Verwechslung von NPPE mit Muskelrelaxanzien-Überhang',
        trap_tr: 'Relaksometri kanıtı olmadan ekstübe etmek veya NPPE ile gevşetici kalıntısını karıştırmak',
        keywords: 'TOF-Ratio ≥ 0.9, Sugammadex 16 mg/kg Notfall-Rescue, Posttetanic Count (PTC), Physostigmin bei ZAS',
        keywords_tr: "TOF oranı >= 0.9, Sugammadeks 16 mg/kg acil kurtarma, Posttetanik sayım (PTC), ZAS'ta Fizostigmin"
      };
    } else if (text.includes('kienbaum') || text.includes('polytrauma') || text.includes('rotem') || text.includes('schädel-hirn') || text.includes('massivtransfusion') || text.includes('tee') || text.includes('picco') || text.includes('blutung') || text.includes('gerinnung')) {
      return {
        name: 'Prof. Dr. med. Peter Kienbaum',
        hospital: 'Direktor der Klinik für Anästhesiologie, Universitätsklinikum Düsseldorf (UKD)',
        focus: 'Hämodynamik & PiCCO/TEE, Schockraum-Algorithmus, Ziel-CPP ≥ 60–70 mmHg bei SHT, ROTEM-gezielte Gerinnung',
        focus_tr: 'Hemodinami & PiCCO/TEE, Şok odası algoritması, SHT\'de hedef CPP >= 60-70 mmHg, ROTEM kılavuzluğunda hemostaz',
        trap: 'Permissive Hypotonie bei Schädel-Hirn-Trauma (absolutes K.O.-Kriterium!) oder ungezielte FFP-Gabe ohne ROTEM',
        trap_tr: 'Kafa travmasında permissif hipotansiyon uygulamak (kesin K.O. kriteri!) veya ROTEM\'siz körlemesine FFP vermek',
        keywords: 'CPP = MAP - ICP, kein PEEP-Überdruck bei Spannungspneu, Fibrinogen bei FIBTEM A10 < 10 mm, TXA vor 3h',
        keywords_tr: "CPP = MAP - ICP, Tansiyon pnömotoraksta PEEP'ten kaçın, FIBTEM A10 < 10 mm ise Fibrinojen, İlk 3 saatte TXA"
      };
    } else if (text.includes('wappler') || text.includes('maligne hyperthermie') || text.includes('dantrolen') || text.includes('last') || text.includes('intralipid') || text.includes('lokalanästhetika')) {
      return {
        name: 'Prof. Dr. med. Frank Wappler',
        hospital: 'Kliniken der Stadt Köln / Universität Witten/Herdecke · Nationales MH-Referenzzentrum',
        focus: 'Maligne Hyperthermie (EtCO₂-Anstieg, Dantrolen 2.5 mg/kg), Lokalanästhetika-Intoxikation (Intralipid 20%)',
        focus_tr: 'Malign Hipertermi (EtCO2 fırlaması, Dantrolen 2.5 mg/kg), Lokal Anestezik Sistemik Toksisitesi (İntralipid %20)',
        trap: 'Kalziumantagonisten bei V.a. MH oder Vasopressin/Lidocain bei LAST (sofortiges Durchfallen!)',
        trap_tr: 'Malign hipertermide kalsiyum kanal blokeri veya LAST\'ta Vazopressin/Lidokain vermek (anında sınavdan kalma!)',
        keywords: 'Trigger STOP, 100% O₂ High Flow, Dantrolen 2.5 mg/kg i.v., Intralipid 1.5 ml/kg Bolus, Kühlung bis 38.5°C',
        keywords_tr: "Tetikleyiciyi DERHAL KES, %100 O2 High Flow, Dantrolen 2.5 mg/kg i.v., İntralipid 1.5 ml/kg bolus, 38.5°C'ye soğutma"
      };
    } else if (text.includes('sectio') || text.includes('eklampsie') || text.includes('hellp') || text.includes('schwanger') || text.includes('geburt') || text.includes('partus') || text.includes('pph')) {
      return {
        name: 'ÄKNO Spezialkommission Geburtshilfe (Düsseldorf)',
        hospital: 'Ärztekammer Nordrhein (Düsseldorf) · Fachprüfer für Notfallsektio & Risikoschwangerschaft',
        focus: 'Notsectio EEZ ≤ 20 min, Linksseitenkippung 15–30°, Magnesiumsulfat 4–6 g, PPH-Stufenkonzept',
        focus_tr: 'Acil sezaryen EEZ <= 20 dk, Sol yan eğim 15-30°, Magnezyum sülfat 4-6 g, Postpartum kanama basamakları',
        trap: 'Vergessen der Linksseitenkippung (Vena-cava-Kompression) oder Spinalanästhesie bei Thrombozytopenie < 50.000/µl',
        trap_tr: 'Sol yan eğimi unutmak (Vena kava basısı) veya Trombosit < 50.000/µl iken spinal anestezi yapmak',
        keywords: '15–30° Linksseitenkippung, RSI mit Krikoiddruck (Sellick), Oxytocin/Sulproston, Magnesiumsulfat',
        keywords_tr: '15-30° Sol yan eğim, Sellick manevrasıyla RSI, Oksitosin/Sulproston, Magnezyum sülfat'
      };
    } else if (text.includes('pädiatr') || text.includes('kind') || text.includes('säugling') || text.includes('neonat') || text.includes('laryngospasmus')) {
      return {
        name: 'ÄKNO Pädiatrie- & Notfallkommission (Düsseldorf)',
        hospital: 'Universitätsklinikum Düsseldorf (UKD) · Sektion Pädiatrische Anästhesiologie',
        focus: 'Kindlicher Atemweg, Larson-Punkt bei Laryngospasmus, Tubusberechnung (Alter/4 + 3.5 mit Cuff), Bradykardie-Therapie',
        focus_tr: 'Çocuk havayolu anatomisi, Laringospazmda Larson noktası, Kaf\'lı tüp hesabı (Yaş/4 + 3.5), Bradikardi tedavisi',
        trap: 'Hypoxie-bedingte Bradykardie ignorieren oder blinde Überdruckbeatmung bei Fremdkörperaspiration',
        trap_tr: 'Hipoksiye bağlı gelişen bradikardiyi görmezden gelmek veya yabancı cisim aspirasyonunda kör basınca zorlamak',
        keywords: 'Tubus ID = Alter/4 + 3.5, Larson-Handgriff, 100% O₂ CPAP, Atropin 0.02 mg/kg, Hypoxie sofort beheben',
        keywords_tr: 'Tüp ID = Yaş/4 + 3.5, Larson manevrası, %100 O2 CPAP, Atropin 0.02 mg/kg, Hipoksiyi derhal çöz'
      };
    } else if (text.includes('elektrolyt') || text.includes('hyponatriämie') || text.includes('hyperkaliämie') || text.includes('säure-basen') || text.includes('bga') || text.includes('blutgas') || text.includes('natrium') || text.includes('kalium') || text.includes('osmolar') || text.includes('kalzium') || text.includes('chemie')) {
      return {
        name: 'Prof. Dr. med. Thorsten Annecke',
        hospital: 'Klinikum Leverkusen / ÄKNO Prüfungsvorsitzender · Intensiv- & Stoffwechselmonitoring',
        focus: 'Hyponatriämie & ODS-Prävention (max. 8–10 mmol/l/24h), Hyperkaliämie-Notfallstufen (Kalzium, Glukose-Insulin, Dialyse), BGA-Interpretation',
        focus_tr: 'Hiponatremi & Osmotik Demyelinizasyon önleme (maks. 8-10 mmol/l/24sa), Hiperkalemi acil basamakları (Kalsiyum, Glukoz-İnsülin, Diyaliz), BGA analizi',
        trap: 'Zu rascher Natriumausgleich (> 10 mmol/l/24h -> Pontine Myelinolyse) oder Kalziumgabe bei Digitalis-Intoxikation',
        trap_tr: 'Çok hızlı sodyum düzeltilmesi (> 10 mmol/l/24sa -> Santral Pontin Miyelinoliz) veya digital intoksikasyonunda kalsiyum vermek',
        keywords: 'NaCl 3% hyperton, max. 8–10 mmol/l/24h, Kalziumglukonat 10%, Glukose 20% + Alt-Insulin, Salbutamol, Stewart-Konzept',
        keywords_tr: 'Hipertonik %3 NaCl, maks. 8-10 mmol/l/24sa, %10 Kalsiyum glukonat, %20 Glukoz + Regüler İnsülin, Salbutamol, Stewart yaklaşımı'
      };
    } else if (text.includes('sepsis') || text.includes('intensiv') || text.includes('ards') || text.includes('schock') || text.includes('noradrenalin') || text.includes('vasopressor')) {
      return {
        name: 'ÄKNO Intensivkommission (DIVI / UK Düsseldorf)',
        hospital: 'Universitätsklinikum Düsseldorf / Klinikum Leverkusen · Operative Intensivmedizin',
        focus: 'Surviving Sepsis Campaign 1-Hour-Bundle, Laktat-Clearance, differenzierte Katecholamintherapie (MAP ≥ 65 mmHg), ARDS-Netzwerk',
        focus_tr: 'Surviving Sepsis 1 Saat Paketi, Laktat klirensi, hedefe yönelik vazopressör titrasyonu (MAP >= 65 mmHg), ARDS koruyucu ventilasyon',
        trap: 'Verzögerte Antibiosegabe (> 1h nach Sepsis-Erkennung) oder exzessive Hypervolämie bei septischer Kardiomyopathie',
        trap_tr: 'Antibiyotik uygulamasının gecikmesi (> 1 saat) veya septik kardiyomiyopatide kontrolsüz aşırı sıvı yüklemesi',
        keywords: '1-Hour-Bundle, Blutkulturen VOR Antibiotika, Noradrenalin Ziel-MAP ≥ 65, Vasopressin als Second-Line, Hydrocortison',
        keywords_tr: '1 Saat Paketi, Antibiyotikten ÖNCE kan kültürü, Noradrenalin hedef MAP >= 65, İkinci basamak Vazopressin, Hidrokortizon'
      };
    } else if (text.includes('regional') || text.includes('spinal') || text.includes('peridural') || text.includes('pda') || text.includes('plexus') || text.includes('block') || text.includes('schmerz')) {
      return {
        name: 'DGAI / ÄKNO Kommission Regionalanästhesie',
        hospital: 'Ärztekammer Nordrhein (Düsseldorf) · Sektion Regionalanästhesie & Akutschmerz',
        focus: 'Ultraschallgezielte Regionalanästhesie, DGAI-Empfehlungen zur Rückenmarknahen Regionalanästhesie unter Antikoagulation, LAST-Rescue',
        focus_tr: 'Ultrason kılavuzluğunda bölgesel anestezi, Antikoagülan kullanan hastada santral blok kılavuzları, LAST kurtarma protokolü',
        trap: 'Rückenmarksnahe Punktion ohne Abwarten der gerinnungshemmenden Zeitintervalle oder fehlende Aspiration vor LA-Injektion',
        trap_tr: 'Antikoagülan ilaçların güvenlik aralıkları beklenmeden santral blok yapmak veya enjeksiyondan önce aspirasyon yapmamak',
        keywords: 'Ultraschall-Visualisierung, Fraktionierte Injektion mit Aspiration, Zeitabstände NMH/DOAK, Intralipid 20% griffbereit',
        keywords_tr: 'Ultrason görselleştirmesi, Aspirasyon ile fraksiyone enjeksiyon, DMAH/DOAK bekleme süreleri, %20 İntralipid el altında'
      };
    } else if (text.includes('atemweg') || text.includes('intubation') || text.includes('cormack') || text.includes('koniotomie') || text.includes('videolaryngoskop') || text.includes('beatmung')) {
      return {
        name: 'Prof. Dr. med. Thorsten Annecke & Prof. Dr. med. Andreas Hohn',
        hospital: 'DGAI Kommission Atemwegsmanagement / ÄKNO Düsseldorf',
        focus: 'DGAI-Stufenplan schwieriger Atemweg, Videolaryngoskopie als Primärverfahren, eFONA / Skalpell-Koniotomie bei CICO',
        focus_tr: 'DGAI zor havayolu basamaklı planı, Birinci seçenek olarak videolaringoskopi, CICO durumunda skalpel koniyotomi (eFONA)',
        trap: 'Mehr als 3 Intubationsversuche ohne Planwechsel oder Zögern bei eFONA im Can-not-intubate-can-not-oxygenate-Szenario',
        trap_tr: 'Plan değiştirmeden 3\'ten fazla başarısız entübasyon denemesi veya CICO durumunda koniyotomide tereddüt etmek',
        keywords: 'DGAI-Stufenplan, Videolaryngoskopie, Larynxmaske Plan B, eFONA Skalpell-Bougie-Tubus Plan D, 100% O₂',
        keywords_tr: 'DGAI basamaklı planı, Videolaringoskopi, Plan B Laringeal Maske, Plan D Skalpel-buji-tüp eFONA, %100 O2'
      };
    } else if (text.includes('palliativ') || text.includes('therapiebegrenz') || text.includes('patientenverfügung') || text.includes('rasselatmung') || text.includes('sterbeprozess')) {
      return {
        name: 'DGAI / BDA Kommission Palliativmedizin & Ethik',
        hospital: 'Ärztekammer Nordrhein (Düsseldorf) · Sektion Ethik & Therapiezieländerung',
        focus: 'Therapiezieländerung nach BÄK-Grundsätzen, Patientenverfügung (§ 1901a BGB), Symptomkontrolle mit Morphin & Midazolam, Verbot aktiver Sterbehilfe',
        focus_tr: 'BÄK ilkelerine göre tedavi hedefi değişimi, Hasta vasiyeti (§ 1901a BGB), Morfin ve Midazolam ile semptom kontrolü, Aktif ötenazi yasağı',
        trap: 'Verwechslung von passiver Sterbehilfe mit aktiver Tötung (§ 216 StGB) oder Vorenthaltung von Opioiden bei Erstickungsnot',
        trap_tr: 'Pasif ötenazi/tedaviyi kesme ile aktif öldürmeyi karıştırmak veya boğulan hastaya solunumu baskılar diye morfin vermemek',
        keywords: 'BÄK-Grundsätze, Therapiezieländerung, Morphin Perfusor, Midazolam, Butylscopolamin bei Rasselatmung, § 1901a BGB',
        keywords_tr: 'BÄK ilkeleri, Tedavi hedefi değişimi, Morfin perfüzörü, Midazolam, Hırıltıda Butilskopolamin, § 1901a BGB'
      };
    } else if (text.includes('delir') || text.includes('geriatri') || text.includes('cam-icu') || text.includes('frailty') || text.includes('schenkelhals')) {
      return {
        name: 'DGAI / DGG Sektion Geriatrische Anästhesie & Delir',
        hospital: 'Klinikum Leverkusen / UK Düsseldorf · Altersmedizinische Kommission',
        focus: 'Postoperatives Delir (CAM/CAM-ICU), Hypoaktives Delir (hohe Letalität!), Vermeidung von Benzodiazepinen, PENG-Block bei Schenkelhalsfraktur',
        focus_tr: 'Postoperatif deliryum (CAM/CAM-ICU), Hipoaktif deliryum (yüksek mortalite!), Benzodiyazepinlerden kaçınma, Kalça kırığında PENG bloğu',
        trap: 'Verabreichung von Benzodiazepinen beim Delir (K.O.-Kriterium!) oder Übersehen des hypoaktiven Delirs',
        trap_tr: 'Deliryumda benzodiyazepin vermek (kesin K.O. kriteri!) veya sessiz hipoaktif deliryumu gözden kaçırmak',
        keywords: 'CAM-ICU, Hypoaktives Delir, Benzodiazepin-Verbot, Haloperidol/Dexmedetomidin, PENG-Block, MAP ≥ 65 mmHg',
        keywords_tr: 'CAM-ICU, Hipoaktif deliryum, Benzodiyazepin yasağı, Haloperidol/Deksmedetomidin, PENG bloğu, MAP >= 65 mmHg'
      };
    } else if (text.includes('schrittmacher') || text.includes('icd') || text.includes('magnetauflage') || text.includes('kauter')) {
      return {
        name: 'DGAI / DGK Arbeitsgruppe Perioperative Schrittmacher- & ICD-Therapie',
        hospital: 'Universitätsklinikum Düsseldorf (UKD) · Rhythmologie & Kardiotechnik',
        focus: 'Elektromagnetische Interferenz (EMI), Magnetauflage (PM: VOO/DOO vs. ICD: Schock-Deaktivierung), externe Defibrillator-Pads vor Einleitung',
        focus_tr: 'Elektromanyetik girişim (EMI), Mıknatıs etkisi (PM: VOO/DOO asenkron vs. ICD: Şok iptali), indüksiyondan önce harici defibrilatör pedleri',
        trap: 'Annahme, eine Magnetauflage schalte einen ICD in den VOO-Modus (K.O.-Fehler!) oder Fehlen externer Defi-Pads',
        trap_tr: 'Mıknatısın ICD\'yi VOO moduna geçirdiğini sanmak (K.O. hatası!) veya masada harici defibrilatör pedlerinin olmaması',
        keywords: 'Magnetauflage ICD (nur Schock AUS!), VOO-Reprogrammierung bei Abhängigkeit, externe Defi-Pads VOR Einleitung, bipolare Diathermie',
        keywords_tr: 'ICD mıknatıs (sadece şok KAPALI!), Pace bağımlısında VOO ayarı, İndüksiyondan ÖNCE harici pedler, bipolar koter'
      };
    } else if (text.includes('bariatr') || text.includes('adipositas') || text.includes('ramped') || text.includes('magergewicht') || text.includes('idealgewicht')) {
      return {
        name: 'DGAI / CAAD Arbeitskreis Bariatrische Anästhesie',
        hospital: 'Adipositas-Zentrum NRW · Klinikum Leverkusen / UK Köln',
        focus: 'Ramped Position (Ear-to-Sternal-Notch), Rocuronium nach IBW, Sugammadex nach TBW, Lungenprotektive Beatmung nach IBW mit PEEP 10–14 cmH2O',
        focus_tr: 'Ramped pozisyonu (Kulak-sternum hattı), İdeal kiloya göre Roküronyum, Gerçek kiloya göre Sugammadeks, İdeal kiloya göre koruyucu ventilasyon ve yüksek PEEP',
        trap: 'Rocuronium oder Tidalvolumen nach Ist-Gewicht dosieren (massive Überdosierung & Barotrauma!)',
        trap_tr: 'Roküronyum veya tidal volümü gerçek kiloya göre hesaplamak (ağır aşırı doz & barotravma!)',
        keywords: 'Ramped Position, TBW vs. IBW vs. LBW, Rocuronium nach IBW, Sugammadex nach TBW, Vt 6–8 ml/kg IBW, PEEP 10–14',
        keywords_tr: 'Ramped pozisyonu, TBW vs IBW vs LBW, İdeal kiloya Roküronyum, Gerçek kiloya Sugammadeks, Vt 6-8 ml/kg IBW, PEEP 10-14'
      };
    } else if (text.includes('weaning') || text.includes('tracheotomie') || text.includes('sbt') || text.includes('rsbi') || text.includes('yang-tobin')) {
      return {
        name: 'DGAI / DIVI Sektion Respiratorisches Versagen & Weaning',
        hospital: 'Universitätsklinikum Düsseldorf · Operative Intensivmedizin',
        focus: 'Spontaneous Breathing Trial (SBT), Yang-Tobin-Index (RSBI < 105), Perkutane Dilatationstracheotomie (PDT nach Ciaglia), Kriterien & Kontraindikationen',
        focus_tr: 'Spontan solunum denemesi (SBT), Yang-Tobin indeksi (RSBI < 105), Perkütan dilatasyonel trakeostomi (Ciaglia), Kriterler ve kontrendikasyonlar',
        trap: 'Extubation trotz RSBI > 105 oder PDT bei Thrombozytopenie < 50.000/µl ohne Abklärung',
        trap_tr: 'RSBI > 105 iken hastayı ekstübe etmek veya Trombosit < 50.000/µL iken perkütan trakeostomiye girişmek',
        keywords: 'SBT 30 min, RSBI = f / Vt (Ziel < 105), Abbruchkriterien, PDT nach Ciaglia, Tracheotomie nach 10–14 Tagen',
        keywords_tr: 'SBT 30 dk, RSBI = solunum sayısı / Vt (Hedef < 105), Sonlandırma kriterleri, Ciaglia PDT, 10-14 günde trakeostomi'
      };
    } else if (text.includes('crps') || text.includes('tumorschmerz') || text.includes('allodynie') || text.includes('budapest') || text.includes('hyperalgesie')) {
      return {
        name: 'DGAI / DGS Sektion Spezielle Schmerztherapie & Palliativmedizin',
        hospital: 'Schmerzklinik Düsseldorf · ÄKNO Weiterbildungskommission',
        focus: 'CRPS-Diagnostik nach Budapest-Kriterien, Allodynie vs. Hyperalgesie, WHO-Stufenschema Stufe III bei Tumorschmerz, obligate Laxantien-Prophylaxe ab Tag 1',
        focus_tr: 'Budapeşte kriterlerine göre CRPS tanısı, Allodini vs Hiperaljezi, Kanser ağrısında doğrudan WHO 3. basamak, 1. günden itibaren zorunlu laksatif profilaksisi',
        trap: 'Erneute Gipsruhigstellung bei CRPS (K.O.-Kriterium!) oder Verordnung von Opioiden ohne Laxans (Ileusgefahr!)',
        trap_tr: 'CRPS hastasını tekrar alçıya almak (kesin K.O. kriteri!) veya opioid verirken laksatif yazmamak (ileus riski!)',
        keywords: 'Budapest-Kriterien, Allodynie, keine Ruhigstellung!, Pregabalin, Stellatumblockade, WHO Stufe III, Macrogol ab Tag 1, transmukosales Fentanyl',
        keywords_tr: 'Budapeşte kriterleri, Allodini, immobilizasyon yasak!, Pregabalin, Stellat blokajı, WHO 3. basamak, 1. günden Makrogol, transmukozal Fentanil'
      };
    } else if (text.includes('hirntod') || text.includes('hirnfunktionsausfall') || text.includes('apnoe-test') || text.includes('bäk-richtlinie')) {
      return {
        name: 'BÄK / DGAI Kommission Irreversibler Hirnfunktionsausfall (IHA)',
        hospital: 'Neurologisch-Neurochirurgische Intensivmedizin · UK Düsseldorf',
        focus: 'BÄK-Richtlinie zum Nachweis des IHA, Ausschluss reversibler Ursachen (Hypothermie < 35°C, Sedativa, Schock), Apnoe-Test (pCO2 ≥ 60 mmHg), 2 unabhängige Fachärzte',
        focus_tr: 'BÄK beyin ölümü kılavuzu, Geri döndürülebilir nedenlerin dışlanması (Hipotermi < 35°C, sedatifler, şok), Apne testi (PaCO2 >= 60 mmHg), 2 bağımsız uzman hekim',
        trap: 'Apnoe-Test ohne Voroxygenierung oder bei Hypothermie < 35°C, Durchführung durch Transplantationsmediziner',
        trap_tr: 'Preoksijenizasyonsuz veya vücut sıcaklığı < 35°C iken apne testi yapmak, nakil ekibindeki hekime muayene yaptırmak',
        keywords: 'BÄK-Richtlinie, Hirnstammreflexe, Apnoe-Test pCO2 ≥ 60 mmHg, Kerntemperatur ≥ 35°C, 2 unabhängige Fachärzte (1 Neurologe/Neurochirurg)',
        keywords_tr: 'BÄK kılavuzu, Beyin sapı refleksleri, Apne testi PaCO2 >= 60 mmHg, İç sıcaklık >= 35°C, 2 bağımsız uzman hekim (1 nörolog/beyin cerrahı)'
      };
    } else if (q.is_dus_protocol || (q.source_book && q.source_book.includes('Düsseldorf'))) {
      return {
        name: 'ÄKNO Prüfungskommission Düsseldorf',
        hospital: 'Haus der Ärzteschaft, Tersteegenstr. 9, 40474 Düsseldorf',
        focus: 'Strukturierte Priorisierung nach ABCDE, Patientensicherheit vor Detailwissen, klare Ansagen',
        focus_tr: 'ABCDE\'ye göre yapılandırılmış önceliklendirme, Ayrıntılı teoriden önce hasta güvenliği, Net komutlar',
        trap: 'Zögern bei Reanimation oder Atemwegsnotfall, unstrukturiertes Aufzählen von Medikamenten',
        trap_tr: 'Resüsitasyon veya havayolu acilinde tereddüt etmek, ilaçları plansızca sıralamak',
        keywords: 'ABCDE-Schema, klare Team-Anweisungen, zeitnahe Kausaltherapie, Vermeidung von K.O.-Kriterien',
        keywords_tr: 'ABCDE algoritması, net ekip talimatları, zamanında nedensel tedavi, K.O. kriterlerinden kaçınma'
      };
    }

    // Universal Authentic ÄKNO Düsseldorf Board Profile Fallback
    return {
      name: 'Prof. Dr. med. Thorsten Annecke / Prof. Dr. med. Peter Kienbaum',
      hospital: 'ÄKNO Prüfungskommission Düsseldorf · Haus der Ärzteschaft, Tersteegenstr. 9',
      focus: 'Strukturierte Priorisierung nach ABCDE, Patientensicherheit vor Detailwissen, evidenzbasierte DGAI/ESAIC-Leitlinien & klare Team-Kommunikation',
      focus_tr: 'ABCDE\'ye göre yapılandırılmış önceliklendirme, Teorik ayrıntıdan önce hasta güvenliği, Kanıta dayalı DGAI/ESAIC kılavuzları & net ekip komutları',
      trap: 'Zögern bei vitaler Bedrohung, unstrukturiertes Aufzählen von Medikamenten ohne Indikation, Missachten von K.O.-Kriterien',
      trap_tr: 'Hayati tehlikede tereddüt etmek, endikasyonsuz ilaç sıralamak, K.O. kriterlerine (kontrendikasyonlara) dikkat etmemek',
      keywords: 'ABCDE-Schema, Vitalfunktionen sichern, zielgerichtete Kausaltherapie, K.O.-Kriterien vermeiden, Team-Ressource-Management (CRM)',
      keywords_tr: 'ABCDE algoritması, Hayati fonksiyonları güvenceye alma, Hedefe yönelik nedensel tedavi, K.O. kriterlerinden kaçınma, CRM iletişimi'
    };
  }

  function getRealisticVitalsForCase(category, stem, answer) {
    const text = ((stem || '') + ' ' + (answer || '') + ' ' + (category || '')).toLowerCase();

    // Deterministic pseudo-random seed based on text content to guarantee unique, realistic vitals per case
    let seed = 0;
    const sample = (stem || '') + (answer || '').slice(0, 40);
    for (let i = 0; i < sample.length; i++) {
      seed = ((seed << 5) - seed + sample.charCodeAt(i)) | 0;
    }
    const pseudoRand = (mod, offset = 0) => (Math.abs(seed) % mod) + offset;

    // Specific Pathologies with Authentic Clinical BGA & Monitor Profiles
    if (text.includes('turp') || text.includes('transurethral') || text.includes('verdünnung') || text.includes('glycin')) {
      const naVal = 110 + pseudoRand(5);
      const hbVal = (7.8 + (pseudoRand(8) / 10)).toFixed(1).replace('.', ',');
      return {
        spo2: (93 + pseudoRand(3)) + '%', bp: (170 + pseudoRand(18)) + '/' + (100 + pseudoRand(10)),
        map: (122 + pseudoRand(12)) + ' mmHg', hr: (44 + pseudoRand(6)) + ' /min', rhythm: 'Sinusbradykardie',
        etco2: (34 + pseudoRand(4)) + ' mmHg', vent: 'Pmax 24 mbar', temp: '36,1 °C',
        ph: (7.31 + (pseudoRand(3) / 100)).toFixed(2).replace('.', ','), po2: (80 + pseudoRand(6)) + ' mmHg',
        pco2: (35 + pseudoRand(3)) + ' mmHg', hco3: (18 + pseudoRand(3)) + ' mmol/l', be: (-4.5 - (pseudoRand(15) / 10)).toFixed(1).replace('.', ',') + ' mmol/l',
        lactate: (1.8 + (pseudoRand(6) / 10)).toFixed(1).replace('.', ',') + ' mmol/l',
        k: (3.1 + (pseudoRand(4) / 10)).toFixed(1).replace('.', ',') + ' mmol/l', na: naVal + ' mmol/l',
        ca: '1,12 mmol/l', hb: hbVal + ' g/dl',
        notes: `Notfall-BGA: Verdünnungshyponatriämie (Na ${naVal} mmol/l) mit Hypervolämie und Bradykardie. V.a. akutes TURP-Syndrom!`,
        notes_tr: `Acil Kan Gazı: Seyrelme hiponatremisi (Na ${naVal} mmol/l), hipervolemi ve bradikardi. Akut TURP sendromu şüphesi!`
      };
    }

    if (text.includes('sepsis') || text.includes('septisch') || text.includes('laktatazidose')) {
      const lacVal = (5.5 + (pseudoRand(35) / 10)).toFixed(1).replace('.', ',');
      const phVal = (7.14 + (pseudoRand(8) / 100)).toFixed(2).replace('.', ',');
      return {
        spo2: (91 + pseudoRand(3)) + '%', bp: (75 + pseudoRand(12)) + '/' + (40 + pseudoRand(8)),
        map: (50 + pseudoRand(6)) + ' mmHg', hr: (122 + pseudoRand(16)) + ' /min', rhythm: 'Sinustachykardie',
        etco2: (22 + pseudoRand(5)) + ' mmHg', vent: 'Pmax 28 mbar', temp: (38.4 + (pseudoRand(10) / 10)).toFixed(1).replace('.', ',') + ' °C',
        ph: phVal, po2: (64 + pseudoRand(10)) + ' mmHg', pco2: (28 + pseudoRand(5)) + ' mmHg',
        hco3: (11 + pseudoRand(3)) + ' mmol/l', be: (-13 - (pseudoRand(30) / 10)).toFixed(1).replace('.', ',') + ' mmol/l',
        lactate: lacVal + ' mmol/l', k: (5.1 + (pseudoRand(5) / 10)).toFixed(1).replace('.', ',') + ' mmol/l',
        na: (136 + pseudoRand(4)) + ' mmol/l', ca: '0,98 mmol/l', hb: (8.4 + (pseudoRand(12) / 10)).toFixed(1).replace('.', ',') + ' g/dl',
        notes: `Schwere Gewebehypoxie und Laktatazidose (Laktat ${lacVal} mmol/l, pH ${phVal}) im distributiven septischen Schock.`,
        notes_tr: `Distributif septik şokta ağır doku hipoksisi ve laktik asidoz (Laktat ${lacVal} mmol/l, pH ${phVal}).`
      };
    }

    if (text.includes('copd') || text.includes('hyperkapnie') || text.includes('emphysem')) {
      const pco2Val = 66 + pseudoRand(12);
      const phVal = (7.23 + (pseudoRand(6) / 100)).toFixed(2).replace('.', ',');
      return {
        spo2: (86 + pseudoRand(4)) + '%', bp: (145 + pseudoRand(15)) + '/' + (88 + pseudoRand(8)),
        map: (105 + pseudoRand(10)) + ' mmHg', hr: (104 + pseudoRand(12)) + ' /min', rhythm: 'Sinustachykardie',
        etco2: (pco2Val - 6) + ' mmHg', vent: 'Pmax 34 mbar, PEEP 8', temp: '37,2 °C',
        ph: phVal, po2: (54 + pseudoRand(8)) + ' mmHg', pco2: pco2Val + ' mmHg',
        hco3: (30 + pseudoRand(4)) + ' mmol/l', be: (+5 + (pseudoRand(25) / 10)).toFixed(1).replace('.', ',') + ' mmol/l',
        lactate: (1.5 + (pseudoRand(6) / 10)).toFixed(1).replace('.', ',') + ' mmol/l',
        k: (4.2 + (pseudoRand(5) / 10)).toFixed(1).replace('.', ',') + ' mmol/l', na: '139 mmol/l', ca: '1,15 mmol/l',
        hb: (15.2 + (pseudoRand(14) / 10)).toFixed(1).replace('.', ',') + ' g/dl',
        notes: `Akut auf chronische respiratorische Azidose (pCO2 ${pco2Val} mmHg, pH ${phVal}) mit renaler Vorkompensation.`,
        notes_tr: `Renal ön kompanzasyonlu akut zeminli kronik solunumsal asidoz (pCO2 ${pco2Val} mmHg, pH ${phVal}).`
      };
    }

    // Baseline profiles by domain with dynamic realistic variations
    if (category.includes('Atemweg')) {
      const phVal = (7.29 + (pseudoRand(5) / 100)).toFixed(2).replace('.', ',');
      const po2Val = 58 + pseudoRand(10);
      return {
        spo2: (88 + pseudoRand(4)) + '%', bp: (138 + pseudoRand(14)) + '/' + (84 + pseudoRand(10)),
        map: (102 + pseudoRand(10)) + ' mmHg', hr: (106 + pseudoRand(12)) + ' /min', rhythm: 'Sinustachykardie',
        etco2: (46 + pseudoRand(6)) + ' mmHg', vent: (30 + pseudoRand(6)) + ' mbar', temp: '36,8 °C',
        ph: phVal, po2: po2Val + ' mmHg', pco2: (49 + pseudoRand(6)) + ' mmHg',
        hco3: '24 mmol/l', be: (-1.0 - (pseudoRand(12) / 10)).toFixed(1).replace('.', ',') + ' mmol/l',
        lactate: (1.5 + (pseudoRand(6) / 10)).toFixed(1).replace('.', ',') + ' mmol/l',
        k: '4,2 mmol/l', na: '140 mmol/l', ca: '1,18 mmol/l', hb: (12.8 + (pseudoRand(12) / 10)).toFixed(1).replace('.', ',') + ' g/dl',
        notes: `Auskultation: Verlängertes Exspirium, bronchitische Nebengeräusche, PaO2 ${po2Val} mmHg (prä-oxygeniert).`,
        notes_tr: `Oskültasyon: Uzamış ekspiryum, bronşitik ek sesler, PaO2 ${po2Val} mmHg (preoksijenasyon altında).`
      };
    } else if (category.includes('Herz') || category.includes('Hämo')) {
      const phVal = (7.18 + (pseudoRand(8) / 100)).toFixed(2).replace('.', ',');
      const lacVal = (4.2 + (pseudoRand(20) / 10)).toFixed(1).replace('.', ',');
      const hbVal = (7.4 + (pseudoRand(16) / 10)).toFixed(1).replace('.', ',');
      return {
        spo2: (91 + pseudoRand(4)) + '%', bp: (74 + pseudoRand(12)) + '/' + (42 + pseudoRand(8)),
        map: (52 + pseudoRand(8)) + ' mmHg', hr: (120 + pseudoRand(16)) + ' /min', rhythm: 'Sinustachykardie',
        etco2: (22 + pseudoRand(6)) + ' mmHg', vent: 'Pmax 22 mbar', temp: '35,9 °C',
        ph: phVal, po2: (76 + pseudoRand(12)) + ' mmHg', pco2: (32 + pseudoRand(6)) + ' mmHg',
        hco3: (13 + pseudoRand(3)) + ' mmol/l', be: (-9.5 - (pseudoRand(20) / 10)).toFixed(1).replace('.', ',') + ' mmol/l',
        lactate: lacVal + ' mmol/l', k: (4.6 + (pseudoRand(6) / 10)).toFixed(1).replace('.', ',') + ' mmol/l',
        na: '136 mmol/l', ca: '0,96 mmol/l', hb: hbVal + ' g/dl',
        notes: `Kardiovaskuläres Defizit: Hb ${hbVal} g/dl, Laktat ${lacVal} mmol/l, VCI atemkollaptisch (< 1,2 cm).`,
        notes_tr: `Kardiyovasküler instabilite: Hb ${hbVal} g/dl, Laktat ${lacVal} mmol/l, VCI solunumla kollabe (< 1,2 cm).`
      };
    } else if (category.includes('Chemie') || category.includes('Elektrolyt') || category.includes('Säure')) {
      const isAlkalosis = text.includes('alkalose') || text.includes('hypokaliämie');
      const phVal = isAlkalosis ? (7.48 + (pseudoRand(6) / 100)).toFixed(2).replace('.', ',') : (7.16 + (pseudoRand(7) / 100)).toFixed(2).replace('.', ',');
      const kVal = isAlkalosis ? (2.7 + (pseudoRand(4) / 10)).toFixed(1).replace('.', ',') : (6.2 + (pseudoRand(7) / 10)).toFixed(1).replace('.', ',');
      return {
        spo2: '98%', bp: (115 + pseudoRand(10)) + '/' + (70 + pseudoRand(8)), map: (85 + pseudoRand(8)) + ' mmHg',
        hr: isAlkalosis ? (86 + pseudoRand(8)) + ' /min' : (50 + pseudoRand(6)) + ' /min',
        rhythm: isAlkalosis ? 'Sinusrhythmus' : 'Sinusbradykardie (AV-Block I°)',
        etco2: (35 + pseudoRand(4)) + ' mmHg', vent: 'Pmax 19 mbar', temp: '36,6 °C',
        ph: phVal, po2: (86 + pseudoRand(10)) + ' mmHg', pco2: isAlkalosis ? (43 + pseudoRand(4)) + ' mmHg' : (31 + pseudoRand(4)) + ' mmHg',
        hco3: isAlkalosis ? (32 + pseudoRand(4)) + ' mmol/l' : (12 + pseudoRand(3)) + ' mmol/l',
        be: isAlkalosis ? (+7.5 + (pseudoRand(15) / 10)).toFixed(1).replace('.', ',') : (-13.0 - (pseudoRand(15) / 10)).toFixed(1).replace('.', ','),
        lactate: (2.5 + (pseudoRand(8) / 10)).toFixed(1).replace('.', ',') + ' mmol/l',
        k: kVal + ' mmol/l', na: (127 + pseudoRand(5)) + ' mmol/l', ca: '0,94 mmol/l',
        hb: (11.2 + (pseudoRand(12) / 10)).toFixed(1).replace('.', ',') + ' g/dl',
        notes: isAlkalosis ? 'EKG: Abgeflachte T-Welle, U-Welle sichtbar; Tetanieneigung.' : `EKG: Hohe zeltförmige T-Wellen, QRS-Verbreiterung bei K+ ${kVal} mmol/l.`,
        notes_tr: isAlkalosis ? 'EKG: Düzleşmiş T dalgası, belirgin U dalgası; tetani eğilimi.' : `EKG: Sivri çadır T dalgaları, K+ ${kVal} mmol/l ile QRS genişlemesi.`
      };
    } else if (category.includes('Pharmakologie') || category.includes('Notfall')) {
      const phVal = (7.11 + (pseudoRand(6) / 100)).toFixed(2).replace('.', ',');
      const lacVal = (5.2 + (pseudoRand(18) / 10)).toFixed(1).replace('.', ',');
      return {
        spo2: (89 + pseudoRand(4)) + '%', bp: (62 + pseudoRand(12)) + '/' + (34 + pseudoRand(8)),
        map: (43 + pseudoRand(8)) + ' mmHg', hr: (136 + pseudoRand(16)) + ' /min', rhythm: 'Tachyarrhythmie',
        etco2: (18 + pseudoRand(6)) + ' mmHg', vent: 'Pmax 30 mbar', temp: (38.6 + (pseudoRand(6) / 10)).toFixed(1).replace('.', ',') + ' °C',
        ph: phVal, po2: (70 + pseudoRand(10)) + ' mmHg', pco2: (54 + pseudoRand(6)) + ' mmHg',
        hco3: (16 + pseudoRand(3)) + ' mmol/l', be: (-10.8 - (pseudoRand(15) / 10)).toFixed(1).replace('.', ',') + ' mmol/l',
        lactate: lacVal + ' mmol/l', k: (5.7 + (pseudoRand(5) / 10)).toFixed(1).replace('.', ',') + ' mmol/l',
        na: '141 mmol/l', ca: '1,02 mmol/l', hb: (11.8 + (pseudoRand(10) / 10)).toFixed(1).replace('.', ',') + ' g/dl',
        notes: 'Monitoring: Rasch progrediente Hyperkapnie, Rigor und Temperaturanstieg (V.a. MH / LAST).',
        notes_tr: 'Monitörizasyon: Hızla ilerleyen hiperkapni, kas rijiditesi ve vücut sıcaklığında artış (MH / LAST şüphesi).'
      };
    } else {
      const phVal = (7.36 + (pseudoRand(7) / 100)).toFixed(2).replace('.', ',');
      const po2Val = 88 + pseudoRand(12);
      const pco2Val = 38 + pseudoRand(6);
      const hbVal = (12.4 + (pseudoRand(16) / 10)).toFixed(1).replace('.', ',');
      return {
        spo2: (96 + pseudoRand(3)) + '%', bp: (122 + pseudoRand(10)) + '/' + (74 + pseudoRand(8)),
        map: (90 + pseudoRand(6)) + ' mmHg', hr: (76 + pseudoRand(12)) + ' /min', rhythm: 'Sinusrhythmus',
        etco2: (37 + pseudoRand(4)) + ' mmHg', vent: 'Pmax 21 mbar', temp: '36,7 °C',
        ph: phVal, po2: po2Val + ' mmHg', pco2: pco2Val + ' mmHg',
        hco3: (23 + pseudoRand(3)) + ' mmol/l', be: (-0.8 + (pseudoRand(12) / 10)).toFixed(1).replace('.', ',') + ' mmol/l',
        lactate: (1.2 + (pseudoRand(6) / 10)).toFixed(1).replace('.', ',') + ' mmol/l',
        k: (4.1 + (pseudoRand(4) / 10)).toFixed(1).replace('.', ',') + ' mmol/l',
        na: (138 + pseudoRand(4)) + ' mmol/l', ca: '1,20 mmol/l', hb: hbVal + ' g/dl',
        notes: `Vitalparameter und Monitoring im perioperativen Normbereich (pH ${phVal}, PaO2 ${po2Val} mmHg); Narkosetiefe adäquat.`,
        notes_tr: `Vital bulgular ve monitörizasyon perioperatif normal sınırlarda (pH ${phVal}, PaO2 ${po2Val} mmHg); anestezi derinliği yeterli.`
      };
    }
  }

  function generateVitalsInterpretation(category, stem, answer, vitals, q) {
    const text = ((stem || '') + ' ' + (answer || '') + ' ' + (category || '')).toLowerCase();
    const qId = q ? q.id : '';

    // Check 1: Authentic ÄKNO Düsseldorf Protocol Registry specific cases
    if (qId === 'q_dus_01' || text.includes('aortenklappen') || text.includes('stenose')) {
      return {
        de: `1. BEFUNDANALYSE (VITALPARAMETER & BGA):
• Hämodynamik: Fragile Ausgangslage bei schwerer Aortenklappenstenose. Fester Stenosequerschnitt begrenzt das maximale Schlagvolumen (RR ${vitals.bp}, MAP ${vitals.map}, HF ${vitals.hr}); die Koronarperfusion ist strikt abhängig von einem hohen systemvaskulären Widerstand (SVR) und ausreichend langer Diastole.
• BGA & Stoffwechsel: Aktuell kompensiert (pH ${vitals.ph}, Laktat ${vitals.lactate}, BE ${vitals.be}), jedoch droht unter Narkoseeinleitung ein schlagartiger Perfusionszusammenbruch.
• Diagnostik: ${vitals.notes}
2. THERAPEUTISCHE KONSEQUENZ & SOFORTMASSNAHMEN:
• ARTERIELLE BLUTDRUCKMESSUNG ZWINGEND VOR NARKOSEEINLEITUNG etablieren!
• Hämodynamische Zieltriade: 1. Sinusrhythmus 60–80/min streng wahren (keine Tachykardie!), 2. Vorlast sichern (kein Volumenmangel), 3. SVR hochhalten mit Noradrenalin / Phenylephrin.
• K.O.-KRITERIUM: Spinalanästhesie ist absolut kontraindiziert (akuter SVR-Abfall führt zum irreversiblen Kreislaufstillstand)!`,
        tr: `1. BULGULARIN ANALİZİ (VİTALLER & KAN GAZI):
• Hemodinamik: Ağır aort darlığında son derece kırılgan başlangıç durumu. Sabit kapak alanı atım hacmini sınırlar (Tansiyon ${vitals.bp}, MAP ${vitals.map}, Nabız ${vitals.hr}); koroner perfüzyon yüksek sistemik vasküler dirence (SVR) ve yeterli diyastol süresine bağımlıdır.
• Kan Gazı & Metabolizma: Şu an kompanse (pH ${vitals.ph}, Laktat ${vitals.lactate}, BE ${vitals.be}), ancak anestezi indüksiyonunda ani perfüzyon çöküşü riski mevcuttur.
• Tanısal Not: ${vitals.notes_tr}
2. TERAPÖTİK YAKLAŞIM & ACİL ÖNLEMLER:
• İNDÜKSİYONDAN ÖNCE İNVAZİV ARTERİYEL TANSİYON HATTI ZORUNLUDUR!
• Hemodinamik Hedef Triadı: 1. 60-80/dk sinüs ritmini koru (taşikardi yasak!), 2. Ön yükü garantiye al (hipovolemi yok), 3. Noradrenalin/Fenilefrin ile SVR'yi yüksek tut.
• K.O. KRİTERİ: Spinal anestezi kesinlikle kontrendikedir (ani SVR düşüşü geri dönüşümsüz kardiyak arreste yol açar)!`
      };
    }

    if (qId === 'q_dus_02' || text.includes('einlungenventilation') || text.includes('dlt') || text.includes('doppellumentubus')) {
      return {
        de: `1. BEFUNDANALYSE (VITALPARAMETER & BGA):
• Oxygenierung & Ventilation: Abfall der SpO2 (${vitals.spo2}) und pO2 (${vitals.po2}) unter Einlungenventilation (OLV) als Folge eines großen intrapulmonalen Rechts-Links-Shunts (nicht-ventilierte Lunge wird weiter perfundiert).
• Beatmungsmechanik: Pmax ${vitals.vent}, etCO2 ${vitals.etco2}; Gefahr der Tubusdislokation oder Sekretverlegung des DLT.
• Diagnostik: ${vitals.notes}
2. THERAPEUTISCHE KONSEQUENZ & STRUKTURIERTER 5-STUFEN-ALGORITHMUS:
• Stufe 1: FiO2 sofort auf 1,0 an der abhängigen, ventilierten Lunge erhöhen.
• Stufe 2: BRONCHOSKOPISCHE DLT-LAGEKONTROLLE! Ausschluss von Verrutschen, Abknicken oder Sekretobstruktion.
• Stufe 3: PEEP (4–8 cmH2O) an der ventilierten Lunge optimieren (Atelektasenprophylaxe).
• Stufe 4: CPAP (2–5 cmH2O mit O2-Flow) an die kollabierte OP-Lunge applizieren (stärkste Shuntreduktion).
• Stufe 5: Bei refraktärer Hypoxie: OP unterbrechen und sofortige Re-Ventilation beider Lungen mit 100% O2!`,
        tr: `1. BULGULARIN ANALİZİ (VİTALLER & KAN GAZI):
• Oksijenasyon: Tek akciğer ventilasyonunda (OLV) SpO2 (${vitals.spo2}) ve pO2 (${vitals.po2}) düşüşü; havalandırılmayan akciğerin perfüzyonuna bağlı masif intrapulmoner sağ-sol şantını gösterir.
• Havayolu Basıncı: Pmax ${vitals.vent}, etCO2 ${vitals.etco2}; çift lümenli tüpün (DLT) yerinden oynaması veya sekresyon tıkacı riski.
• Klinik Not: ${vitals.notes_tr}
2. TERAPÖTİK YAKLAŞIM & 5 BASAMAKLI KURTARMA ALGORİTMASI:
• Basamak 1: Havalandırılan akciğere derhal %100 FiO2 verin.
• Basamak 2: BRONKOSKOP İLE DLT TÜPÜNÜN YERİNİ KONTROL EDİN! Tüp kaymasını dışlayın.
• Basamak 3: Bağımlı akciğerde PEEP'i (4-8 cmH2O) optimize edin (atelektazi önleme).
• Basamak 4: Kollabe akciğere 2-5 cmH2O CPAP uygulayın (%100 O2 akımıyla).
• Basamak 5: Dirençli hipoksemide ameliyatı durdurup her iki akciğeri %100 O2 ile yeniden havalandırın!`
      };
    }

    if (qId === 'q_dus_03' || text.includes('schädel-hirn') || text.includes('sht') || text.includes('polytrauma')) {
      return {
        de: `1. BEFUNDANALYSE (VITALPARAMETER & BGA):
• Hämodynamik: Hämorrhagischer Schock (RR ${vitals.bp}, MAP ${vitals.map}, HF ${vitals.hr} ${vitals.rhythm}) bei instabilem Becken und Blutverlust.
• BGA: Schwere metabolische Azidose (pH ${vitals.ph}, BE ${vitals.be}, Laktat ${vitals.lactate}) mit Anämie (Hb ${vitals.hb}) und drohender Gerinnungsentgleisung.
• Neurologie: GCS 6, Anisokorie -> Akute intrakranielle Druckerhöhung mit Einklemmungsgefahr!
2. THERAPEUTISCHE KONSEQUENZ & LEBENSRETTENDE MASSNAHMEN:
• KONTRAINDIKATION PERMISSIVE HYPOTONIE: Bei begleitendem schwerem SHT ist permissive Hypotonie streng verboten!
• Ziel-Hämodynamik: MAP sofort auf ≥ 80–90 mmHg mittels Noradrenalin anheben, um einen zerebralen Perfusionsdruck (CPP = MAP - ICP) von ≥ 60–70 mmHg zu sichern!
• Mechanische Blutstillung: Beckenschlinge ('Pelvic Binder') sofort anlegen.
• Gerinnung: Tranexamsäure 1 g i.v. Bolus; ROTEM-gesteuertes Fibrinogenkonzentrat und Massivtransfusion.`,
        tr: `1. BULGULARIN ANALİZİ (VİTALLER & KAN GAZI):
• Hemodinamik: İnstabil pelvis ve kanamaya bağlı hemorajik şok (Tansiyon ${vitals.bp}, MAP ${vitals.map}, Nabız ${vitals.hr} ${vitals.rhythm}).
• Kan Gazı: Ağır metabolik asidoz (pH ${vitals.ph}, BE ${vitals.be}, Laktat ${vitals.lactate}, Hb ${vitals.hb}) ve koagülopati tehdidi.
• Nöroloji: GKS 6, anizokori -> Akut intrakraniyal basınç artışı ve herniasyon riski!
2. TERAPÖTİK YAKLAŞIM & HAYAT KURTARICI MÜDAHALELER:
• PERMİSSİF HİPOTANSİYON KESİNLİKLE YASAKTIR: Ağır kafa travmasında permissif hipotansiyon ölümcüldür!
• Hedef Hemodinamik: Noradrenalin ile MAP derhal ≥ 80-90 mmHg'ye yükseltilerek Serebral Perfüzyon Basıncı (CPP = MAP - ICP) ≥ 60-70 mmHg sağlanmalıdır.
• Mekanik Kanama Kontrolü: Pelvik korse (Pelvic Binder) anında takılmalıdır.
• Pıhtılaşma: 1 g Traneksamik asit i.v. bolus; ROTEM kılavuzluğunda fibrinojen ve masif transfüzyon.`
      };
    }

    // Check 2: Domain-specific clinical interpretation
    if (category.includes('Atemweg')) {
      return {
        de: `1. BEFUNDANALYSE (VITALPARAMETER & BGA):
• Ventilation & Oxygenierung: SpO2 ${vitals.spo2}, pO2 ${vitals.po2}, etCO2 ${vitals.etco2}, Pmax ${vitals.vent}. Respiratorische Partial- oder Globalinsuffizienz mit kompensatorischer Sinustachykardie (HF ${vitals.hr}).
• BGA & Säure-Basen-Status: pH ${vitals.ph}, pCO2 ${vitals.pco2}, BE ${vitals.be}, Laktat ${vitals.lactate}. Akute respiratorische Azidose infolge alveolärer Hypoventilation oder Obstruktion.
• Klinischer Befund: ${vitals.notes}
2. THERAPEUTISCHE KONSEQUENZ & SOFORTMASSNAHMEN:
• Präoxygenierung: Sofortige 100% O2-Gabe über dichte Maske mit Reservoir (High-Flow, Ziel-etO2 ≥ 90%).
• DGAI-Stufenplan schwieriger Atemweg: Videolaryngoskopie als Primärverfahren; Larynxmaske (Plan B) und Skalpell-Koniotomieset / eFONA (Plan D) unmittelbar bereitstellen.
• Beatmungsoptimierung: Druckkontrollierte Beatmung, PEEP vorsichtig titrieren, kontinuierliche Kapnographie (etCO2) zwingend zur Lagebestätigung.`,
        tr: `1. BULGULARIN ANALİZİ (VİTALLER & KAN GAZI):
• Ventilasyon & Oksijenasyon: SpO2 ${vitals.spo2}, pO2 ${vitals.po2}, etCO2 ${vitals.etco2}, Pmax ${vitals.vent}. Kompansatuar sinüs taşikardisi (Nabız ${vitals.hr}) ile birlikte solunum yetmezliği tablosu.
• Kan Gazı & Asit-Baz: pH ${vitals.ph}, pCO2 ${vitals.pco2}, BE ${vitals.be}, Laktat ${vitals.lactate}. Alveoler hipoventilasyona veya hava yolu obstrüksiyonuna bağlı akut respiratuar asidoz.
• Muayene / Bulgular: ${vitals.notes_tr}
2. TERAPÖTİK YAKLAŞIM & ACİL ÖNLEMLER:
• Preoksijenasyon: Rezervuarlı maske ile %100 O2 preoksijenasyonu (High-flow, hedef etO2 ≥ %90).
• Zor Havayolu Kılavuzu: DGAI basamaklı planı devreye sokulur; 1. tercih olarak videolaringoskopi, Plan B (LMA) ve Plan D (skalpel koniyotomi) hazır bulundurulmalıdır.
• Ventilasyon Desteği: Basınç kontrollü ventilasyon, PEEP titrasyonu, tüp yerleşimi için sürekli kapnografi takibi.`
      };
    }

    if (category.includes('Herz') || category.includes('Hämo')) {
      return {
        de: `1. BEFUNDANALYSE (VITALPARAMETER & BGA):
• Hämodynamik: Schwere hämodynamische Instabilität / Schock (RR ${vitals.bp}, MAP ${vitals.map}, HF ${vitals.hr} ${vitals.rhythm}).
• Perfusion & Sauerstofftransport: Schwere metabolische Laktatazidose (pH ${vitals.ph}, BE ${vitals.be}, Laktat ${vitals.lactate}, Hb ${vitals.hb}) zeigt eine kritische Sauerstoffschuld und Organdysfunktion an.
• Echokardiographie & Monitoring: ${vitals.notes}
2. THERAPEUTISCHE KONSEQUENZ & SOFORTMASSNAHMEN:
• Hämodynamisches Primärziel: Rasche MAP-Anhebung auf ≥ 65 mmHg mittels titrierter Noradrenalin-Gabe (2–10 µg/min bzw. 0,05–0,3 µg/kg/min).
• Gezielte Volumentherapie: Balancierte Vollelektrolytlösung (20–30 ml/kg Bolus) unter dynamischem Vorlastmonitoring (VCI-Kollapsibilität / SVV).
• Myokardschutz & Inotropie: Bei kardialer Pumpfunktionsstörung zusätzlich Dobutamin (2,5–10 µg/kg/min) titrieren; frühzeitige arterielle Kanülierung und ZVK-Anlage.`,
        tr: `1. BULGULARIN ANALİZİ (VİTALLER & KAN GAZI):
• Hemodinamik: Ciddi hemodinamik instabilite / şok tablosu (Tansiyon ${vitals.bp}, MAP ${vitals.map}, Nabız ${vitals.hr} ${vitals.rhythm}).
• Perfüzyon & Oksijen Taşınması: Ağır metabolik laktik asidoz (pH ${vitals.ph}, BE ${vitals.be}, Laktat ${vitals.lactate}, Hb ${vitals.hb}) kritik doku hipoksisini ve organ yetmezliğini yansıtır.
• Ekokardiyografi & Monitörizasyon: ${vitals.notes_tr}
2. TERAPÖTİK YAKLAŞIM & ACİL ÖNLEMLER:
• Primer Hemodinamik Hedef: Noradrenalin titrasyonu ile derhal hedef MAP ≥ 65 mmHg sağlanmalıdır.
• Hacim Replasmanı: Dinamik ön yük takibi altında balanse kristaloid (20-30 ml/kg bolus).
• İnotropi & İnvaziv Hat: Pompa yetmezliğinde Dobutamin (2.5-10 µg/kg/dk) eklenmesi, invaziv arter ve CVP hattı açılması.`
      };
    }

    if (category.includes('Chemie') || category.includes('Elektrolyt') || category.includes('Säure') || category.includes('Blutgas')) {
      return {
        de: `1. BEFUNDANALYSE (VITALPARAMETER & BGA):
• Säure-Basen-Status: pH ${vitals.ph}, pCO2 ${vitals.pco2}, HCO3- ${vitals.hco3}, BE ${vitals.be}, Laktat ${vitals.lactate}. Ausgeprägte Störung der Säure-Basen-Homöostase.
• Elektrolyte: K+ ${vitals.k}, Na+ ${vitals.na}, Ca2+ ${vitals.ca}. Arrhythmogene Verschiebung mit kardialer Gefährdung.
• Diagnostik & EKG: ${vitals.notes}
2. THERAPEUTISCHE KONSEQUENZ & STUFENPLAN:
• Stufe 1 (Kardiale Membranstabilisierung): Bei Hyperkaliämie oder EKG-Auffälligkeiten sofort Kalziumglukonat 10% (10 ml i.v. über 2–3 Min) applizieren.
• Stufe 2 (Shift nach intrazellulär): Glukose-Insulin-Infusion (500 ml G20% + 10 IE Normalinsulin) und Salbutamol inhalativ/i.v.
• Stufe 3 (Elimination & Kausaltherapie): Forcierte Diurese mit Furosemid, Kationenaustauscher, bei refraktärem Verlauf sofortige Notfall-Hämodialyse.`,
        tr: `1. BULGULARIN ANALİZİ (VİTALLER & KAN GAZI):
• Asit-Baz Dengesi: pH ${vitals.ph}, pCO2 ${vitals.pco2}, HCO3- ${vitals.hco3}, BE ${vitals.be}, Laktat ${vitals.lactate}. Belirgin asit-baz dengesizliği.
• Elektrolitler: K+ ${vitals.k}, Na+ ${vitals.na}, Ca2+ ${vitals.ca}. Ciddi aritmi riski taşıyan elektrolit dengesizliği.
• EKG & Monitörizasyon: ${vitals.notes_tr}
2. TERAPÖTİK YAKLAŞIM & BASAMAKLI TEDAVİ:
• Basamak 1 (Membran Stabilizasyonu): Aritmi ve arresti önlemek için derhal %10 Kalsiyum glukonat (10 ml i.v. 2-3 dakikada).
• Basamak 2 (Hücre İçine Kaydırma): Glukoz-İnsülin infüzyonu (%20 500 ml dekstroz + 10 Ü insülin) ve Salbutamol uygulaması.
• Basamak 3 (Eliminasyon): Furosemid ile zorlu diürez, reçineler veya dirençli olgularda acil hemodiyaliz.`
      };
    }

    if (category.includes('Pharmakologie') || category.includes('Notfall') || category.includes('Reanimation')) {
      return {
        de: `1. BEFUNDANALYSE (VITALPARAMETER & BGA):
• Vitalzeichen & Monitoring: RR ${vitals.bp}, HF ${vitals.hr} ${vitals.rhythm}, etCO2 ${vitals.etco2}, Temperatur ${vitals.temp}. Akuter anästhesiologischer Zwischenfall mit vitaler Gefährdung.
• BGA & Laktat: pH ${vitals.ph}, pCO2 ${vitals.pco2}, Laktat ${vitals.lactate}. Schwere metabolisch-respiratorische Azidose.
• Alarmbefund: ${vitals.notes}
2. THERAPEUTISCHE KONSEQUENZ & PROTOKOLLMASSNAHMEN:
• Zufuhr aller potenziellen Trigger unverzüglich stoppen (Volatila, Relaxanzien, Lokalanästhetika, Antibiotika)!
• 100% Sauerstoff mit maximalem Flow, Notfallalarm im Saal auslösen.
• Spezifische Antidottherapie abrufen: Dantrolen bei MH, Intralipid 20% bei LAST, Adrenalin bei Anaphylaxie/CPR, Sugammadex bei Muskelrelaxanz-Überhang.`,
        tr: `1. BULGULARIN ANALİZİ (VİTALLER & KAN GAZI):
• Hayati Bulgular: Tansiyon ${vitals.bp}, Nabız ${vitals.hr} ${vitals.rhythm}, etCO2 ${vitals.etco2}, Sıcaklık ${vitals.temp}. Hayatı tehdit eden akut anesteziyolojik kriz.
• Kan Gazı: pH ${vitals.ph}, pCO2 ${vitals.pco2}, Laktat ${vitals.lactate}. Ağır asidoz ve doku hipoksisi.
• Kritik İpucu: ${vitals.notes_tr}
2. TERAPÖTİK YAKLAŞIM & PROTOKOL ADIMLARI:
• Olası tüm tetikleyicileri derhal durdurun (Gazlar, kas gevşeticiler, lokal anestezikler, antibiyotikler)!
• %100 Oksijen yüksek akım ile verilir, ameliyathanede acil ekip alarmı verilir.
• Spesifik antidot uygulanır: MH'de Dantrolen, LAST'ta %20 İntralipid, Anafilakside Adrenalin, Relaksan bloğunda Sugammadeks.`
      };
    }

    // Default Fallback
    return {
      de: `1. BEFUNDANALYSE (VITALPARAMETER & BGA):
• Hämodynamik: RR ${vitals.bp} (MAP ${vitals.map}), Herzfrequenz ${vitals.hr} (${vitals.rhythm}).
• Respiration & Gasaustausch: SpO2 ${vitals.spo2}, etCO2 ${vitals.etco2}, Pmax ${vitals.vent}.
• BGA & Labor: pH ${vitals.ph}, pO2 ${vitals.po2}, pCO2 ${vitals.pco2}, BE ${vitals.be}, Laktat ${vitals.lactate}, Hb ${vitals.hb}.
• Monitoring & Befunde: ${vitals.notes}
2. THERAPEUTISCHE KONSEQUENZ & PRIORITÄTEN:
• Sicherung der Vitalfunktionen nach dem ABCDE-Schema (Atemwegskontrolle, adäquate Oxygenierung, Ziel-MAP ≥ 65 mmHg).
• Engmaschige Verlaufsbeurteilung von BGA und Hämodynamik; frühzeitige Kausaltherapie zur Vermeidung perioperativer Komplikationen.`,
      tr: `1. BULGULARIN ANALİZİ (VİTALLER & KAN GAZI):
• Hemodinamik: Tansiyon ${vitals.bp} (MAP ${vitals.map}), Kalp Hızı ${vitals.hr} (${vitals.rhythm}).
• Solunum & Gaz Değişimi: SpO2 ${vitals.spo2}, etCO2 ${vitals.etco2}, Pmax ${vitals.vent}.
• Kan Gazı & Laboratuvar: pH ${vitals.ph}, pO2 ${vitals.po2}, pCO2 ${vitals.pco2}, BE ${vitals.be}, Laktat ${vitals.lactate}, Hb ${vitals.hb}.
• Klinik Notlar: ${vitals.notes_tr}
2. TERAPÖTİK YAKLAŞIM & ÖNCELİKLER:
• ABCDE şemasına göre hayati fonksiyonların güvenceye alınması (havayolu, yeterli oksijenasyon, hedef MAP ≥ 65 mmHg).
• Kan gazı ve hemodinaminin yakın takibi; perioperatif komplikasyonları önlemek için zamanında nedensel tedavi.`
    };
  }

  function renderStep1InlineAnswer(parsedCase, currentQ) {
    if (!parsedCase) return '';
    let html = '';

    // 1. Structured Verbal Framework
    if (parsedCase.verbalFramework) {
      html += `
        <div class="inline-ans-section">
          <div class="inline-ans-title">🗣️ Strukturierte Erstbeurteilung / Yapılandırılmış Giriş & İlk Yaklaşım:</div>
          <div class="inline-ans-quote">${renderDualLanguageText(parsedCase.verbalFramework, parsedCase.verbalFrameworkTR)}</div>
        </div>
      `;
    }

    // 2. Full Model Solution
    html += `
      <div class="inline-ans-section" style="margin-top: 0.85rem;">
        <div class="inline-ans-title">📋 Ausführliche Facharzt-Musterantwort / Ayrıntılı Uzmanlık Model Cevabı:</div>
        <div class="inline-ans-body">${renderDualLanguageText(highlightDosagesAndUnits(parsedCase.fullTextDE), highlightDosagesAndUnits(parsedCase.fullTextTR))}</div>
      </div>
    `;

    // 3. If MCQ options exist, show option evaluation
    if (currentQ && currentQ.options && currentQ.options.length > 0) {
      html += `
        <div class="inline-ans-section" style="margin-top: 0.85rem;">
          <div class="inline-ans-title">🎯 Antwortbewertung der Aussagen / Şıkların Değerlendirmesi:</div>
          <div class="inline-ans-options-list">
      `;
      currentQ.options.forEach(opt => {
        const isCor = opt.is_correct;
        const badge = isCor ? '<span style="color:#10b981;font-weight:700;">✅ Richtig / Doğru:</span>' : '<span style="color:#ef4444;font-weight:700;">❌ Falsch / Yanlış:</span>';
        const explDE = opt.explanation_de || opt.text_de;
        const explTR = opt.explanation_tr || opt.text_tr || '';
        html += `
          <div class="inline-ans-opt-row" style="margin: 0.35rem 0; padding: 0.4rem 0.6rem; border-left: 3px solid ${isCor ? '#10b981' : '#ef4444'}; background: ${isCor ? 'rgba(16,185,129,0.06)' : 'rgba(239,68,68,0.06)'}; border-radius: 4px;">
            <strong>(${opt.key.toUpperCase()})</strong> ${badge} ${renderDualLanguageText(explDE, explTR)}
          </div>
        `;
      });
      html += `</div></div>`;
    }

    return html;
  }

  function renderStep2InlineAnswer(parsedCase) {
    if (!parsedCase) return '';
    return `
      <div class="inline-ans-section">
        <div class="inline-ans-title">📊 Klinische Befund- & BGA-Interpretation / Bulguların ve Kan Gazının Analizi:</div>
        <div class="inline-ans-body">${renderDualLanguageText(highlightDosagesAndUnits(parsedCase.vitalsInterpretationDE), highlightDosagesAndUnits(parsedCase.vitalsInterpretationTR))}</div>
      </div>
    `;
  }

  function getDynamicExaminerCase(category, stem, q) {
    // 1. Herz-Kreislauf & Hämodynamik
    if (category.includes('Herz') || category.includes('Hämo')) {
      return {
        question_de: 'Der Prüfer steuert den Fall: "Der arterielle Druck fällt akut auf 70/40 mmHg und die etCO2 stürzt auf 14 mmHg ab. Welche 3 lebensbedrohlichen Differenzialdiagnosen müssen Sie sofort ausschließen und wie therapieren Sie?"',
        question_tr: 'Jüri vakayı yönlendiriyor: "Arteryel tansiyon akut olarak 70/40 mmHg\'ye ve etCO2 14 mmHg\'ye çakılıyor. Acilen dışlamanız gereken hayatı tehdit eden 3 ayırıcı tanı nedir ve nasıl tedavi edersiniz?"',
        answer_de: `Die 3 lebensbedrohlichen Differenzialdiagnosen bei akutem RR- und etCO2-Absturz:
1. Fulminante Lungenarterienembolie (LAE) / Gasembolie:
   • Pathophysiologie: Akuter Verschluss des Pulmonalisstromgebiets → massiver Anstieg des alveolären Totraums (Belüftung ohne Perfusion) lässt das etCO2 steil abstürzen; akutes Rechtsherzversagen mit linksventrikulärem Vorlastabfall bedingt die schwere Hypotonie.
   • Soforttherapie: 100% O2, Notfall-Echokardiographie (TEE: Rechtsherzdilatation, McConnell-Zeichen), Kreislaufstützung mit Noradrenalin (Ziel-MAP ≥ 65 mmHg) und ggf. Inotropika (Dobutamin), bei persistierendem Schock sofortige Lysetherapie (Alteplase 50–100 mg i.v. über 2 h bzw. 50 mg Bolus bei CPR) oder chirurgische/interventionelle Embolektomie.
2. Spannungspneumothorax:
   • Pathophysiologie: Ventilmechanismus führt zu progredientem intrapleuralem Druckanstieg → Kompression von Vena cava und rechtem Vorhof, venöser Rückstrom versiegt (obstruktiver Schock, RR stürzt ab); Beatmungsspitzendruck (Pmax) steigt steil an, etCO2 fällt infolge des minimierten Herzzeitvolumens ab.
   • Soforttherapie: SOFORTIGE Nadeldekompression VOR jedem Röntgen! Punktion mit großlumiger Kanüle (≥ 14G) im 2. ICR Medioklavikularlinie (Monaldi) oder 4./5. ICR vordere bis mittlere Axillarlinie (Bülau/ATLS); anschließend Anlage einer Bülau-Thoraxdrainage mit Wasserschloss.
3. Schwere Anaphylaxie (Grad III–IV) / Akuter Kreislaufkollaps (Massive Blutung / Myokardinfarkt / Tubusdislokation):
   • Pathophysiologie: Massive systemische Vasodilatation und Kapillarleck führen zum Zusammenbruch des SVR und der Organperfusion; begleitender Bronchospasmus treibt die Beatmungsdrücke in die Höhe.
   • Soforttherapie: Zufuhr aller potenziellen Trigger (Relaxanzien, Antibiotika, Kolloide, Latex) SOFORT STOPPEN! 100% O2, Hilfe rufen. Mittel der 1. Wahl ist ADRENALIN (Epinephrin): titrierter Bolus 10–50 µg i.v. alle 1–2 Minuten bei intubiertem/überwachtem Patienten (0,5 mg i.m. bei fehlendem venösem Zugang); rasche Druckinfusion von 20–30 ml/kg balancierten Kristalloiden; Zweitlinie: H1/H2-Blocker (Clemastin, Ranitidin) und Glukokortikoide (Prednisolon 250–500 mg i.v.).`,
        answer_tr: `Ani tansiyon ve etCO2 çakılmasında hayatı tehdit eden 3 ayırıcı tanı:
1. Masif Pulmoner Emboli (PTE) / Gaz Embolisi:
   • Patofizyoloji: Pulmoner vasküler yatağın ani tıkanması → devasa alveoler ölü boşluk (perfüzyonsuz ventilasyon) etCO2'nin aniden çakılmasına yol açar; akut sağ kalp yetmezliği ve sol ventrikül dolumunun çökmesi ağır hipotansiyon yapar.
   • Acil Tedavi: %100 O2, acil TEE ile sağ ventrikül dilatasyonunun doğrulanması, Noradrenalin ile MAP ≥ 65 mmHg hedeflenmesi; dirençli şokta acil tromboliz (Alteplaz 50–100 mg i.v.) veya embolektomi.
2. Tansiyon Pnömotoraks:
   • Patofizyoloji: Tek yönlü kapak mekanizmasıyla plevral basınç fırlar → vena kava ve kalbe venöz dönüş tıkanır (obstrüktif şok, tansiyon düşer); tepe solunum basıncı fırlar, kardiyak debi çöktüğü için etCO2 hızla düşer.
   • Acil Tedavi: Grafi BEKLEMEDEN ANINDA iğne dekompresyonu! 2. İKA medioklaviküler hat (Monaldi) veya 4./5. İKA ön aksiller hat (Bülau); ardından derhal su altı drenajlı toraks tüpü takılması.
3. Ağır Anafilaksi (Evre III–IV) / Masif Şok (Kanamalı çöküş / Akut MI / Tüp dislokasyonu):
   • Patofizyoloji: Sistemik vazodilatasyon ve kapiller kaçış vasküler rezistansı çökertir; eşlik eden bronkospazm solunum basınçlarını artırır.
   • Acil Tedavi: Tüm olası tetikleyicileri (kas gevşetici, antibiyotik, kolloid, lateks) DERHAL KES! %100 O2, ekibi alarma geçir. 1. seçenek ilaç ADRENALİN: İntübe hastada titre edilerek 10–50 µg i.v. bolus (damar yolu yoksa 0,5 mg i.m.); 20–30 ml/kg hızlı kristalloid yüklemesi; ikincil olarak antihistaminik ve kortikosteroid.`
      };
    }

    // 2. Atemwegsmanagement & Beatmung
    if (category.includes('Atemweg')) {
      return {
        question_de: 'Der Prüfer interveniert: "Nach Narkoseeinleitung gelingt die Maskenbeatmung nur mit Mühe (SpO2 fällt auf 82%). Die direkte Laryngoskopie zeigt Cormack-Lehane Grad IV. Wie lautet Ihre strukturierte Eskalation nach dem DGAI-Stufenplan bis Plan D?"',
        question_tr: 'Jüri müdahale ediyor: "Anestezi indüksiyonu sonrası maske ventilasyonu güçlükle sağlanabiliyor (SpO2 %82\'ye düşüyor). Doğrudan laringoskopide Cormack-Lehane Evre IV görülüyor. DGAI basamaklı planına göre Plan D\'ye kadar yapılandırılmış eskalasyonunuz nedir?"',
        answer_de: `Strukturierte Eskalation nach dem DGAI-Stufenplan "Schwieriger Atemweg":
• Plan A (Optimierung Maskenbeatmung & Laryngoskopie):
  - Ruf nach Hilfe ("Atemwegsnotfall!"), 100% O2 mit High-Flow.
  - Zweihändiger C-E-Griff mit Esmarch-Handgriff, Guedel- oder Wendl-Tubus einlegen.
  - Sofortiger Wechsel auf Videolaryngoskopie (z. B. hyperangulierter Spatel wie McGrath/C-MAC) kombiniert mit vorgebogenem Bougie / Führungsstab.
  - Maximal 2–3 vorsichtige Intubationsversuche zur Vermeidung von Larynxödem und Blutung.
• Plan B (Supraglottischer Atemweg / SGA):
  - Wenn Intubation fehlschlägt: Platzierung einer Larynxmaske (LMA) der 2. Generation (mit gastralem Absaugkanal, z. B. Supreme, ProSeal, Ambu AuraGain) oder eines Larynxtubus.
  - Bei suffizienter SGA-Ventilation: Oxygenierung gerettet ("Can Ventilate, Cannot Intubate").
• Plan C (Aufwachen lassen / Wake-up):
  - Bei elektiven Eingriffen und stabiler SGA-Ventilation: Narkosezufuhr stoppen, Muskelrelaxierung sofort antagonisieren (Sugammadex 16 mg/kg i.v. bei Rocuronium für blitzschnelle Reversierung), Patient erwachen lassen.
• Plan D (Cannot Intubate, Cannot Oxygenate - CICO / eFONA):
  - Gelingt weder Intubation noch SGA-Beatmung (SpO2 stürzt weiter ab, CICO-Notfall): Sofortiger chirurgischer Notfallzugang zur Trachea (emergency Front-of-Neck Access - eFONA).
  - Skalpell-Bougie-Tubus-Technik am Ligamentum cricothyroideum:
    1. Skalpell quer durch Lig. cricothyroideum führen.
    2. Klinge um 90° nach kaudal drehen zur Spreizung des Spalts.
    3. Bougie entlang der Klinge in die Trachea vorschieben (Rastung an Knorpelspangen spüren).
    4. Gecufften Endotrachealtubus (Größe 6,0 mm ID) über den Bougie vorschieben, Cuff blocken, Beatmung konnektieren und Kapnographie verifizieren.`,
        answer_tr: `DGAI "Zor Havayolu" Kılavuzuna Göre Basamaklı Eskalasyon:
• Plan A (Maske & Laringoskopi Optimizasyonu):
  - Yardım çağır ("Havayolu acili!"), yüksek akımlı %100 O2 ver.
  - İki elle C-E tutuşu ve Esmarch manevrası, uygun Guedel veya Wendl kanülü yerleştir.
  - Doğrudan Videolaringoskopiye geç (McGrath/C-MAC hiperangüle bleyd) ve önceden bükülmüş buji/stile kullan.
  - Ödem ve travmayı önlemek için en fazla 2–3 entübasyon denemesiyle sınırla.
• Plan B (Supraglottik Havayolu / SGA):
  - Entübasyon başarısız olursa: Mide drenaj kanallı 2. nesil Laringeal Maske (LMA Supreme, ProSeal, AuraGain) veya Laringeal Tüp yerleştir.
  - SGA ile ventilasyon sağlanırsa oksijenasyon kurtarılmış olur ("Havalandırılabilir, Entübe Edilemez").
• Plan C (Uyandırma):
  - Elektif ameliyatlarda ve SGA ile hasta stabilse: Anesteziyi kes, kas gevşemesini hızla geri çevir (Rokuronyum için acil kurtarma dozu Sugammadeks 16 mg/kg i.v.), hastayı uyandır.
• Plan D (Entübe Edilemez, Havalandırılamaz - CICO / eFONA):
  - Maske ve SGA ile havalandırma sağlanamazsa: Acil cerrahi havayolu (eFONA) basamağına geçilir.
  - Krikotiroid ligaman üzerinden Skalpel-Buji-Tüp tekniği:
    1. Krikotiroid membrana transvers skalpel kesisi yap.
    2. Bıçağı 90° kaudale çevirerek aralığı açık tut.
    3. Buji kılavuzunu trakeya içine ilerlet (halkaları hisset).
    4. 6.0 mm kafli endotrakeal tüpü buji üzerinden kaydır, kafi şişir ve kapnografi ile doğrula.`
      };
    }

    // 3. Klinische Chemie & Elektrolyte
    if (category.includes('Chemie') || category.includes('Elektrolyt')) {
      return {
        question_de: 'Der Prüfer hakt nach: "Das Serum-Kalium steigt im Labor auf 6,8 mmol/l mit QRS-Verbreiterung im EKG. Nennen Sie exakt die Reihenfolge und Dosierung der medikamentösen Notfallmaßnahmen!"',
        question_tr: 'Jüri sorguluyor: "Laboratuvarda serum potasyumu 6,8 mmol/l\'ye yükseliyor ve EKG\'de QRS genişlemesi görülüyor. İlaçlı acil müdahalelerin tam sırasını ve dozlarını belirtiniz!"',
        answer_de: `Strikte 3-Stufen-Notfalltherapie der schweren Hyperkaliämie:
1. Membranstabilisierung (SOFORT - Wirkeintritt in 1–3 Minuten):
   • Calciumgluconat 10%: 10 ml i.v. langsam über 2–3 Minuten (oder Calciumchlorid 10% 5–10 ml über ZVK).
   • Rationale: Hebt das Schwellenpotenzial der Herzmuskelzelle an und schützt das Myokard sofort vor Kammerflimmern und Asystolie (Achtung: Senkt NICHT den Kaliumwert!).
   • Bei anhaltenden EKG-Auffälligkeiten nach 5–10 Minuten repetieren!
2. Kalium-Shift nach intrazellulär (Wirkeintritt in 15–30 Minuten):
   • Glukose-Insulin-Infusion: 25 g Glukose (z. B. 125 ml Glukose 20%) + 10 IE Normalinsulin (Altinsulin) i.v. über 30 Minuten infundieren. Stündliche Blutzuckerkontrolle zwingend!
   • Beta-2-Sympathomimetika: Salbutamol 10–20 mg vernebeln oder 0,5 mg langsam i.v. (stimuliert Na+/K+-ATPase).
   • Natriumbicarbonat 8,4%: 50–100 ml i.v. langsam (nur bei begleitender metabolischer Azidose und gesicherter Ventilation indiziert). Milde Hyperventilation (Ziel-PaCO2 30–35 mmHg).
3. Forcierte Kalium-Elimination aus dem Organismus:
   • Schleifendiuretika: Furosemid 40–80 mg i.v. (bei erhaltener Nierenfunktion und Euvolämie).
   • Kationenaustauscherharze: Lokelma (Natrium-Zirkonium-Cyclosilikat) 10 g p.o. oder Resonium.
   • Ultima Ratio: Akute Hämodialyse / Hämofiltration bei Nierenversagen, Anurie oder refraktärem Verlauf.`,
        answer_tr: `Ağır Hiperkalemide 3 Aşamalı Acil Tedavi:
1. Kardiyak Membran Stabilizasyonu (ANINDA - 1–3 dakika içinde etki):
   • Kalsiyum glukonat %10: 10 ml i.v. yavaşça 2–3 dakika içinde (veya santral yoldan Kalsiyum klorür %10 5–10 ml).
   • Rasyonel: Miyokard hücre eşik potansiyelini yükselterek ventriküler fibrilasyon ve arresti önler (Potasyum seviyesini düşürmez!).
   • EKG bozukluğu sürerse 5–10 dakika sonra tekrarla!
2. Potasyumun Hücre İçine Kaydırılması (15–30 dakika içinde etki):
   • Glukoz-İnsülin İnfüzyonu: 25 g Glukoz (%20 Dekstroz 125 ml) + 10 Ü Kristalize Normal İnsülin i.v. 30 dakikada verilir. Kan şekeri takibi şart!
   • Beta-2 Agonist: Salbutamol 10–20 mg nebül veya yavaş i.v. (Na+/K+ ATPazı uyarır).
   • Sodyum Bikarbonat %8,4: 50–100 ml i.v. (asidoz varlığında ve ventilasyon sağlandığında). Hafif hiperventilasyon (hedef PaCO2 30–35 mmHg).
3. Potasyumun Vücuttan Uzaklaştırılması:
   • Kıvrım Diüretiği: Furosemid 40–80 mg i.v. (idrar çıkışı varsa).
   • Potasyum Bağlayıcı Reçineler: Lokelma 10 g veya Resonium.
   • Kesin Çözüm: Anüri veya dirençli hiperkalemide acil Hemodiyaliz!`
      };
    }

    // 4. Pharmakologie & Toxikologie / LAST
    if (category.includes('Pharmakologie') || category.includes('Toxikologie')) {
      return {
        question_de: 'Der Prüfer stellt eine Komplikation: "Unmittelbar nach Injektion klagt der Patient über periorales Kribbeln, gefolgt von einem generalisierten Krampfanfall. Welcher Notfall liegt vor und wie dosieren Sie das spezifische Antidot?"',
        question_tr: 'Jüri bir komplikasyon sunuyor: "Enjeksiyondan hemen sonra hasta perioral karıncalanmadan şikayet ediyor, ardından jeneralize nöbet gelişiyor. Hangi acil durum söz konusudur ve spesifik antidotu nasıl dozlarsınız?"',
        answer_de: `Diagnose: Lokalanästhetika-induzierte Systemtoxizität (LAST - Local Anesthetic Systemic Toxicity).
Leitliniengerechte Notfallmaßnahmen & Lipid-Rescue (DGAI / ASRA):
1. Akutmaßnahmen:
   • Lokalanästhetika-Zufuhr SOFORT STOPPEN! Hilfe anfordern, LAST-Rescue-Kit ("Lipid-Box") anfordern.
   • 100% Sauerstoff, zügige Atemwegssicherung (Hypoxie und Azidose verstärken die Kardiotoxizität!).
   • Krampfanfall durchbrechen: Midazolam 0,05–0,1 mg/kg i.v. titriert (2–5 mg). Propofol nur sehr zurückhaltend und niedrig dosiert wegen Gefahr zusätzlicher Myokarddepression.
2. Spezifisches Antidot (Lipidemulsion 20%, z. B. Intralipid® 20%):
   • Bolus: 1,5 ml/kg KG i.v. über 1 Minute (ca. 100 ml beim 70-kg-Patienten).
   • Erhaltungsinfusion: 0,25 ml/kg KG/min kontinuierlich (ca. 1000 ml/h).
   • Bei therapierefraktärer Instabilität / CPR: Bolus nach 3–5 min bis zu 2-mal wiederholen und Infusionsrate auf 0,5 ml/kg/min verdoppeln.
   • Maximale Gesamtdosis: 10–12 ml/kg in den ersten 30 Minuten nicht überschreiten!
3. Reanimation Besonderheiten:
   • Adrenalin NIEDRIG dosieren (< 1 µg/kg Bolus, z. B. 10–50 µg statt 1 mg!), um ventrikuläre Tachyarrhythmien zu vermeiden.
   • KONTRAINDIZIERT: Vasopressin, Calciumkanalblocker, Betablocker, Lokalanästhetika (Lidocain!).
   • Prolongierte CPR durchführen: Reanimation mindestens 60 Minuten aufrechterhalten, da Lipidemulsion das Toxin über Zeit extrahiert.`,
        answer_tr: `Tanı: Lokal Anestezik Sistemik Toksisitesi (LAST).
Kılavuzlara Uygun Acil Müdahale ve Lipid Tedavisi:
1. İlk Girişimler:
   • Lokal anestezik enjeksiyonunu DERHAL DURDUR! Ekibi çağır, Lipid Kurtarma Kiti'ni getirt.
   • %100 Oksijen desteği sağla, havayolunu emniyete al (hipoksi ve asidoz kardiyotoksisiteyi katlar).
   • Nöbeti sonlandır: Titre edilerek Midazolam 2–5 mg i.v. (propofolden kardiyak depresyon riski nedeniyle kaçın).
2. Spesifik Antidot (%20 Lipid Emülsiyonu - Intralipid 20%):
   • Başlangıç Bolusu: 1,5 ml/kg i.v. 1 dakika içinde (70 kg hasta için ~100 ml).
   • İdame İnfüzyon: 0,25 ml/kg/dk sürekli infüzyon.
   • Şok veya arrest sürerse: Bolusu 3–5 dakika arayla en fazla 2 kez tekrarla ve idame hızını 0,5 ml/kg/dk'ya çıkar.
   • Maksimum doz: İlk 30 dakikada toplam 10–12 ml/kg'ı aşma!
3. Kardiyak Arrest Yönetimi:
   • Adrenalin dozunu DÜŞÜK tut (< 1 µg/kg, örn. 10–50 µg bolus; 1 mg standart doz aritmiyi tetikler!).
   • KONTRENDİKE: Vazopressin, kalsiyum kanal blokerleri, beta blokerler ve Lidokain!
   • Uzamış KPR: Lipid bağlanması zaman aldığından resüsitasyonu en az 60 dakika sürdür.`
      };
    }

    // 5. Säure-Basen-Haushalt & Blutgase
    if (category.includes('Säure') || category.includes('Blutgase')) {
      return {
        question_de: 'Der Prüfer legt Ihnen eine BGA vor: "pH 7,12, PaCO2 62 mmHg, PaO2 58 mmHg, BE -8 mmol/l, Laktat 4,8 mmol/l. Welche kombinierte Störung liegt vor und wie priorisieren Sie Ihre therapeutischen Sofortschritte?"',
        question_tr: 'Jüri bir kan gazı sunuyor: "pH 7,12, PaCO2 62 mmHg, PaO2 58 mmHg, BE -8 mmol/l, Laktat 4,8 mmol/l. Hangi kombine bozukluk mevcuttur ve acil tedavi adımlarınızı nasıl önceliklendirirsiniz?"',
        answer_de: `Diagnose: Kombinierte schwere respiratorische und metabolische Azidose mit Laktatazidose bei ventilatorischer Insuffizienz und peripherer Gewebehypoxie.
Priorisierte Therapiestruktur:
1. Respiratorische Sofortkorrektur (PaCO2 senken & Hypoxämie beheben):
   • 100% Sauerstoff (FiO2 1,0).
   • Bei Spontanatmung: Sofortige NIV oder endotracheale Intubation.
   • Bei Beatmung: Minutenventilation steigern (Atemfrequenz anheben, Tidalvolumen 6 ml/kg PBW optimieren), um das PaCO2 kontrolliert auf 35–40 mmHg abzuhemen. PEEP adäquat titrieren.
2. Hämodynamische Kausaltherapie (Gewebeperfusion wiederherstellen):
   • Vasopressor: Noradrenalin-Perfusor zur Sicherung des Organperfusionsdrucks (Ziel-MAP ≥ 65 mmHg).
   • Gezielte Volumentherapie mit balancierten Kristalloiden (keine hyperchlorämische NaCl 0,9%!) zur Beseitigung der anaeroben Laktatproduktion.
3. Differenzierte Indikation für Natriumbicarbonat:
   • Natriumbicarbonat 8,4% (50–100 mmol) NUR erwägen bei pH < 7,15 und NACH Sicherstellung einer ausreichenden alveolären Ventilation, da durch die Pufferung CO2 entsteht (HCO3- + H+ ↔ H2CO3 ↔ H2O + CO2), das zwingend abgeatmet werden muss, um eine intrazelluläre paradoxe Azidose zu verhindern!`,
        answer_tr: `Tanı: Ventilatör yetmezliği ve doku hipoperfüzyonuna bağlı kombine ağır respiratuar ve laktik asidoz.
Öncelikli Tedavi Basamakları:
1. Solunumsal Acil Düzeltme (CO2 atılımı ve hipokseminin giderilmesi):
   • %100 Oksijen (FiO2 1,0).
   • Spontan soluyorsa acil NİV veya endotrakeal entübasyon.
   • Ventilatörde ise dakika ventilasyonunu artırarak (solunum sayısı ve Vt 6 ml/kg PBW optimizasyonu) PaCO2'yi kontrollü şekilde 35–40 mmHg'ye düşür.
2. Hemodinamik Kausal Tedavi (Doku perfüzyonunun sağlanması):
   • Noradrenalin perfüzörü ile hedef MAP ≥ 65 mmHg sağlanması.
   • Dengeli kristaloidlerle hedefe yönelik volüm replasmanı (anaerobik laktat üretimini kırmak için).
3. Sodyum Bikarbonat Endikasyonu:
   • Yalnızca pH < 7,15 ise ve MUTLAKA alveoler ventilasyon güvenceye alındıktan sonra düşünülmelidir; çünkü bikarbonat tamponlaması CO2 üretir ve bu CO2 atılamazsa hücre içi paradoksal asidoz derinleşir!`
      };
    }

    // 6. Kinderanästhesie & Pädiatrie
    if (category.includes('Kinder') || category.includes('Pädiatrie')) {
      return {
        question_de: 'Der Prüfer interveniert im Saal: "Unmittelbar nach Extubation eines 3-jährigen Kindes kommt es zu Stridor, thorakalen Einziehungen und die SpO2 stürzt auf 72% ab bei Bradykardie von 45/min. Wie lautet Ihr Notfallalgorithmus?"',
        question_tr: 'Jüri müdahale ediyor: "3 yaşındaki bir çocuğun ekstübasyonundan hemen sonra stridor, göğüs çekilmeleri gelişiyor ve SpO2 %72\'ye, kalp hızı 45/dk\'ya düşüyor. Acil durum algoritmanız nedir?"',
        answer_de: `Diagnose: Akuter Laryngospasmus mit bedrohlicher hypoxischer Bradykardie.
Stufenplan:
1. Sofortmaßnahmen:
   • 100% O2 mit dicht sitzender Maske und CPAP (APL-Ventil auf 15–20 cmH2O zudrehen, kontinuierlicher Überdruck sprengt den Spasmus).
   • Larson-Handgriff ("Laryngospasm notch"): Beidseitig kräftiger Druck mit den Mittelfingern in die Grube hinter dem aufsteigenden Unterkieferast (Processus mastoideus / Kieferwinkel) nach anterior-medial.
   • Rachenraum vorsichtig von Blut/Sekret absaugen (keine tiefe mechanische Reizung der Glottis!).
2. Medikamentöse Eskalation:
   • Wenn Spasmus persistiert: Propofol-Bolus 0,5–1,0 mg/kg i.v. zur Spasmusdurchbrechung.
3. K.O.-Kriterium bei Bradykardie:
   • Fällt HF < 60/min oder droht Asystolie: ZWINGEND Succinylcholin (0,5–1,0 mg/kg i.v. oder 3–4 mg/kg i.m.) ZUSAMMEN MIT ATROPIN (0,02 mg/kg i.v., Mindestdosis 0,1 mg)!
   • Niemals Succinylcholin ohne Atropin beim hypoxischen Kleinkind geben (Gefahr des vagalen Herzstillstands!).
   • Re-Intubation mit gecufftem Tubus (Größe: Alter/4 + 3,5 = 3/4 + 3,5 = 4,0 oder 4,5 mm ID).`,
        answer_tr: `Tanı: Hipoksik bradikardi ile seyreden akut laringospazm (Pediyatrik acil!).
Basamaklı Müdahale Planı:
1. İlk Müdahaleler:
   • Sıkı oturan maske ile %100 O2 ve sürekli CPAP (APL valfini 15–20 cmH2O'ya sıkarak spazmı aşmak).
   • Larson manevrası: Mastoid çıkıntı arkası çene köşesine iki elle derin bası uygulayarak laringospazmı kırmak.
   • Nazikçe farenksteki sekresyonu aspire etmek.
2. İlaçlı Kademeli Yaklaşım:
   • Spazm çözülmezse düşük doz Propofol (0,5–1 mg/kg i.v.).
3. Hayati K.O. Kriteri:
   • Kalp hızı < 60/dk altına inerse: Süksinilkolin (0,5–1,0 mg/kg i.v.) MUTLAKA ATROPİN (0,02 mg/kg i.v., min 0,1 mg) ile birlikte uygulanmalıdır! Atropinsiz süksinilkolin vagal asistoliye yol açar.
   • Kafli tüple re-entübasyon (Tüp çapı = Yaş/4 + 3,5).`
      };
    }

    // 7. Regionalanästhesie
    if (category.includes('Regional')) {
      return {
        question_de: 'Der Prüfer hakt nach: "Bei Anlage einer interskalenären Plexusblockade klagt der Patient plötzlich über Heiserkeit, Atemnot und Sie bemerken eine Ptosis und Miosis einseitig. Welche Nerven sind tangiert und wie klären Sie den Patienten auf?"',
        question_tr: 'Jüri sorguluyor: "İnterskalen blok uygulaması sırasında hasta aniden ses kısıklığı, nefes darlığı tarifliyor ve tek taraflı pitozis ile miyozis fark ediyorsunuz. Hangi sinirler etkilenmiştir ve hastayı nasıl aydınlatırsınız?"',
        answer_de: `Anatomische Ursachen & Betroffene Nerven:
1. Horner-Syndrom (Ptosis, Miosis, Enophthalmus):
   • Ursache: Akzidentelle Mitblockade des zervikalen Truncus sympathicus / Ganglion stellatum durch nach medial diffundierendes Lokalanästhetikum.
2. Heiserkeit & Klossgefühl:
   • Ursache: Blockade des N. laryngeus recurrens (Ast des N. vagus) mit einseitiger Stimmlippenparese.
3. Atemnot & verminderte Lungenbelüftung:
   • Ursache: 100%ige ipsilaterale N. phrenicus-Parese (Zwerchfellhochstand) bei anteriorer Diffusion über den M. scalenus anterior.
Vorgehen & Aufklärung:
• Patient sofort beruhigen: Das ist eine bekannte, vollkommen reversible Begleitwirkung und KEINE bleibende Nervenschädigung!
• Oberkörper hochlagern, Sauerstoffinsufflation über Nasenbrille (2–4 l/min).
• Pulsoxymetrie und Atemmuster engmaschig überwachen.
• Bei schweren vorbestehenden pulmonalen Vorerkrankungen (schwere COPD, Lungenfibrose) ist die interskalenäre Blockade wegen des Phrenicus-Ausfalls kontraindiziert.`,
        answer_tr: `Anatomik Nedenler ve Etkilenen Sinirler:
1. Horner Sendromu (Pitozis, miyozis, enoftalmus): Mediyale yayılan lokal anesteziğin servikal sempatik zinciri / ganglion stellatum'u bloke etmesi.
2. Ses kısıklığı: N. laryngeus recurrens blokajına bağlı tek taraflı vokal kord felci.
3. Nefes darlığı: M. scalenus anterior önünden geçen N. phrenicus'un %100 oranında geçici blokajı sonucu tek taraflı diyafram parezisi.
Yönetim ve Bilgilendirme:
• Hastayı rahatlat: Tamamen geçici, ilacın etkisi geçince düzelecek fizyolojik bir yan etkidir, kalıcı hasar değildir.
• Baş yukarı pozisyon ver, nazal 2–4 l/dk O2 desteği sağla.
• İleri KOAH hastalarında frenik sinir felci nedeniyle interskalen blok kontrendikedir.`
      };
    }

    // 8. Reanimation & Notfallmedizin / ALS
    if (category.includes('Notfall') || category.includes('Reanimation') || category.includes('ALS')) {
      return {
        question_de: 'Der Prüfer konfrontiert Sie: "Mitten im Eingriff meldet der Monitor Kammerflimmern. Nach dem 1. Schock (200 J biphasisch) und 2 Minuten CPR persistiert das Flimmern. Ein Kollege ruft: \'Gib sofort 1 mg Adrenalin!\' Wie entscheiden Sie und warum?"',
        question_tr: 'Jüri yüzleştiriyor: "Ameliyat esnasında monitörde ventriküler fibrilasyon görülüyor. 1. şok (200 J) ve 2 dk KPR sonrası VF sürüyor. Bir meslektaşınız \'Hemen 1 mg Adrenalin yap!\' diyor. Kararınız nedir ve neden?"',
        answer_de: `Entscheidung: KLARES VETO! ("Halt, Stopp! Nach aktuellen ERC-Leitlinien wird nach dem 1. und 2. Schock KEIN Adrenalin verabreicht!").
Begründung & Korrekter Algorithmus:
1. Begründung:
   • Eine zu frühe Adrenalingabe nach dem 1. oder 2. Schock erhöht die myokardiale Sauerstoffschuld und induziert refraktäre Arrhythmien, ohne das Überleben zu verbessern.
2. Korrekte Reanimationsfolge bei schockbarem Rhythmus (VF / pVT):
   • 1. Schock (200 J biphasisch) → Sofort 2 Minuten Herzdruckmassage (100–120/min kontinuierlich).
   • Rhythmusanalyse: Persistierendes VF → 2. Schock abgeben → Sofort 2 Minuten CPR!
   • Rhythmusanalyse: Persistierendes VF → 3. SCHOCK abgeben → JETZT ERST:
     - Adrenalin 1 mg i.v./i.o. verabreichen (dann alle 3–5 min / jeden 2. Zyklus wiederholen).
     - Amiodaron 300 mg i.v. Bolus (oder Lidocain 100 mg i.v. als Alternative). Nach dem 5. Schock nochmals Amiodaron 150 mg i.v.
3. Reversible Ursachen (4Hs & HITS) parallel abarbeiten:
   • Hypoxie, Hypovolämie, Hypo-/Hyperkaliämie, Hypo-/Hyperthermie.
   • Herzbeuteltamponade, Intoxikation, Thromboembolie, Spannungspneumothorax.`,
        answer_tr: `Karar: KESİN VETO! ("Durun! ERC kılavuzlarına göre 1. ve 2. şoktan sonra Adrenalin KESİNLİKLE VERİLMEZ!").
Gerekçe ve Doğru Algoritma:
1. Gerekçe: Erken adrenalin miyokardiyal oksijen tüketimini artırır ve dirençli VF'yi tetikler.
2. Şoklanabilir Ritimde Doğru Sıralama:
   • 1. Şok (200 J) → Kesintisiz 2 dakika KPR.
   • Ritim kontrolü: VF sürüyor → 2. Şok → Kesintisiz 2 dakika KPR.
   • Ritim kontrolü: VF sürüyor → 3. ŞOK → İŞTE ŞİMDİ İLK KEZ:
     - Adrenalin 1 mg i.v. (ardından her 3–5 dakikada bir).
     - Amiodaron 300 mg i.v. bolus (5. şok sonrası 150 mg tekrar).
3. 4H ve 4T geri döndürülebilir nedenleri dışla.`
      };
    }

    // 9. Intensivmedizin & Sepsis
    if (category.includes('Intensiv') || category.includes('Sepsis')) {
      return {
        question_de: 'Der Prüfer verschärft die Lage: "Auf der Intensivstation entwickelt der Patient im septischen Schock trotz 30 ml/kg Kristalloiden und Noradrenalin (0,4 µg/kg/min) einen MAP von nur 52 mmHg und Laktat 5,2 mmol/l. Welcher Zweitlinien-Vasopressor ist indiziert und wie dosieren Sie ihn?"',
        question_tr: 'Jüri durumu zorlaştırıyor: "Yoğun bakımda septik şoktaki hastada 30 ml/kg sıvı ve noradrenalin (0,4 µg/kg/dk) rağmen MAP 52 mmHg ve laktat 5,2 mmol/l kalıyor. Hangi 2. basamak vazopressör endikedir ve nasıl dozlarsınız?"',
        answer_de: `Leitlinien-Therapie nach Surviving Sepsis Campaign (SSC):
1. Zweitlinien-Vasopressor der Wahl:
   • Vasopressin (Argipressin) hinzufügen!
   • Dosierung: Fixe Laufrate von 0,03 I.E./min (wird NICHT titriert!).
   • Rationale: Durch relative Vasopressin-Defizienz bei Sepsis kommt es zu deutlicher Vasokonstriktion über V1-Rezeptoren und drastischer Einsparung von Noradrenalin.
2. Ergänzende Maßnahmen bei vasopressor-refraktärem Schock:
   • Hydrocortison: 200 mg/Tag i.v. (entweder kontinuierlich 8,3 mg/h oder 50 mg alle 6h i.v.) zur Behebung der relativen Nebennierenrindeninsuffizienz.
   • Bei myokardialer Dysfunktion (erhöhte Füllungsdrücke, LVEF erniedrigt im TTE): Dobutamin-Perfusor (2–10 µg/kg/min) zuschalten.
3. Kardinalfehler vermeiden:
   • Keine synthetischen Kolloide (HES / Gelatine) nachgeben (Nephrotoxizität und erhöhte Mortalität!).
   • Kein weiteres unkontrolliertes "Überwässern" nach den initialen 30 ml/kg (Gefahr von Lungenödem, Bauchkapselödem, Organstauung).
   • Ziel-MAP strikt ≥ 65 mmHg halten!`,
        answer_tr: `Surviving Sepsis Kılavuzuna Göre Yaklaşım:
1. Seçilecek 2. Basamak Vazopressör:
   • Vazopressin (Argipressin) eklenmelidir!
   • Doz: 0,03 Ü/dk SABİT HIZDA (titre edilmez!).
   • Rasyonel: V1 reseptörleri üzerinden vazokonstriksiyon sağlayarak noradrenalin ihtiyacını dramatik biçimde azaltır.
2. Dirençli Şokta Ek Tedaviler:
   • Hidrokortizon 200 mg/gün i.v. (rölatif adrenal yetmezliği düzeltmek için).
   • Miyokardiyal disfonksiyon varsa Dobutamin (2–10 µg/kg/dk) infüzyonu.
3. Hatalardan Kaçınma: Sentetik kolloidlerden (HES) kesinlikle kaçın, aşırı sıvı yüklemesi yapma, hedef MAP ≥ 65 mmHg koru.`
      };
    }

    // 10. Transfusionsmedizin & Hämostaseologie
    if (category.includes('Transfusion') || category.includes('Hämostase')) {
      return {
        question_de: 'Der Prüfer fordert Sie heraus: "Bei intraoperativer Massivblutung zeigt das ROTEM: EXTEM CT normal, aber FIBTEM A10 nur 6 mm. Der Chirurg fordert sofort 4 FFP. Wie lautet Ihre gezielte Gerinnungstherapie nach aktuellen Leitlinien?"',
        question_tr: 'Jüri meydan okuyor: "Masif intraoperatif kanamada ROTEM sonucu: EXTEM CT normal, ancak FIBTEM A10 yalnızca 6 mm. Cerrah acilen 4 ünite TDP istiyor. Güncel kılavuzlara göre hedefe yönelik kanama yönetiminiz nedir?"',
        answer_de: `Entscheidung: Widerspruch gegen die blinde FFP-Gabe!
Begründung & Gezielter ROTEM-Algorithmus:
1. Rationale:
   • FIBTEM A10 von 6 mm entspricht einer kritischen Hypofibrinogenämie (< 1,5 g/l).
   • FFP enthalten pro Beutel nur ca. 1,5–2,0 g Fibrinogen in großem Volumen (~250–300 ml). Um 4 g Fibrinogen zuzuführen, müssten 2 Liter FFP transfundiert werden → fatale Hypervolämie mit Rechtsherzüberlastung (TACO) oder immunologischer Lungenschädigung (TRALI) und Verdünnungskoagulopathie!
2. Gezielte Substitution:
   • Fibrinogenkonzentrat: Sofort 2–4 g i.v. (Faustformel: Erhöhung des FIBTEM A10 um 2 mm pro 1 g Fibrinogen beim 70-kg-Patienten; Ziel-FIBTEM A10 ≥ 10–12 mm).
   • Tranexamsäure: 1–2 g i.v. als Kurzinfusion über 10 min (falls noch nicht erfolgt, zwingend innerhalb der ersten 3 Stunden nach Blutungsbeginn zur Vermeidung von Hyperfibrinolyse).
3. Kalzium- und Temperaturkontrolle:
   • Ionisiertes Kalzium zwingend > 1,1–1,2 mmol/l halten (Calciumgluconat/Calciumchlorid i.v. bei Zitratbelastung durch EK-Gabe).
   • Körperkerntemperatur > 36,0 °C durch aktive Wärmematten und Blutwärmer sichern.`,
        answer_tr: `Karar: Körü körüne TDP verilmesine VETO!
Gerekçe ve Hedefe Yönelik Tedavi:
1. Rasyonel: FIBTEM A10 = 6 mm kritik hipofibrinojenemiyi (< 1,5 g/l) gösterir. TDP düşük fibrinojen içerir ve hacim yüklenmesine (TACO/TRALI) yol açar.
2. Spesifik Tedavi:
   • Fibrinojen konsantresi: Anında 2–4 g i.v. (Hedef FIBTEM A10 ≥ 10–12 mm).
   • Traneksamik asit: 1–2 g i.v. (ilk 3 saatte hiperfibrinolizi önlemek için).
3. Kalsiyum ve Sıcaklık: İyonize kalsiyum > 1,1 mmol/l ve vücut sıcaklığı > 36 °C tutulmalıdır.`
      };
    }

    // 11. Geburtshilfliche Anästhesie
    if (category.includes('Geburt') || category.includes('Sectio')) {
      return {
        question_de: 'Der Prüfer schlägt vor: "Bei einer Eklampsie mit generalisiertem Krampfanfall und RR 210/120 mmHg rät die Hebamme zur schnellen Gabe von 10 mg Diazepam. Wie reagieren Sie und was ist die evidenzbasierte Therapie?"',
        question_tr: 'Jüri öneriyor: "Eklampsi nöbeti geçiren ve tansiyonu 210/120 mmHg olan gebede ebe hızla 10 mg diazepam yapılmasını öneriyor. Yanıtınız ve kanıta dayalı tedaviniz nedir?"',
        answer_de: `Entscheidung: Sofortiger Widerspruch gegen Diazepam!
Leitlinienkonzept bei Eklampsie (DGGG/DGAI):
1. Krampfdurchbrechung & -prophylaxe (Mittel der 1. Wahl):
   • Magnesiumsulfat (MgSO4): 4–6 g i.v. als Kurzinfusion über 15–20 Minuten.
   • Anschließend Erhaltungsdosis von 1–2 g/h über Perfusor für mindestens 24 Stunden postpartal.
   • Zwingend am Bett bereithalten: Calciumgluconat 10% (10 ml i.v. langsam) als spezifisches Antidot bei Magnesiumtoxizität (Atemdepression, Reflexverlust).
   • Benzodiazepine sind kontraindiziert bzw. nur absolute Reserve bei refraktärem Status epilepticus, da sie die fetale Depression massiv verstärken und die mütterliche Vigilanz trüben.
2. Blutdrucksenkung:
   • Urapidil: 12,5–25 mg i.v. langsam titriert oder Perfusor (Ziel-RR systolisch 140–160 mmHg, diastolisch 90–105 mmHg; nicht zu tief senken wegen uteroplazentarer Minderperfusion!).
3. Geburtshilfliche Sofortmaßnahmen:
   • Zwingend 15–30° Linksseitenkippung des OP-Tischs zur Entlastung der Vena cava inferior!
   • Zügige Indikationsstellung zur Notsectio (EEZ ≤ 20 min).`,
        answer_tr: `Karar: Diazepam önerisine KESİN RET!
Kılavuzlara Uygun Eklampsi Tedavisi:
1. Nöbet Tedavisi ve Profilaksisi (1. Seçenek):
   • Magnezyum sülfat: 4–6 g i.v. yükleme dozu (15–20 dakikada), ardından 1–2 g/saat idame infüzyon.
   • Antidot Kalsiyum glukonat %10 başucunda hazır bekletilmelidir.
   • Benzodiazepinler fetal solunum depresyonunu artırdığı için kontrendikedir.
2. Tansiyon Kontrolü: Urapidil 12,5–25 mg i.v. yavaş titrasyon (hedef sistolik 140–160 mmHg).
3. Doğum Önlemleri: Vena kava basısını önlemek için masayı 15–30° sola eğ, acil sezaryen hazırlığı yap (EEZ ≤ 20 dk).`
      };
    }

    // 12. Thoraxanästhesie
    if (category.includes('Thorax')) {
      return {
        question_de: 'Der Prüfer simuliert: "Während der Einlungenventilation fällt die SpO2 trotz 100% FiO2 auf 78% ab. Nennen Sie das strukturierte 5-Stufen-Rettungsschema bei akuter OLV-Hypoxämie!"',
        question_tr: 'Jüri simüle ediyor: "Tek akciğer ventilasyonu sırasında %100 FiO2\'ye rağmen SpO2 %78\'e düşüyor. Akut OLV hipoksemisinde 5 basamaklı kurtarma şemasını sayınız!"',
        answer_de: `Strukturiertes 5-Stufen-Hypoxämieschema (Hohn / DGAI):
• Stufe 1: FiO2 an der abhängigen (ventilierten) Lunge sofort auf 1,0 erhöhen. Beatmungsdruck und Tidalvolumen kontrollieren (Vt 4–6 ml/kg PBW).
• Stufe 2: Fiberoptische Tubuslagekontrolle! Bronchoskop über den DLT einführen und Carina sowie Bronchialmanschette inspizieren (häufigste Ursache ist DLT-Dislokation oder Sekretverlegung!).
• Stufe 3: CPAP an die nicht-ventilierte (operierte) Lunge anlegen (2–5 cmH2O mit 100% O2). Das oxygeniert das Shuntblut der kollabierten Lunge, ohne die chirurgische Sicht nennenswert zu behindern!
• Stufe 4: PEEP an der ventilierten Lunge vorsichtig hochtitrieren (5–10 cmH2O) zur Atelektasenrekrutierung (Cave: Zu hoher PEEP leitet Blut in die nicht-ventilierte Shunt-Lunge um!).
• Stufe 5: Wenn SpO2 < 85% persistiert: Sofortige Unterbrechung der Einlungenventilation! Operateur auffordern, die Lunge freizugeben, und Wiederaufnahme der 2-Lungen-Ventilation bis zur Stabilisierung.`,
        answer_tr: `Tek Akciğer Ventilasyonunda 5 Basamaklı Hipoksemi Algoritması:
• 1. Basamak: Havalandırılan akciğere derhal %100 FiO2 ver, Vt 4–6 ml/kg PBW kontrol et.
• 2. Basamak: Fiberoptik bronkoskopi ile çift lümenli tüpün yerini kontrol et (en sık neden dislokasyon veya sekresyondur!).
• 3. Basamak: Havalandırılmayan kollabe akciğere 2–5 cmH2O CPAP uygula (%100 O2 ile şant kanını oksijenlendirir).
• 4. Basamak: Havalandırılan akciğere PEEP (5–10 cmH2O) titre et.
• 5. Basamak: SpO2 < %85 sürerse cerraha haber vererek tek akciğer ventilasyonunu derhal durdur ve iki akciğeri de havalandır.`
      };
    }

    // 13. Neuroanästhesie & ICP
    if (category.includes('Neuro') || category.includes('ICP') || category.includes('SHT')) {
      return {
        question_de: 'Der Prüfer stellt eine Falle: "Bei akutem Schädel-Hirn-Trauma mit ICP 28 mmHg schlägt der Notarzt vor, den MAP auf 60 mmHg zu senken, um die Hirnblutung nicht zu verstärken. Warum führt das zum sofortigen Durchfallen?"',
        question_tr: 'Jüri bir tuzak kuruyor: "KİBAS ve ICP 28 mmHg olan kafa travmalı hastada acil hekimi kanamayı artırmamak için MAP\'ı 60 mmHg\'ye düşürmeyi öneriyor. Bu neden sınavdan anında kalma nedenidir?"',
        answer_de: `Prüfungsfalle & K.O.-Kriterium:
• Physiologie: Der zerebrale Perfusionsdruck (CPP) berechnet sich als: CPP = MAP - ICP.
• Bei einem MAP von 60 mmHg und einem ICP von 28 mmHg beträgt der CPP nur: 60 - 28 = 32 mmHg!
• Die Leitlinien fordern zwingend einen Ziel-CPP von ≥ 60–70 mmHg!
• Ein CPP von 32 mmHg führt zur akuten ischämischen Nekrose des Hirnparenchyms, zerebralem Ödem und fataler Einklemmung im Foramen magnum!
Korrekte Therapiemaßnahmen:
1. MAP sofort mit Noradrenalin auf mindestens 90–100 mmHg anheben, um den CPP > 65 mmHg zu garantieren!
2. Oberkörper 30° hochlagern (venöser Abfluss optimieren, keine Halsvenenstauung).
3. Osmotherapie: Hypertones NaCl (z. B. NaCl 3% Bolus 2 ml/kg) oder Mannitol 20% (0,5–1 g/kg i.v.).
4. Tiefe Sedierung und Analgesie (Propofol/Sufentanil), Normokapnie (PaCO2 35–38 mmHg; keine tiefe Dauerhyperventilation!).`,
        answer_tr: `Tuzak ve K.O. Kriteri:
• Serebral perfüzyon basıncı formülü: CPP = MAP - ICP.
• MAP 60 ve ICP 28 iken CPP yalnızca 32 mmHg olur (Kılavuzlar en az 60–70 mmHg şart koşar!). Bu ölümcül iskemi ve fıtıklaşmaya yol açar.
Doğru Yaklaşım:
1. Noradrenalin ile MAP'ı hemen ≥ 90–100 mmHg seviyesine yükselt.
2. Baş 30° yukarı pozisyon ver, juguler drenajı rahatlat.
3. Osmoterapi: Hipertonik salin (%3 NaCl 2 ml/kg) veya Mannitol %20.
4. Derin sedasyon, normokapni (PaCO2 35–38 mmHg).`
      };
    }

    // 14. Aufwachraum & Postoperative Komplikationen
    if (category.includes('Aufwachraum') || category.includes('Lungenödem')) {
      return {
        question_de: 'Der Prüfer konfrontiert Sie im Aufwachraum: "30 Minuten nach komplikationsloser Extubation entwickelt ein junger muskulöser Patient plötzlich akute Dyspnoe, blutigen schaumigen Auswurf und die SpO2 stürzt auf 76%. Was ist passiert und wie therapieren Sie?"',
        question_tr: 'Jüri derlenme odasında soruyor: "Sorunsuz ekstübasyondan 30 dk sonra genç kaslı bir hastada aniden ağır dispne, kanlı köpüklü balgam gelişiyor ve SpO2 %76\'ya düşüyor. Ne oldu ve nasıl tedavi edersiniz?"',
        answer_de: `Diagnose: Negativdruck-Lungenödem (NPPE - Negative Pressure Pulmonary Edema / Müller-Manöver).
Pathophysiologie:
• Nach Laryngospasmus oder Tubusbiss atmet der muskulöse Patient mit maximaler Inspiration gegen die verschlossene Glottis an.
• Erzeugung massiver intrathorakaler Unterdrücke (bis -50 bis -100 cmH2O) führt zum steilen Anstieg des venösen Rückstroms und Zerreißung der Alveolo-Kapillären-Membran mit massivem transsudativem Permeabilitätsödem.
Therapie:
1. 100% Sauerstoff unter kontinuierlichem CPAP (10–12 cmH2O) oder NIV zur mechanischen Verdrängung des Ödems aus den Alveolen.
2. Oberkörper aufrecht lagern (Vorlastsenkung).
3. Sedierung und Beruhigung (z. B. Morphin 2–5 mg i.v. titriert).
4. Bei schwerer Erschöpfung oder Hypoxie: Sofortige Re-Intubation und invasive PEEP-Beatmung (PEEP 10–14 mbar). Typischerweise rasche Erholung binnen 12–24 Stunden.`,
        answer_tr: `Tanı: Negatif Basınçlı Akciğer Ödemi (NPPE / Müller manevrası).
Patofizyoloji: Laringospazm veya tüp ısırma sonrası kapalı glottise karşı güçlü soluma çabası göğüs içinde aşırı negatif basınç yaratarak alveollere sıvı dolmasına neden olur.
Tedavi:
1. %100 Oksijen ile sürekli CPAP (10–12 cmH2O) veya NİV.
2. Oturur pozisyon (baş yukarı).
3. Titre edilerek morfin i.v. (ön yükü azaltmak için).
4. Yetersiz kalırsa PEEP (10–14 mbar) ile acil re-entübasyon.`
      };
    }

    // 15. Palliativmedizin & Ethik
    if (category.includes('Palliativ') || category.includes('Ethik')) {
      return {
        question_de: 'Der Prüfer fragt vertiefend: "Ein Patient im Sterbeprozess leidet trotz Sauerstoffgabe unter quälender Erstickungsangst. Dürfen Sie Morphin und Midazolam zur Symptomkontrolle titrieren, auch wenn dies möglicherweise den Atemantrieb dämpft? Wie begründen Sie dies ethisch und juristisch?"',
        question_tr: 'Jüri derinleştiriyor: "Ölüm sürecindeki hasta oksijene rağmen boğulma korkusu yaşıyor. Solunum dürtüsünü baskılayabileceğini bilseniz dahi morfin ve midazolam titre eder misiniz? Bunu etik ve hukuki olarak nasıl gerekçelendirirsiniz?"',
        answer_de: `Ethisch-juristische Begründung nach BÄK & BGB:
1. Prinzip der Doppelwirkung (Erlaubte palliative Symptomlinderung):
   • Das primäre, intendierte Behandlungsziel ist die Linderung des unerträglichen Erstickungsleidens und der Todesangst.
   • Eine eventuelle Lebensverkürzung wird als unbeabsichtigte, aber unvermeidbare Nebenwirkung in Kauf genommen (keine strafbare Tötung auf Verlangen nach § 216 StGB).
2. Rechtliche Pflicht zur Leidenslinderung (§ 1901a BGB):
   • Das Vorenthalten von Opioiden aus Furcht vor Atemdepression bei Sterbenden ist ein schwerwiegender Behandlungsfehler und Verstoß gegen das Gebot der Schmerzlinderung!
3. Praktische Durchführung:
   • Morphin i.v. titriert (z.B. 2–5 mg i.v., gefolgt von Perfusor 1–3 mg/h).
   • Midazolam i.v. (1–3 mg/h) zur Anxiolyse.
   • Bei Rasselatmung Butylscopolamin (20 mg s.c./i.v.), kein tiefes tracheales Absaugen!`,
        answer_tr: `BÄK ve Medeni Kanun Çerçevesinde Gerekçelendirme:
1. Çift Etki İlkesi (Palyatif Semptom Kontrolü):
   • Asıl ve hedeflenen amaç boğulma ıstırabı ve ölüm korkusunu dindirmektir.
   • Yaşam süresinin kısalma ihtimali istenmeyen ikincil bir etki olarak kabul edilir (aktif ötenazi değildir, suç teşkil etmez).
2. Ağrıyı Dindirme Zorunluluğu:
   • Solunum baskılanır korkusuyla terminal dönemde morfin vermemek ağır bir hekimlik hatasıdır!
3. Uygulama:
   • Morfin i.v. titrasyonu (2-5 mg bolus, 1-3 mg/saat perfüzör).
   • Anksiyete için Midazolam (1-3 mg/saat).
   • Ölüm hırıltısında Butilskopolamin (20 mg), asla derin aspirasyon yapılmaz!`
      };
    }

    // 16. Geriatrie & Delirmanagement
    if (category.includes('Geriatrie') || category.includes('Delir')) {
      return {
        question_de: 'Der Prüfer fragt: "Auf Station wird ein hochbetagter Patient nach Schenkelhalsfraktur zunehmend apathisch und desorientiert. Die Pflegekraft schlägt Lorazepam zur Nacht vor. Wie bewerten Sie diesen Vorschlag und wie handeln Sie leitliniengerecht?"',
        question_tr: 'Jüri soruyor: "Serviste kalça kırığı ameliyatı geçiren yaşlı hasta giderek apatikleşiyor ve desoryente oluyor. Hemşire gece uyuması için Lorazepam öneriyor. Bu öneriyi nasıl değerlendirir ve kılavuza göre nasıl hareket edersiniz?"',
        answer_de: `Leitliniengerechte Delirtherapie (AWMF / DGAI):
1. K.O.-Kriterium Benzodiazepine:
   • Der Vorschlag, Lorazepam zu geben, ist STRENG KONTRAINDIZIERT (außer bei Alkoholentzug)!
   • Benzodiazepine triggern paradoxe Reaktionen, vertiefen das Delir, erhöhen das Sturzrisiko und steigern die Mortalität!
2. Erkennung des hypoaktiven Delirs:
   • Apathie und Rückzug sind typisch für das letale hypoaktive Delir (CAM / CAM-ICU Score erheben).
3. Sofortiges multimodales Delir-Management:
   • Somatische Trigger behandeln: Harnverhalt sonographieren, Schmerztherapie optimieren (PENG-Block/Nicht-Opioide), Dehydratation und Elektrolyte ausgleichen, Anticholinergika absetzen.
   • Nicht-medikamentös: Brille/Hörgeräte anpassen, Tag-Nacht-Rhythmus, Reorientierung.
   • Medikamentös nur bei Eigengefährdung: Haloperidol 0,5–1 mg oral/i.v. oder Pipamperon.`,
        answer_tr: `Kılavuza Uygun Deliryum Yönetimi:
1. K.O. Kriteri - Benzodiyazepin Yasağı:
   • Lorazepam önerisi KESİNLİKLE YANLIŞTIR (alkol yoksunluğu hariç kontrendikedir)!
   • Benzodiyazepinler paradoksal reaksiyon yapar, deliryumu azdırır ve ölümü artırır!
2. Hipoaktif Deliryum Tanısı:
   • Apatik ve sessiz kalma en tehlikeli hipoaktif deliryum formudur (CAM testi yapın).
3. Çok Yönlü Tedavi:
   • Tetikleyicileri tara: İdrar sondası tak/kontrol et, ağrıyı kes (PENG bloğu), susuzluğu gider, antikolinerjikleri kes.
   • İlaç dışı: Gözlük ve işitme cihazını taktır, gece-gündüz ışık düzeni.
   • İlaç: Gerekirse düşük doz Haloperidol (0,5-1 mg) veya Pipamperon.`
      };
    }

    // 17. Herzschrittmacher & ICD
    if (category.includes('Schrittmacher') || category.includes('ICD')) {
      return {
        question_de: 'Der Prüfer interveniert: "Während des Kautereinsatzes bei einem Patienten mit implantiertem ICD schlägt der Operateur vor, einfach einen Ringmagneten auf das Aggregat zu legen und ohne Rücksprache weiterzuoperieren. Schützt dies einen schrittmacherabhängigen Patienten vollständig?"',
        question_tr: 'Jüri araya giriyor: "ICD\'li bir hastada koter kullanılırken cerrah agregat üzerine bir halka mıknatıs koyup devam etmeyi öneriyor. Bu önlem pace-bağımlı bir hastayı tamamen korur mu?"',
        answer_de: `Sicherheitsmanagement bei ICD & Diathermie (DGAI/DGK):
1. Das K.O.-Kriterium der Magnetauflage beim ICD:
   • NEIN! Beim ICD deaktiviert die Magnetauflage NUR DIE SCHOCKABGABE (Tachyarrhythmie-Erkennung)!
   • Sie schaltet die Schrittmacherfunktion in der Regel NICHT in den asynchronen VOO-Modus!
   • Ein schrittmacherabhängiger Patient erleidet bei Diathermie-Interferenz (Oversensing) weiterhin eine Inhibierung der Stimulation und ASYSTOLIE!
2. Zwingendes Vorgehen bei Schrittmacherabhängigkeit:
   • Vorab-Umprogrammierung durch den Kardiologen per Programmiergerät auf den asynchronen Modus (VOO/DOO).
3. Unverzichtbare Sicherheitsstandards:
   • EXTERNE DEFIBRILLATOR-PADS VOR EINLEITUNG anterior-posterior aufkleben!
   • Bipolaren Kauter bevorzugen, Neutralelektrode am Oberschenkel (Strompfad kreuzt nicht das Aggregat), kurze Kauterstöße (< 5 s).`,
        answer_tr: `ICD ve Koter Güvenlik Standartları:
1. Mıknatıs K.O. Hatası:
   • HAYIR! Mıknatıs ICD'de SADECE ŞOK ÖZELLİĞİNİ kapatır!
   • Cihazı asenkron VOO moduna GEÇİRMEZ! Pace-bağımlı hastada koter paraziti pilden uyarı çıkmasını engelleyerek ASİSTOLİYE yol açar!
2. Pace-Bağımlı Hastada Doğru Yaklaşım:
   • Ameliyattan önce kardiyolog tarafından programlayıcı cihazla asenkron moda (VOO/DOO) ayarlanmalıdır.
3. Zorunlu Güvenlik Önlemleri:
   • İndüksiyondan ÖNCE harici defibrilatör pedleri yapıştırılmalıdır!
   • Mümkünse bipolar koter, nötr plak uyluğa, kısa koter vuruşları (< 5 sn).`
      };
    }

    // 18. Bariatrie & Adipositas permagna
    if (category.includes('Bariatrie') || category.includes('Adipositas')) {
      return {
        question_de: 'Der Prüfer rechnet nach: "Bei einer Patientin mit 150 kg Körpergewicht (Idealgewicht 60 kg) dosieren Sie Rocuronium und Sugammadex sowie das Tidalvolumen. Nach welchen Gewichtsmaßen richten Sie sich jeweils und warum?"',
        question_tr: 'Jüri hesaplatıyor: "150 kg ağırlığındaki bir hastada (ideal kilo 60 kg) Roküronyum, Sugammadeks ve tidal volüm dozlarını hesaplıyorsunuz. Hangi ağırlık ölçüsüne göre hesaplarsınız ve neden?"',
        answer_de: `Pharmakologische Dosierung & Beatmung bei Adipositas permagna:
1. ROCURONIUM: STRIKT NACH IDEALGEWICHT (IBW)!
   • 0,6 mg/kg IBW (bei 60 kg = ~36 mg; RSI: 1,0 mg/kg IBW = ~60 mg).
   • Dosierung nach Ist-Gewicht (150 mg) führt zu massiver Intoxikation und stundenlanger Blockade (K.O.-Kriterium!).
2. SUGAMMADEX: NACH REALEM KÖRPERGEWICHT (TBW)!
   • 2–4 mg/kg TBW (bei 150 kg = 300–600 mg).
   • Sugammadex verteilt sich im gesamten Extrazellulärvolumen und bindet freies Rocuronium 1:1; Unterdosierung nach IBW führt zu Curarisierungs-Rezidiv!
3. TIDALVOLUMEN (Vt): STRIKT NACH IDEALGEWICHT (IBW)!
   • 6–8 ml/kg IBW (~360–480 ml), niemals nach Ist-Gewicht (150 kg x 7 ml = 1.050 ml -> tödliches Barotrauma!).
   • Ausgleich des erhöhten Pmax durch PEEP (10–14 cmH2O) und Rekrutierung.`,
        answer_tr: `Morbid Obezitede Dozlama ve Ventilasyon İlkeleri:
1. ROKÜRONYUM: KESİNLİKLE İDEAL KİLOYA (IBW) GÖRE!
   • 0,6-1,0 mg/kg IBW (60 kg için ~36-60 mg). Gerçek kiloya göre (150 mg) verilirse hasta felç kalır ve uyanamaz!
2. SUGAMMADEKS: GERÇEK VÜCUT AĞIRLIĞINA (TBW) GÖRE!
   • 2-4 mg/kg TBW (150 kg için 300-600 mg). Sugammadeks molekülleri 1:1 bağladığından ideal kiloya göre verilirse yetersiz kalır (blok geri döner!).
3. TİDAL HACİM: KESİNLİKLE İDEAL KİLOYA (IBW) GÖRE!
   • 6-8 ml/kg IBW (~360-480 ml). 150 kg'a göre 1000 ml solutmak barotravma ile akciğeri patlatır!
   • Atelektaziler yüksek PEEP (10-14 cmH2O) ile açılır.`
      };
    }

    // 19. Respirator-Weaning & Tracheotomie
    if (category.includes('Weaning') || category.includes('Tracheotomie')) {
      return {
        question_de: 'Der Prüfer fragt: "Auf der Intensivstation führen Sie einen 30-minütigen SBT durch. Die Atemfrequenz beträgt 36/min, das Tidalvolumen 300 ml. Extubieren Sie diesen Patienten? Wie lautet der RSBI und wann ist eine Dilatationstracheotomie indiziert?"',
        question_tr: 'Jüri soruyor: "Yoğun bakımda 30 dakikalık SBT yapıyorsunuz. Solunum sayısı 36/dk, tidal volüm 300 ml. Bu hastayı ekstübe eder misiniz? RSBI nedir ve ne zaman dilatasyonel trakeostomi endikedir?"',
        answer_de: `Weaning-Evaluation & Tracheotomie-Leitlinie:
1. RSBI-Berechnung (Yang & Tobin):
   • Formel: RSBI = Atemfrequenz (f in 1/min) / Tidalvolumen (Vt in Litern).
   • Rechnung: RSBI = 36 / 0,30 l = 120!
   • Konsequenz: Ein RSBI > 105 belegt eine ineffektive flache Tachypnoe und sagt Weaning-Versagen voraus!
   • Der Patient DARF NICHT EXTUBIERT WERDEN (K.O.-Kriterium)! Beatmungsunterstützung sofort wieder erhöhen.
2. Indikation zur Perkutanen Dilatationstracheotomie (PDT nach Ciaglia):
   • Bei absehbar prolongiertem Weaning (> 10–14 Tage Intubation) oder rezidivierendem Extubationsversagen.
   • Vorteile: Senkung des Atemwegswiderstands/Totraums, Schonung der Stimmlippen, orale Kost, verbesserte Bronchialtoilette.
   • Kontraindikationen beachten: Thrombozytopenie < 50.000/µl, Quick < 50%, lokale Infektion, schwere Hypoxie (PEEP > 10 cmH2O).`,
        answer_tr: `Weaning Değerlendirmesi ve Trakeostomi Kılavuzu:
1. RSBI Hesabı (Yang & Tobin):
   • Formül: RSBI = Solunum Sayısı / Tidal Hacim (Litre).
   • Hesap: RSBI = 36 / 0,30 = 120!
   • Karar: RSBI > 105 ise ekstübasyon başarısızlığı kesindir!
   • HASTA KESİNLİKLE EKSTÜBE EDİLMEZ (K.O. Kriteri)! Ventilasyon desteği derhal artırılır.
2. Perkütan Trakeostomi (PDT Ciaglia) Endikasyonu:
   • 10-14 günü aşan uzamış mekanik ventilasyonda uygulanır.
   • Avantajları: Solunum işini ve ölü boşluğu azaltır, ses tellerini korur, sekresyon temizliğini kolaylaştırır.
   • Kontrendikasyonlar: Trombosit < 50.000/µL, Quick < %50, boyun enfeksiyonu, ağır hipoksi.`
      };
    }

    // 20. Spezielle Schmerztherapie & CRPS
    if (category.includes('CRPS') || category.includes('Schmerz')) {
      return {
        question_de: 'Der Prüfer stellt die Weichen: "Eine Patientin mit Verdacht auf CRPS nach Radiusfraktur klagt über Hyperalgesie und Allodynie. Der Assistenzarzt empfiehlt eine erneute Gipsruhigstellung für 4 Wochen und NSAR. Wie beurteilen Sie diesen Behandlungsplan?"',
        question_tr: 'Jüri vakayı kuruyor: "Kırık sonrası CRPS şüphesi olan hastada hiperaljezi ve allodini var. Asistan hekim 4 hafta tekrar alçıya almayı ve NSAİİ vermeyi öneriyor. Bu tedavi planını nasıl değerlendirirsiniz?"',
        answer_de: `Leitliniengerechte Schmerztherapie & CRPS:
1. Das K.O.-Kriterium der Gipsruhigstellung:
   • Eine erneute Gipsruhigstellung ist STRENGSTENS KONTRAINDIZIERT und ein gravierender Behandlungsfehler!
   • Ruhigstellung aggraviert den Teufelskreis aus sympathischer Fehlregulation, Dystrophie und Gelenkeinsteifung!
2. Begriffliche Differenzierung:
   • Allodynie: Schmerz durch normalerweise schmerzlose Reize (z. B. Wattebausch).
   • Hyperalgesie: Übersteigerte Schmerzreaktion auf normalerweise schmerzhafte Reize (z. B. Nadelstich).
3. Multimodale Stufentherapie:
   • Physiotherapie & Ergotherapie aktiv im schmerzfreien Bereich (Spiegeltherapie).
   • Medikamentös: Pregabalin/Gabapentin gegen neuropathische Schmerzen, Glukokortikoidstoß (Prednisolon 100 mg/Tag ausschleichend) im Frühstadium, Bisphosphonate.
   • Interventionell: Stellatum-Blockade (Ganglion stellatum) zur Sympathikolyse.`,
        answer_tr: `Kılavuza Göre CRPS Ağrı Tedavisi:
1. Alçı K.O. Kriteri:
   • Tekrar alçıya veya atele almak KESİNLİKLE YASAKTIR ve vahim bir hekimlik hatasıdır!
   • Hareketsizlik sempatik distrofiyi alevlendirir ve kalıcı eklem sertliği yapar!
2. Kavramlar:
   • Allodini: Normalde ağrısız uyarana (pamuk dokunması) ağrı yanıtı.
   • Hiperaljezi: Normalde hafif ağrıya abartılı aşırı ağrı yanıtı.
3. Tedavi Basamakları:
   • Ağrısız sınırlar içinde erken fizyoterapi ve ayna tedavisi.
   • İlaç: Pregabalin/Gabapentin, erken dönemde yüksek doz Prednizolon (azaltılarak kesilen), Bifosfonat.
   • Girişimsel: Sempatik blokaj (Stellat gangliyon bloğu).`
      };
    }

    // 21. Hirntoddiagnostik (IHA)
    if (category.includes('Hirntod')) {
      return {
        question_de: 'Der Prüfer fragt: "Auf der Intensivstation soll bei einer Patientin der irreversible Hirnfunktionsausfall (IHA) festgestellt werden. Welche Temperatur, welche Voraussetzungen für den Apnoe-Test und welche ärztlichen Qualifikationen fordert die Richtlinie der Bundesärztekammer (BÄK)?"',
        question_tr: 'Jüri soruyor: "Yoğun bakımda bir hastada beyin ölümü (IHA) tespiti yapılacaktır. BÄK kılavuzuna göre vücut sıcaklığı, apne testi şartları ve hekimlerin nitelikleri neler olmalıdır?"',
        answer_de: `BÄK-Richtlinie zum Nachweis des IHA (Hirntod):
1. Zwingende Voraussetzungen vor der Reflexprüfung:
   • Körperkerntemperatur STRIKT ≥ 35,0 °C (Hypothermie imitiert Hirnstammausfall!).
   • Ausschluss von Sedativa, Opioiden und Muskelrelaxanzien (Relaxometrie TOF zwingend 4/4!).
   • Kreislaufstabilität (systolischer RR ≥ 90 mmHg, MAP ≥ 60 mmHg).
2. Durchführung des Apnoe-Tests:
   • Mindestens 10–15 Minuten 100% O2-Voroxygenierung.
   • Diskonnektion mit trachealer O2-Insufflation (6–8 l/min auf Carinaniveau).
   • Bestätigung des PaCO2-Anstiegs auf mindestens ≥ 60 mmHg (bzw. ΔPaCO2 ≥ 20 mmHg) in der BGA ohne Spontanatmungsbemühungen.
3. Qualifikation der Untersucher (Transplantationsgesetz):
   • ZWEI unabhängige Fachärzte müssen die Untersuchung getrennt durchführen und protokollieren.
   • Mindestens EIN Untersucher MUSS Facharzt für Neurologie oder Neurochirurgie sein!
   • Beide Ärzte dürfen WEDER an der Organentnahme NOCH an der Transplantation beteiligt sein (strikte personelle Trennung)!`,
        answer_tr: `BÄK Beyin Ölümü Kılavuzu:
1. Muayene Öncesi Zorunlu Şartlar:
   • Vücut iç sıcaklığı KESİNLİKLE ≥ 35,0 °C olmalıdır!
   • Sedatif ve kas gevşetici etkisi dışlanmalıdır (TOF testi 4/4 olmalıdır).
   • Tansiyon stabil olmalıdır (sistolik ≥ 90 mmHg, MAP ≥ 60 mmHg).
2. Apne Testi:
   • %100 O2 ile 10-15 dk preoksijenizasyon.
   • Ventilatörden ayırıp trakea içine 6-8 L/dk O2 verilir.
   • Solunum çabası olmadan PaCO2 ≥ 60 mmHg'ye ulaştığı kan gazı ile kanıtlanır.
3. Hekimlerin Nitelikleri:
   • İKİ bağımsız uzman hekim ayrı ayrı muayene edip imzalar.
   • En az bir hekim NÖROLOJİ veya BEYİN CERRAHİSİ uzmanı olmalıdır!
   • İki hekim de organ nakli ve organ alım sürecinde YER ALAMAZ!`
      };
    }

    // 22. Default / Allgemeine Anästhesie
    return {
      question_de: 'Der Prüfer fragt weiter: "Welche pathophysiologischen Mechanismen begründen Ihre Therapiestrategie und welche gravierenden Fehler dürfen Ihnen hier unter keinen Umständen unterlaufen?"',
      question_tr: 'Jüri sormaya devam ediyor: "Tedavi stratejinizi hangi patofizyolojik mekanizmalar gerekçelendirir ve burada hiçbir koşulda yapmamanız gereken vahim hatalar nelerdir?"',
      answer_de: `Prüfer-Erwartungshorizont & Strukturierte Facharzt-Antwort:
1. Pathophysiologische Begründung nach ABCDE:
   • Airway & Breathing: Frühe Sicherung der Oxygenierung und Ventilation zur Vorbeugung sekundärer Hypoxieschäden (Gehirn, Myokard).
   • Circulation: Aufrechterhaltung eines zielgerichteten Organperfusionsdrucks (Ziel-MAP ≥ 65 mmHg) durch balancierte Volumentherapie und frühzeitigen Vasopressoreinsatz (Noradrenalin) vor übermäßiger Volumenüberladung.
2. Die 3 Kardinalfehler & K.O.-Kriterien:
   • 1. Zeitverzögerung lebensrettender Maßnahmen durch unstrukturiertes Handeln ("Treat first what kills first!").
   • 2. Verabreichung absolut kontraindizierter Substanzen (z. B. Kalziumantagonisten bei Maligner Hyperthermie, Benzodiazepine als 1. Wahl bei Eklampsie, Spinalanästhesie bei schwerer Aortenklappenstenose).
   • 3. Fehlende Teamführung und geschlossene Kommunikation (Closed-Loop) im Notfall.`,
      answer_tr: `Uzmanlık Sınavı Yanıtı:
1. ABCDE Patofizyolojik Temellendirme:
   • Oksijenasyon ve ventilasyonun erken güvenceye alınması ile sekonder organ hasarının önlenmesi.
   • Noradrenalin ile hedef MAP ≥ 65 mmHg organ perfüzyon basıncının korunması, aşırı sıvı yüklenmesinden kaçınılması.
2. 3 Vahim Hata ve K.O. Kriteri:
   • 1. Tedavi edilebilir hayati nedenlerin geciktirilmesi.
   • 2. Kontrendike ilaçların verilmesi (MH'de kalsiyum blokeri, eklampside ilk seçenek olarak diazepam verilmesi vb.).
   • 3. Kapalı devre ekip iletişiminin (Closed-loop) uygulanmaması.`
    };
  }

  function getDynamicExaminerComplication(category, stem) {
    return getDynamicExaminerCase(category, stem).question_de;
  }

  function getDynamicExaminerComplicationTR(category, stem) {
    return getDynamicExaminerCase(category, stem).question_tr;
  }

  function generateVerbalFramework(category, stem, answer) {
    const cleanStem = stem.replace(/[\n\r]+/g, ' ').replace(/:$/, '').trim();
    if (category.includes('Atemweg')) {
      return `„Ich priorisiere hier das ABCDE-Schema und sichere primär den Atemweg. Bezüglich der Fragestellung '${cleanStem}' leite ich das strukturierte Vorgehen nach den aktuellen DGAI/DAS-Leitlinien ein und halte unverzüglich das schwierige Atemwegsbesteck bereit.“`;
    } else if (category.includes('Herz') || category.includes('Hämo')) {
      return `„Ich fasse die Situation zusammen: Es liegt eine akute hämodynamische Instabilität vor. Ich sichere sofort Oxygenierung und Gefäßzugänge, titriere Noradrenalin zur Gewährleistung eines adäquaten Perfusionsdrucks (Ziel-MAP ≥ 65 mmHg) und führe eine gezielte Ursachenabklärung durch.“`;
    } else if (category.includes('Chemie') || category.includes('Elektrolyt') || category.includes('Säure')) {
      return `„Als führende Verdachtsdiagnose identifiziere ich eine schwerwiegende Störung der Elektrolyt- und Säure-Basen-Homöostase. Mein therapeutisches Konzept gliedert sich streng in: 1. Kardiale Membranstabilisierung, 2. Kausale Ursachenbehebung und 3. Forcierte Normalisierung unter engmaschiger BGA-Kontrolle.“`;
    } else if (category.includes('Pharmakologie') || category.includes('Notfall')) {
      return `„Ich reagiere unmittelbar auf diesen anästhesiologischen Zwischenfall: Zufuhr potenzieller Trigger sofort stoppen, 100% Sauerstoff applizieren, das Team alarmieren und das spezifische Notfallprotokoll mit der exakten Antidot-Dosierung abrufen.“`;
    } else {
      return `„Bezüglich '${cleanStem}' strukturiere ich meine klinische Antwort in präoperative Risikostratifizierung, intraoperatives Monitoring und zielgerichtete Therapiemaßnahmen nach aktuellen Leitlinien.“`;
    }
  }

  function generateVerbalFrameworkTR(category, stem, answer) {
    if (category.includes('Atemweg')) {
      return '„Burada ABCDE şemasını önceliklendiriyor ve öncelikle havayolunu güvenceye alıyorum. Güncel DGAI/DAS kılavuzlarına göre yapılandırılmış yaklaşımı başlatıyor ve derhal zor havayolu setini hazır bulunduruyorum.“';
    } else if (category.includes('Herz') || category.includes('Hämo')) {
      return '„Durumu özetliyorum: Akut bir hemodinamik instabilite mevcuttur. Derhal oksijenasyonu ve damar yollarını güvenceye alıyor, yeterli perfüzyon basıncını sağlamak için (Hedef MAP ≥ 65 mmHg) noradrenalin titre ediyor ve hedefe yönelik neden araştırması yapıyorum.“';
    } else if (category.includes('Chemie') || category.includes('Elektrolyt') || category.includes('Säure')) {
      return '„Önde gelen ön tanı olarak elektrolit ve asit-baz dengesinde ciddi bir bozukluk tespit ediyorum. Terapötik yaklaşımım kesin olarak 3 aşamaya ayrılır: 1. Kardiyak membran stabilizasyonu, 2. Nedene yönelik tedavi ve 3. Yakın BGA takibi altında hızlandırılmış normalizasyon.“';
    } else if (category.includes('Pharmakologie') || category.includes('Notfall')) {
      return '„Bu anesteziyolojik acil duruma derhal müdahale ediyorum: Potansiyel tetikleyicilerin verilmesini derhal durduruyor, %100 oksijen uyguluyor, ekibi alarma geçiriyor ve tam antidot dozuyla spesifik acil durum protokolünü uyguluyorum.“';
    } else {
      return '„Klinik yanıtımı preoperatif risk sınıflandırması, intraoperatif monitörizasyon ve güncel kılavuzlara göre hedefe yönelik tedavi önlemleri olarak yapılandırıyorum.“';
    }
  }

  function generateChecklist(category, stem, answer, options) {
    const items = [];

    // If multi-choice options exist, generate high-yield points from options
    if (options && options.length > 0) {
      options.slice(0, 6).forEach(opt => {
        const status = opt.is_correct ? '✅ Richtig:' : '❌ Falsch:';
        const expl = opt.explanation_de ? opt.explanation_de.split('.')[0] : opt.text_de;
        items.push(`<strong>${status}</strong> ${opt.text_de} <br><small style="color: var(--text-muted);">${expl}</small>`);
      });
    } else {
      // Split on actual bullets (•), numbered points, or newlines (NEVER on hyphens '-' inside compound words!)
      const rawLines = (answer || '').split(/(?:\r?\n|•)/).map(s => s.trim()).filter(Boolean);
      for (const line of rawLines) {
        // Skip uppercase headers / section titles (e.g. "1. STRUKTURIERTES 5-STUFEN-RETTUNGSSCHEMA BEI OLV-HYPOXÄMIE:")
        if (/^[0-9]+\.\s+[A-ZÄÖÜ\s\-_0-9/]+:?$/.test(line) && line.length < 85) continue;
        if (line.endsWith(':') && line.length < 50 && !line.includes(',') && !line.toLowerCase().includes('stufe')) continue;

        // Clean leading dashes, bullets or step bullets
        const clean = line.replace(/^[•\-\–\—\*\s]+/, '').trim();
        if (clean.length >= 15) {
          items.push(highlightDosagesAndUnits(clean));
        }
      }

      // If bullet extraction produced fewer than 2 items, fallback to sentences
      if (items.length < 2) {
        const sentences = (answer || '').split(/[.!?]+/).map(s => s.trim()).filter(s => s.length > 15);
        if (sentences.length > 0) {
          sentences.slice(0, 6).forEach(s => items.push(highlightDosagesAndUnits(s)));
        } else if (answer) {
          items.push(highlightDosagesAndUnits(answer.substring(0, 180)));
        }
      }
    }

    return items.slice(0, 7);
  }

  function generateChecklistTR(category, stem, answerTR, options) {
    const items = [];

    // If multi-choice options exist, generate high-yield points from Turkish options
    if (options && options.length > 0) {
      options.slice(0, 6).forEach(opt => {
        const status = opt.is_correct ? '✅ Doğru:' : '❌ Yanlış:';
        const txt = opt.text_tr || opt.text_de;
        const expl = opt.explanation_tr ? opt.explanation_tr.split('.')[0] : txt;
        items.push(`<strong>${status}</strong> ${txt} — <small style="color: var(--text-muted);">${expl}</small>`);
      });
    } else {
      const rawLines = (answerTR || '').split(/(?:\r?\n|•)/).map(s => s.trim()).filter(Boolean);
      for (const line of rawLines) {
        // Skip uppercase headers / section titles matching German skipping logic
        if (/^[0-9]+\.\s+[A-ZÄÖÜİŞĞÇ\s\-_0-9/(')]+:?$/i.test(line) && line.length < 85) continue;
        if (line.endsWith(':') && line.length < 50 && !line.includes(',') && !line.toLowerCase().includes('basamak') && !line.toLowerCase().includes('stufe')) continue;

        const clean = line.replace(/^[•\-\–\—\*\s]+/, '').trim();
        if (clean.length >= 15) {
          items.push(clean);
        }
      }

      // If bullet extraction produced fewer than 2 items, fallback to sentences
      if (items.length < 2) {
        const sentences = (answerTR || '').split(/[.!?]+/).map(s => s.trim()).filter(s => s.length > 15);
        if (sentences.length > 0) {
          sentences.slice(0, 6).forEach(s => items.push(s));
        } else if (answerTR) {
          items.push(answerTR.substring(0, 180));
        }
      }
    }

    return items.slice(0, 7);
  }

  function generatePitfalls(category, stem, answer) {
    const text = (stem + ' ' + answer).toLowerCase();

    if (text.includes('maligne hyperthermie') || text.includes('dantrolen')) {
      return '❌ Kardinalfehler (K.O.-Kriterium): Niemals Kalziumantagonisten (z. B. Diltiazem, Verapamil) bei Verdacht auf Maligne Hyperthermie geben – Gefahr des irreversiblen hyperkaliämischen Herzstillstands!';
    } else if (text.includes('last') || text.includes('lokalanästhetik')) {
      return '❌ Kardinalfehler (K.O.-Kriterium): Kein Vasopressin, kein Lidocain, kein Amiodaron bei LAST! Adrenalin nur streng titriert (< 1 µg/kg) dosieren!';
    } else if (text.includes('atemweg') || text.includes('intubat') || text.includes('cico')) {
      return '❌ Kritische Prüfungsfalle: Mehr als 3 Intubationsversuche ohne Optimierung (Videolaryngoskopie/BURP) überschreiten. Bei CICO sofort die Koniotomie einleiten!';
    } else if (text.includes('hyponatriäm') || text.includes('natrium')) {
      return '❌ Kardinalfehler (K.O.-Kriterium): Zu schneller Natriumausgleich bei chronischer Hyponatriämie (> 8–10 mmol/l/24h) birgt die tödliche Gefahr der pontinen Myelinolyse!';
    } else if (text.includes('hyperkaliäm') || text.includes('kalium')) {
      return '❌ Kardinalfehler (K.O.-Kriterium): Gabe von Succinylcholin bei bekannter Hyperkaliämie oder Verbrennungen > 24h (Gefahr des Asystolie-Stillstands)!';
    } else if (text.includes('spannungspneumothorax')) {
      return '❌ Kardinalfehler (K.O.-Kriterium): PEEP-Erhöhung bei V.a. Spannungspneumothorax verschärft den Kreislaufstillstand – sofort Nadel- bzw. Minithorakotomie durchführen!';
    } else {
      return '❌ Kritische Prüfungsfalle: Unstrukturiertes Reagieren ohne Priorisierung nach dem ABCDE-Schema sowie das Übersehen vitaler Kontraindikationen!';
    }
  }

  function generatePitfallsTR(category, stem, answer) {
    const text = (stem + ' ' + answer).toLowerCase();

    if (text.includes('maligne hyperthermie') || text.includes('dantrolen')) {
      return '❌ Ölümcül Hata (K.O. Kriteri): Malign Hipertermi şüphesinde ASLA kalsiyum antagonistleri (örn. Diltiazem, Verapamil) vermeyin – geri dönüşümsüz hiperkalemik kardiyak arrest riski!';
    } else if (text.includes('last') || text.includes('lokalanästhetik')) {
      return '❌ Ölümcül Hata (K.O. Kriteri): LAST durumunda vazopressin, lidokain veya amiodaron kullanılmaz! Adrenalin yalnızca sıkı titre edilmiş (< 1 µg/kg) dozda verilir!';
    } else if (text.includes('atemweg') || text.includes('intubat') || text.includes('cico')) {
      return '❌ Kritik Sınav Tuzağı: Optimizasyon (videolaringoskopi/BURP) olmadan 3\'ten fazla entübasyon denemesi yapmak. CICO durumunda derhal koniyotomi başlatılmalıdır!';
    } else if (text.includes('hyponatriäm') || text.includes('natrium')) {
      return '❌ Ölümcül Hata (K.O. Kriteri): Kronik hiponatremide sodyumun çok hızlı düzeltilmesi (> 8–10 mmol/l/24h) ölümcül santral pontin miyelinoliz riski doğurur!';
    } else if (text.includes('hyperkaliäm') || text.includes('kalium')) {
      return '❌ Ölümcül Hata (K.O. Kriteri): Bilinen hiperkalemide veya > 24 saatlik yanıklarda süksinilkolin verilmesi (asistoli riski)!';
    } else if (text.includes('spannungspneumothorax')) {
      return '❌ Ölümcül Hata (K.O. Kriteri): Tansiyon pnömotoraks şüphesinde PEEP artırılması dolaşım arrestini derinleştirir – derhal iğne/tüp torakostomi uygulanmalıdır!';
    } else {
      return '❌ Kritik Sınav Tuzağı: ABCDE şemasına göre önceliklendirme yapmadan plansız tepki vermek ve hayati kontrendikasyonları gözden kaçırmak!';
    }
  }

  const CLINICAL_UNIT_REGEX = /(?:(pH\s*\d+(?:[.,]\d+)?(?:\s*[–-]\s*\d+(?:[.,]\d+)?)?)|(\b\d+(?:[.,]\d+)?(?:\s*[–-]\s*\d+(?:[.,]\d+)?)?\s*(?:µg\/kg\/min|mg\/kg\/h|ml\/kg\/h|mmol\/l\/24h|mg\/kg|µg\/kg|µg|mg|g|ml\/kg|ml|mmol\/l|mmol|%|IE|cmH2O|mmHg|bar|l\/min|h|min|s|°C)))(?!\w)/gi;

  function highlightDosagesAndUnits(text) {
    if (!text) return '';
    return text.replace(CLINICAL_UNIT_REGEX, '<span class="dosage-highlight">$&</span>');
  }

  function generateClozeMaskedHtml(text) {
    if (!text) return '';
    return text.replace(CLINICAL_UNIT_REGEX, '<span class="cloze-blur" data-cloze="$&" tabindex="0" title="Klicken zum Aufdecken">$&</span>');
  }

  // --- Multi-Mode Study Switcher Controller ---
  function setStudyMode(mode) {
    state.studyMode = mode;
    saveState();

    const isSimBarActive = (state.viewMode === 'exam') || (typeof mockExamState !== 'undefined' && mockExamState && mockExamState.isActive);
    document.body.classList.toggle('mode-simulation-active', mode === 'simulation');

    if (elExamSimulationBar) {
      elExamSimulationBar.style.display = isSimBarActive ? 'flex' : 'none';
    }

    // Update active tab buttons
    if (elModeTabSim) elModeTabSim.classList.toggle('active', mode === 'simulation');
    if (elModeTabGuide) elModeTabGuide.classList.toggle('active', mode === 'guideline');
    if (elModeTabCloze) elModeTabCloze.classList.toggle('active', mode === 'flashcard');

    if (elModeTabSim) elModeTabSim.setAttribute('aria-selected', mode === 'simulation');
    if (elModeTabGuide) elModeTabGuide.setAttribute('aria-selected', mode === 'guideline');
    if (elModeTabCloze) elModeTabCloze.setAttribute('aria-selected', mode === 'flashcard');

    const isSim = (mode === 'simulation');
    if (isSim) {
      startExamSimulationTimer();
    } else {
      stopExamSimulationTimer();
      stopStepTimer();
      stopVoiceRecording();
    }

    state.currentIndex = 0;
    if (typeof updateActivePathSummary === 'function') {
      updateActivePathSummary();
    }
    renderCurrentQuestion();
  }

  if (elModeTabSim) elModeTabSim.addEventListener('click', () => setStudyMode('simulation'));
  if (elModeTabGuide) elModeTabGuide.addEventListener('click', () => setStudyMode('guideline'));
  if (elModeTabCloze) elModeTabCloze.addEventListener('click', () => setStudyMode('flashcard'));
  if (elBtnStopExam) elBtnStopExam.addEventListener('click', () => setStudyMode('guideline'));

  // --- Progressive Stepper Accordion Toggles ---
  function toggleStep2(forceOpen = null) {
    if (!elPanelVitals || !elBtnStep2Toggle) return;
    const isCurrentlyOpen = elPanelVitals.style.display !== 'none';
    const nextState = (forceOpen !== null) ? forceOpen : !isCurrentlyOpen;
    elPanelVitals.style.display = nextState ? 'block' : 'none';
    elBtnStep2Toggle.setAttribute('aria-expanded', nextState.toString());
    updateStepperIndicator();
    if (typeof updateThumbBarNextLabel === 'function') updateThumbBarNextLabel();
  }

  function toggleStep3(forceOpen = null) {
    if (!elPanelExaminer || !elBtnStep3Toggle) return;
    const isCurrentlyOpen = elPanelExaminer.style.display !== 'none';
    const nextState = (forceOpen !== null) ? forceOpen : !isCurrentlyOpen;
    elPanelExaminer.style.display = nextState ? 'block' : 'none';
    elBtnStep3Toggle.setAttribute('aria-expanded', nextState.toString());
    updateStepperIndicator();
    if (!nextState) {
      if (elSimCrisisBanner) elSimCrisisBanner.style.display = 'none';
    }
    if (typeof updateThumbBarNextLabel === 'function') updateThumbBarNextLabel();
  }

  function revealStep4() {
    revealAnswer();
  }

  if (elBtnStep2Toggle) elBtnStep2Toggle.addEventListener('click', () => toggleStep2());
  if (elBtnStep3Toggle) elBtnStep3Toggle.addEventListener('click', () => toggleStep3());
  if (elBtnReveal) elBtnReveal.addEventListener('click', () => revealStep4());

  function renderExaminerCardContent(examinerProfile, q) {
    if (!examinerProfile || !elExaminerRevealCard) return;
    const targetQ = q || (filteredQuestions && filteredQuestions[state.currentIndex]);
    const reg = (typeof MockExamSimulation !== 'undefined' && MockExamSimulation.getRegistry && targetQ)
      ? MockExamSimulation.getRegistry(targetQ.id)
      : null;

    const profKeywordsDE = examinerProfile.keywords 
      || (reg && reg.koCriteria && reg.koCriteria.mandatoryKeywords ? reg.koCriteria.mandatoryKeywords.join(', ') : '') 
      || '';
    const profKeywordsTR = examinerProfile.keywords_tr 
      || (reg && reg.koCriteria && reg.koCriteria.mandatoryKeywords_tr ? reg.koCriteria.mandatoryKeywords_tr.join(', ') : profKeywordsDE) 
      || '';

    elExaminerRevealCard.innerHTML = `
      <div class="examiner-reveal-header">
        <div class="examiner-reveal-name">👨‍⚕️ ${examinerProfile.name || 'ÄKNO Prüfer'}</div>
        <div class="examiner-reveal-clinic">📍 ${examinerProfile.hospital || 'Ärztekammer Nordrhein (Düsseldorf)'}</div>
      </div>
      <div class="examiner-profile-grid">
        <div class="examiner-profile-item">
          <strong>🎯 Prüfungsschwerpunkt / Sınav Odak Noktası</strong>
          <div>${renderDualLanguageText(examinerProfile.focus || 'Klinische Entscheidungsfindung und Leitlinienkompetenz', examinerProfile.focus_tr || 'Klinik karar verme ve kılavuz yetkinliği')}</div>
        </div>
        <div class="examiner-profile-item alert-trap">
          <strong>⚠️ Typische Prüfungsfalle / Sınav Tuzağı</strong>
          <div>${renderDualLanguageText(examinerProfile.trap || 'Unsicherheit bei Dosierungen oder mangelhafte Priorisierung', examinerProfile.trap_tr || 'Dozlarda kararsızlık veya yetersiz önceliklendirme')}</div>
        </div>
        ${profKeywordsDE ? `
        <div class="examiner-profile-item alert-pass">
          <strong>⭐ Signalwörter für Bestnote / Başarı Anahtarları</strong>
          <div>${renderDualLanguageText(profKeywordsDE, profKeywordsTR)}</div>
        </div>` : ''}
      </div>
    `;
  }

  if (elBadgeExaminerToggle && elExaminerRevealCard) {
    elBadgeExaminerToggle.addEventListener('click', () => {
      const isExpanded = elExaminerRevealCard.style.display !== 'none';
      if (!isExpanded && (!elExaminerRevealCard.innerHTML || elExaminerRevealCard.innerHTML.trim() === '')) {
        const curQ = filteredQuestions && filteredQuestions[state.currentIndex];
        const prof = getExaminerProfileForCase(curQ);
        if (prof) {
          renderExaminerCardContent(prof, curQ);
        }
      }
      elExaminerRevealCard.style.display = isExpanded ? 'none' : 'block';
      elBadgeExaminerToggle.setAttribute('aria-expanded', (!isExpanded).toString());
    });
  }

  if (elBtnRevealAllCloze) {
    elBtnRevealAllCloze.addEventListener('click', () => {
      document.querySelectorAll('.cloze-blur').forEach(el => el.classList.add('unmasked'));
    });
  }

  function updateStepperIndicator() {
    if (!elStepperIndicatorBar) return;
    const isVitalsOpen = elPanelVitals && elPanelVitals.style.display !== 'none';
    const isExaminerOpen = elPanelExaminer && elPanelExaminer.style.display !== 'none';
    const isRubricRevealed = elHighImpactRubric && elHighImpactRubric.style.display !== 'none';

    const node1 = document.getElementById('step-node-1');
    const node2 = document.getElementById('step-node-2');
    const node3 = document.getElementById('step-node-3');
    const node4 = document.getElementById('step-node-4');
    const line1 = document.getElementById('step-line-1');
    const line2 = document.getElementById('step-line-2');
    const line3 = document.getElementById('step-line-3');

    if (node1) node1.className = 'stepper-step active' + (isVitalsOpen ? ' completed' : '');
    if (line1) line1.className = 'stepper-line' + (isVitalsOpen ? ' active' : '');
    if (node2) node2.className = 'stepper-step' + (isVitalsOpen ? ' active' : '') + (isExaminerOpen ? ' completed' : '');
    if (line2) line2.className = 'stepper-line' + (isExaminerOpen ? ' active' : '');
    if (node3) node3.className = 'stepper-step' + (isExaminerOpen ? ' active' : '') + (isRubricRevealed ? ' completed' : '');
    if (line3) line3.className = 'stepper-line' + (isRubricRevealed ? ' active' : '');
    if (node4) node4.className = 'stepper-step' + (isRubricRevealed ? ' active completed' : '');
  }

  // --- Keyboard Shortcuts Engine ---
  document.addEventListener('keydown', (e) => {
    // Ignore keypresses when modifier keys are held or typing in input/editable fields
    if (e.ctrlKey || e.metaKey || e.altKey) {
      return;
    }
    const activeEl = document.activeElement;
    if (activeEl && (['INPUT', 'TEXTAREA', 'SELECT'].includes(activeEl.tagName) || activeEl.isContentEditable)) {
      return;
    }
    if (elAuthModal && elAuthModal.style.display !== 'none') {
      return;
    }

    // Let native <dialog> handle Escape & block underlying exam shortcuts while open
    if (document.querySelector('dialog[open]')) {
      return;
    }

    // Escape: Close any open modal backdrop first, or stop medical speech
    const activeModal = document.querySelector('.modal-backdrop.active');
    if (e.key === 'Escape') {
      if (activeModal) {
        e.preventDefault();
        if (activeModal.id === 'mock-exam-modal' && elMockExamClose) {
          elMockExamClose.click();
        } else if (activeModal.id === 'podcast-modal') {
          const podClose = document.getElementById('podcast-modal-close');
          if (podClose) podClose.click();
          else closeModal(activeModal);
        } else {
          closeModal(activeModal);
        }
        return;
      }
      if (isSpeakingMedical) {
        e.preventDefault();
        stopMedicalSpeech();
        return;
      }
    }

    // Do not fire underlying exam shortcuts while a modal is open
    if (activeModal) {
      return;
    }

    // Do not hijack Space/Enter/letter shortcuts when Study & Reading view is active
    const examWrapper = document.getElementById('exam-view-wrapper');
    if (examWrapper && examWrapper.style.display === 'none') {
      return;
    }

    const key = e.key.toLowerCase();

    // Space: Advance Stepper / Reveal / Unmask Cloze / Check answers (do not hijack focused buttons/links)
    if (e.code === 'Space' || key === 'enter') {
      if (activeEl && (['BUTTON', 'A', 'SUMMARY'].includes(activeEl.tagName) || activeEl.getAttribute('role') === 'button')) {
        return;
      }
      e.preventDefault();

      if (state.studyMode === 'flashcard') {
        // In Flashcard mode: Unmask all clozes on Space
        const masked = document.querySelectorAll('.cloze-blur:not(.unmasked)');
        if (masked.length > 0) {
          masked.forEach(el => el.classList.add('unmasked'));
        } else {
          // If all already unmasked, advance to next question
          navigateToNextQuestion();
        }
        return;
      }

      filteredQuestions = getFilteredQuestions();
      if (!filteredQuestions.length) return;
      const currentQ = filteredQuestions[state.currentIndex];
      const qAns = state.answers[currentQ.id] || {};

      // In Mode A (Prüfer-Simulation): Step forward sequentially
      if (state.studyMode === 'simulation') {
        const isVitalsOpen = elPanelVitals && elPanelVitals.style.display !== 'none';
        const isExaminerOpen = elPanelExaminer && elPanelExaminer.style.display !== 'none';
        const isRevealed = qAns.revealed || (elHighImpactRubric && elHighImpactRubric.style.display !== 'none');

        if (!isVitalsOpen) {
          toggleStep2(true);
        } else if (!isExaminerOpen) {
          toggleStep3(true);
        } else if (!isRevealed) {
          revealAnswer();
        } else if (currentQ.options && currentQ.options.length > 0 && !qAns.submitted) {
          checkAnswer();
        } else {
          navigateToNextQuestion();
        }
        return;
      }

      // Default or Guideline Mode
      if (!qAns.revealed) {
        revealAnswer();
      }
    }
    // Step navigation & 3-button SM-2 self-assessment numbers
    else if (key === '1') {
      const isRubricVisible = elHighImpactRubric && elHighImpactRubric.style.display !== 'none';
      if (isRubricVisible) {
        selfAssess(true, 5);
      } else {
        const elQCard = document.getElementById('main-quiz-card') || document.getElementById('question-card');
        if (elQCard) elQCard.scrollIntoView({ behavior: 'smooth' });
      }
    }
    else if (key === '2') {
      const isRubricVisible = elHighImpactRubric && elHighImpactRubric.style.display !== 'none';
      if (isRubricVisible) {
        selfAssess(true, 3);
      } else {
        toggleStep2();
      }
    }
    else if (key === '3') {
      const isRubricVisible = elHighImpactRubric && elHighImpactRubric.style.display !== 'none';
      if (isRubricVisible) {
        selfAssess(false, 1);
      } else {
        toggleStep3();
      }
    }
    else if (key === '4') {
      revealAnswer();
    }
    // K, G: Prüfungssicher (self assessment pass; 'r' reserved for audio restart below)
    else if (key === 'k' || key === 'g') {
      selfAssess(true, 5);
    }
    // F: Unsicher / K.O.-Fehler (self assessment fail)
    else if (key === 'f') {
      selfAssess(false, 1);
    }
    // U: Toggle Turkish translation preview overlay for all visible boxes
    else if (key === 'u') {
      e.preventDefault();
      const allPreviews = document.querySelectorAll('.hover-tr-preview');
      if (allPreviews.length > 0) {
        const isAnyOpen = Array.from(allPreviews).some(p => p.classList.contains('force-visible'));
        allPreviews.forEach(p => p.classList.toggle('force-visible', !isAnyOpen));
      }
    }
    // P: Audio pronunciation (Vorlesen / Pause / Weiter)
    else if (key === 'p') {
      e.preventDefault();
      const verbalBtn = document.getElementById('btn-audio-speak-verbal');
      const audioBtn = document.getElementById('btn-audio-speak');
      if (elHighImpactRubric && elHighImpactRubric.style.display !== 'none' && verbalBtn) {
        verbalBtn.click();
      } else if (audioBtn) {
        audioBtn.click();
      }
    }
    // R: Audio restart (Baştan Başla)
    else if (key === 'r') {
      const restartBtn = document.getElementById('btn-audio-restart');
      if (restartBtn && restartBtn.style.display !== 'none') {
        e.preventDefault();
        restartBtn.click();
      }
    }
    // V: Voice Recording Toggle
    else if (key === 'v') {
      e.preventDefault();
      toggleVoiceRecording();
    }
    // T: 60s Step Timer Toggle
    else if (key === 't') {
      e.preventDefault();
      toggleStepTimer();
    }
    // Right Arrow: Next question
    else if (e.code === 'ArrowRight' || key === 'd') {
      e.preventDefault();
      navigateToNextQuestion();
    }
    // Left Arrow: Previous question
    else if (e.code === 'ArrowLeft' || key === 'a') {
      e.preventDefault();
      navigateToPrevQuestion();
    }
    // M: Flag for review
    else if (key === 'm') {
      toggleFlagForReview();
    }
    // ? or H: Toggle Keyboard Shortcut HUD
    else if (e.key === '?' || key === 'h') {
      e.preventDefault();
      toggleShortcutModal();
    }
  });

  function navigateToNextQuestion() {
    stopVoiceRecording();
    stopStepTimer();
    if (elSpeechTranscriptInput) elSpeechTranscriptInput.value = '';
    if (elVoiceEvalCard) elVoiceEvalCard.style.display = 'none';

    filteredQuestions = getFilteredQuestions();
    if (state.currentIndex < filteredQuestions.length - 1) {
      state.currentIndex++;
      saveState();
      renderCurrentQuestion();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  function navigateToPrevQuestion() {
    stopVoiceRecording();
    stopStepTimer();
    if (elSpeechTranscriptInput) elSpeechTranscriptInput.value = '';
    if (elVoiceEvalCard) elVoiceEvalCard.style.display = 'none';

    filteredQuestions = getFilteredQuestions();
    if (state.currentIndex > 0) {
      state.currentIndex--;
      saveState();
      renderCurrentQuestion();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  // --- Main Question Viewer Renderer ---
  function renderCurrentQuestion() {
    filteredQuestions = getFilteredQuestions();

    if (!filteredQuestions.length) {
      elQuestionText.innerHTML = `<div style="text-align:center; padding: 2rem; color: var(--text-muted);">
        <h3>Keine Fragen in dieser Filterauswahl gefunden.</h3>
        <p style="margin-top: 0.5rem;">Bitte wählen Sie einen anderen Filter oder eine andere Kategorie.</p>
      </div>`;
      if (elOptionsContainer) elOptionsContainer.innerHTML = '';
      if (elRevealContainer) elRevealContainer.style.display = 'none';
      if (elHighImpactRubric) elHighImpactRubric.style.display = 'none';
      if (elSelfAssessContainer) elSelfAssessContainer.style.display = 'none';
      if (elQuestionImageContainer) elQuestionImageContainer.style.display = 'none';
      if (elQuestionNumber) elQuestionNumber.textContent = `0 von 0`;
      return;
    }

    if (state.currentIndex >= filteredQuestions.length) {
      state.currentIndex = filteredQuestions.length - 1;
    }
    if (state.currentIndex < 0) {
      state.currentIndex = 0;
    }

    const currentQ = filteredQuestions[state.currentIndex];
    const qState = state.answers[currentQ.id] || { userChoices: {}, submitted: false, revealed: false, isCorrect: false };
    if (!qState.userChoices) qState.userChoices = {};

    const isFlagged = !!state.flagged[currentQ.id];
    const isOpen = isOpenQuestion(currentQ);
    const mode = state.studyMode || 'simulation';

    // Header badges
    const elBadgeHy = document.getElementById('badge-hy');
    if (elBadgeHy) {
      if (currentQ.is_dus_protocol || (currentQ.source_book && currentQ.source_book.includes('Düsseldorf'))) {
        elBadgeHy.style.display = 'inline-block';
        elBadgeHy.textContent = '🏛️ ÄKNO Düsseldorf Protokoll';
        elBadgeHy.style.background = 'linear-gradient(135deg, #b45309, #d97706)';
        elBadgeHy.style.color = '#ffffff';
      } else if (currentQ.is_high_yield) {
        elBadgeHy.style.display = 'inline-block';
        elBadgeHy.textContent = '⭐ ÄKNO Top-Frage';
        elBadgeHy.style.background = '';
        elBadgeHy.style.color = '';
      } else {
        elBadgeHy.style.display = 'none';
      }
    }

    if (elBadgeType) {
      if (currentQ.image) {
        elBadgeType.textContent = '🖼️ Befunddiagnostik';
      } else if (currentQ.question_type === 'options') {
        elBadgeType.textContent = '✅ Aussagenbewertung';
      } else {
        elBadgeType.textContent = '📋 Mündlicher Falldialog';
      }
    }
    if (elBadgeAmbossPillar) {
      const pillar = getAmbossPillar(currentQ);
      elBadgeAmbossPillar.textContent = `${pillar.icon} ${pillar.short_de}`;
      elBadgeAmbossPillar.title = `DGAI & BDA / AMBOSS: ${pillar.label_de}`;
      elBadgeAmbossPillar.style.background = pillar.color + '22';
      elBadgeAmbossPillar.style.color = pillar.color;
      elBadgeAmbossPillar.style.border = `1px solid ${pillar.color}55`;
    }
    if (elBadgeCategory) elBadgeCategory.textContent = currentQ.category;
    if (elBadgeSource) elBadgeSource.textContent = currentQ.source_book ? currentQ.source_book.split(' - ')[0] : 'Facharzt';

    if (isFlagged) {
      if (elBadgeReview) elBadgeReview.style.display = 'inline-block';
      if (elBtnReview) {
        elBtnReview.classList.add('flagged');
        elBtnReview.innerHTML = `<span>★</span> Markiert`;
      }
    } else {
      if (elBadgeReview) elBadgeReview.style.display = 'none';
      if (elBtnReview) {
        elBtnReview.classList.remove('flagged');
        elBtnReview.innerHTML = `<span>☆</span> Wiederholen`;
      }
    }

    const isSimMode = (mode === 'simulation');
    const reg = (typeof MockExamSimulation !== 'undefined' && MockExamSimulation.getRegistry)
      ? MockExamSimulation.getRegistry(currentQ.id)
      : null;
    const prof = reg ? reg.examiner : getExaminerProfileForCase(currentQ);

    // Update compact examiner strip (ADIM 4)
    const elExaminerName = document.getElementById('examiner-header-name');
    if (elExaminerName && prof) {
      elExaminerName.textContent = prof.name;
    }

    // Update Hero Focus Bar (ADIM 1)
    const elHeroStageBadge = document.getElementById('hero-focus-stage-badge');
    const elHeroTitle = document.getElementById('hero-focus-title');
    const elHeroCTA = document.getElementById('btn-hero-start-session');
    if (elHeroStageBadge && elHeroTitle) {
      let stageLabel = 'Stufe 1: Top-50 Überlebensfälle';
      if (state.filterMode === 'stage_2') stageLabel = 'Stufe 2: Vertiefung';
      else if (state.filterMode === 'dus_examiners') stageLabel = 'ÄKNO Düsseldorf';
      else if (currentQ.stage) stageLabel = `Stufe ${currentQ.stage}`;
      elHeroStageBadge.textContent = `${stageLabel} • Fall ${state.currentIndex + 1}/${filteredQuestions.length}`;

      const rawStemFirstLine = currentQ.stem_de ? currentQ.stem_de.replace(/<[^>]+>/g, '').split(/[.?!:\n]/)[0].trim() : '';
      const shortStem = rawStemFirstLine.length > 72 ? rawStemFirstLine.slice(0, 69).trim() + '…' : rawStemFirstLine;
      const caseTopic = (reg && reg.topic) || currentQ.title || shortStem || 'Mündlicher Prüfungsfall';
      elHeroTitle.textContent = currentQ.category && !caseTopic.includes(currentQ.category)
        ? `${currentQ.category} • ${caseTopic}`
        : caseTopic;
    }
    if (elHeroCTA) {
      const isContinuation = Object.keys(state.answers || {}).length > 0;
      elHeroCTA.title = isContinuation
        ? `Weiterlernen (Fall ${state.currentIndex + 1}) — 🇹🇷 Öğrenmeye Devam Et (Vaka ${state.currentIndex + 1})`
        : `15-Min Smart-Training starten — 🇹🇷 15-Dakikalık Akıllı Seansı Başlat`;
      elHeroCTA.innerHTML = isContinuation
        ? `<span>▶️ Weiterlernen (Fall ${state.currentIndex + 1})</span>`
        : `<span>▶️ 15-Min Smart-Training starten</span>`;
    }

    if (typeof updateActivePathSummary === 'function') {
      updateActivePathSummary();
    }

    if (elQuestionNumber) {
      elQuestionNumber.textContent = `Fall ${state.currentIndex + 1} / ${filteredQuestions.length}`;
    }

    if (elSimCaseCounter) {
      elSimCaseCounter.textContent = `Fall ${state.currentIndex + 1} / ${filteredQuestions.length}`;
    }

    // Populate Examiner Profile Drawer universally (works in Simulation, Guideline, and Flashcard modes)
    if (prof) {
      if (elSimExaminerName) elSimExaminerName.textContent = prof.name;
      if (elSimExaminerClinic) elSimExaminerClinic.textContent = prof.hospital;
      if (elSimExaminerDrawer) elSimExaminerDrawer.style.display = 'none';
      if (elSimProfileBtnLabel) elSimProfileBtnLabel.textContent = 'Jüri Profili / Prüfer-Profil';
      const elPillTrigger = document.getElementById('examiner-pill-trigger');
      if (elPillTrigger) {
        elPillTrigger.classList.remove('active');
        const tag = elPillTrigger.querySelector('.examiner-pill-tag');
        if (tag) tag.textContent = 'Profil / Jüri ℹ️';
      }
      if (elSimExaminerDrawerContent) {
        const profKeywordsDE = prof.keywords || (reg && reg.koCriteria && reg.koCriteria.mandatoryKeywords ? reg.koCriteria.mandatoryKeywords.join(', ') : '');
        const profKeywordsTR = prof.keywords_tr || profKeywordsDE;
        elSimExaminerDrawerContent.innerHTML = `
          <div class="examiner-drawer-header" style="display:flex; align-items:flex-start; justify-content:space-between; gap:0.5rem;">
            <div class="examiner-drawer-title">
              <span class="examiner-drawer-badge">🏛️ ÄKNO Düsseldorf Prüfer</span>
              <h4 class="examiner-drawer-name">👨‍⚕️ ${prof.name}</h4>
              <p class="examiner-drawer-clinic">📍 ${prof.hospital}</p>
            </div>
            <button type="button" class="btn-close-examiner-drawer" onclick="var d=document.getElementById('sim-examiner-drawer');if(d)d.style.display='none';var p=document.getElementById('examiner-pill-trigger');if(p)p.classList.remove('active');" title="Kapat">✕</button>
          </div>
          <div class="examiner-drawer-grid">
            <div class="examiner-profile-item">
              <strong>🎯 Prüfungsschwerpunkt</strong>
              <div>${renderDualLanguageText(prof.focus, prof.focus_tr)}</div>
            </div>
            <div class="examiner-profile-item alert-trap">
              <strong>⚠️ Typische Prüfungsfalle (K.O.)</strong>
              <div>${renderDualLanguageText(prof.trap, prof.trap_tr)}</div>
            </div>
            ${profKeywordsDE ? `
            <div class="examiner-profile-item alert-pass">
              <strong>⭐ Signalwörter</strong>
              <div>${renderDualLanguageText(profKeywordsDE, profKeywordsTR)}</div>
            </div>` : ''}
          </div>
        `;
      }
    }

    // Live ÄKNO Simulation Cockpit Setup
    if (elSimLiveCockpit) {
      elSimLiveCockpit.style.display = isSimMode ? 'block' : 'none';
      if (isSimMode) {
        if (elSimCrisisBanner) elSimCrisisBanner.style.display = 'none';
        if (elSimCrisisSolutionCard) elSimCrisisSolutionCard.style.display = 'none';
        if (elSimKoRadarDisplay) elSimKoRadarDisplay.style.display = 'none';
        const elMonDashboard = document.getElementById('clinical-monitor-dashboard');
        if (elMonDashboard) elMonDashboard.classList.remove('vital-crisis-flash');

        if (elQuestionText) elQuestionText.style.display = 'block';
        if (elSimPeekLabel) elSimPeekLabel.textContent = 'Text verbergen';
      }
    }

    // Reset Stepper Transition Bars
    const elStep1TransBar = document.getElementById('step1-transition-bar');
    const elStep2TransBar = document.getElementById('step2-transition-bar');
    const elStep3TransBar = document.getElementById('step3-transition-bar');
    if (elStep1TransBar) elStep1TransBar.style.display = 'flex';
    if (elStep2TransBar) elStep2TransBar.style.display = 'none';
    if (elStep3TransBar) elStep3TransBar.style.display = 'none';

    // Reset Voice, Microphone, Evaluation and Diagnostic Panels to Hidden by default
    if (elVoiceEvalCard) elVoiceEvalCard.style.display = 'none';
    const elAiExaminerComment = document.getElementById('ai-examiner-comment-box');
    if (elAiExaminerComment) elAiExaminerComment.style.display = 'none';
    const elSpeechTranscriptBox = document.getElementById('speech-transcript-box');
    if (elSpeechTranscriptBox) elSpeechTranscriptBox.style.display = 'none';
    const elMicWarnBanner = document.getElementById('mic-warning-banner');
    if (elMicWarnBanner) elMicWarnBanner.style.display = 'none';
    const elMicDiagPanelEl = document.getElementById('mic-diag-panel');
    if (elMicDiagPanelEl) elMicDiagPanelEl.style.display = 'none';

    // Parse question through Medical EdTech Dialogue Engine
    const parsedCase = parseOralExamCase(currentQ);

    // Step 1: Presentation & Baseline Stem
    const stemDe = currentQ.stem_de || currentQ.question_de || '';
    const stemTr = currentQ.stem_tr || currentQ.question_tr || '';
    if (elQuestionText) {
      elQuestionText.innerHTML = renderDualLanguageText(stemDe, stemTr);
    }

    // Step 1: Populate Inline Answer & Reset Toggle
    if (elStep1InlineAnswerBox) {
      elStep1InlineAnswerBox.style.display = 'none';
    }
    if (elBtnToggleStep1Answer) {
      elBtnToggleStep1Answer.innerHTML = '<span>💡</span> Musterantwort anzeigen';
    }
    if (elStep1InlineAnswerText) {
      elStep1InlineAnswerText.innerHTML = renderStep1InlineAnswer(parsedCase, currentQ);
    }

    // 📚 30-Sekunden-Spickzettel (Vorab-Wissen & Algorithmus für Sıfırdan Öğrenenler)
    const elVorabSpickBox = document.getElementById('vorab-spickzettel-box');
    const elSpickzettelContent = document.getElementById('spickzettel-content');
    const elBtnToggleSpick = document.getElementById('btn-toggle-spickzettel');
    if (elVorabSpickBox) elVorabSpickBox.style.display = 'none';
    if (elBtnToggleSpick) {
      elBtnToggleSpick.innerHTML = '<span>📘 30-Sekunden-Spickzettel</span>';
      elBtnToggleSpick.classList.remove('active');
    }
    if (elSpickzettelContent && typeof CurriculumEngine !== 'undefined') {
      const spick = CurriculumEngine.get30SecondSpickzettel(currentQ);
      if (spick) {
        if (typeof spick.toString === 'function' && spick.toString !== Object.prototype.toString) {
          elSpickzettelContent.innerHTML = spick.toString();
        } else if (typeof spick === 'string') {
          elSpickzettelContent.innerHTML = spick;
        } else if (spick.summaryDE) {
          elSpickzettelContent.innerHTML = `
            <div class="spickzettel-body-inner">
              <div style="font-weight: 700; color: #0284c7; margin-bottom: 0.4rem;">📌 ${escapeHtml(spick.topic || 'Vorab-Wissen')}</div>
              <div style="font-size: 0.85rem; line-height: 1.5; margin-bottom: 0.5rem;">${renderDualLanguageText(spick.summaryDE, spick.summaryTR || '')}</div>
            </div>`;
        }
      }
    }

    // 🗣️ Düsseldorfer Redefluss-Baukasten (Schritt 1-3 deutsche Formulierungshilfen)
    const elRedefChip1 = document.getElementById('redefluss-chip-step1');
    const elBtnRedefPill = document.getElementById('btn-toggle-redefluss-pill');
    if (elRedefChip1) elRedefChip1.style.display = 'none';
    if (elBtnRedefPill) elBtnRedefPill.classList.remove('active');
    [1, 2, 3].forEach(stepNum => {
      const bodyEl = document.getElementById(`redefluss-body-step${stepNum}`);
      if (bodyEl) bodyEl.style.display = 'none';
      const hdrEl = document.getElementById(`btn-toggle-redefluss-step${stepNum}`);
      if (hdrEl) {
        hdrEl.setAttribute('aria-expanded', 'false');
        const caret = hdrEl.querySelector('.chip-caret');
        if (caret) caret.textContent = '▾';
      }
    });
    if (typeof CurriculumEngine !== 'undefined') {
      const rf = CurriculumEngine.getRedeflussBaukasten(currentQ);
      if (rf) {
        const elRfStep1 = document.getElementById('redefluss-de-step1');
        const elRfTr1 = document.getElementById('redefluss-tr-step1');
        const elRfStep2 = document.getElementById('redefluss-de-step2');
        const elRfTr2 = document.getElementById('redefluss-tr-step2');
        const elRfStep3 = document.getElementById('redefluss-de-step3');
        const elRfTr3 = document.getElementById('redefluss-tr-step3');

        if (elRfStep1 && rf.step1) elRfStep1.textContent = rf.step1.de || rf.step1.textDE || '';
        if (elRfTr1 && rf.step1) elRfTr1.textContent = rf.step1.tr || rf.step1.textTR || '';
        const chip1 = document.getElementById('redefluss-chip-step1');
        if (chip1 && rf.step1) chip1.setAttribute('data-tr', rf.step1.tr || rf.step1.textTR || '');

        if (elRfStep2 && rf.step2) elRfStep2.textContent = rf.step2.de || rf.step2.textDE || '';
        if (elRfTr2 && rf.step2) elRfTr2.textContent = rf.step2.tr || rf.step2.textTR || '';
        const chip2 = document.getElementById('redefluss-chip-step2');
        if (chip2 && rf.step2) chip2.setAttribute('data-tr', rf.step2.tr || rf.step2.textTR || '');

        if (elRfStep3 && rf.step3) elRfStep3.textContent = rf.step3.de || rf.step3.textDE || '';
        if (elRfTr3 && rf.step3) elRfTr3.textContent = rf.step3.tr || rf.step3.textTR || '';
        const chip3 = document.getElementById('redefluss-chip-step3');
        if (chip3 && rf.step3) chip3.setAttribute('data-tr', rf.step3.tr || rf.step3.textTR || '');
      }
    }

    // Personal Medical Note
    const elUserNoteText = document.getElementById('user-note-text');
    const elUserNoteDetails = document.getElementById('user-note-details');
    const elUserNoteBadge = document.getElementById('user-note-badge');
    const savedNote = (state.userNotes && state.userNotes[currentQ.id]) ? state.userNotes[currentQ.id] : '';
    if (elUserNoteText) {
      elUserNoteText.value = savedNote;
    }
    if (elUserNoteDetails) {
      elUserNoteDetails.open = !!(savedNote && savedNote.trim());
    }
    if (elUserNoteBadge) {
      elUserNoteBadge.style.display = (savedNote && savedNote.trim()) ? 'inline-flex' : 'none';
    }

    // Question image
    if (currentQ.image) {
      if (elQuestionImageContainer) elQuestionImageContainer.style.display = 'block';
      if (elQuestionImage) {
        elQuestionImage.src = currentQ.image;
        elQuestionImage.alt = `Abbildung zu: ${stemDe.substring(0, 60)}...`;
      }
    } else {
      if (elQuestionImageContainer) elQuestionImageContainer.style.display = 'none';
    }

    // Step 2: Populate Clinical ICU Monitor & BGA Dashboard
    const v = parsedCase.vitals;
    const setElemText = (id, txt) => {
      const el = document.getElementById(id);
      if (el) el.textContent = txt;
    };
    setElemText('vital-val-spo2', v.spo2);
    setElemText('vital-val-bp', v.bp);
    setElemText('vital-val-map', `(MAP ${v.map})`);
    setElemText('vital-val-hr', v.hr);
    setElemText('vital-val-rhythm', v.rhythm);
    setElemText('vital-val-etco2', v.etco2);
    setElemText('vital-val-vent', v.vent);
    setElemText('vital-val-temp', v.temp);

    setElemText('bga-val-ph', v.ph);
    setElemText('bga-val-po2', v.po2);
    setElemText('bga-val-pco2', v.pco2);
    setElemText('bga-val-hco3', v.hco3);
    setElemText('bga-val-be', v.be);
    setElemText('bga-val-lactate', v.lactate);
    setElemText('bga-val-k', v.k);
    setElemText('bga-val-na', v.na);
    setElemText('bga-val-ca', v.ca);
    setElemText('bga-val-hb', v.hb);

    const elDiagNotes = document.getElementById('diagnostic-notes-box');
    if (elDiagNotes) elDiagNotes.innerHTML = renderDualLanguageText(v.notes, v.notes_tr);

    // Step 2: Populate Inline Answer & Reset Toggle
    if (elStep2InlineAnswerBox) {
      elStep2InlineAnswerBox.style.display = 'none';
    }
    if (elBtnToggleStep2Answer) {
      elBtnToggleStep2Answer.innerHTML = '<span>💡</span> Auswertung anzeigen';
    }
    if (elStep2InlineAnswerText) {
      elStep2InlineAnswerText.innerHTML = renderStep2InlineAnswer(parsedCase);
    }

    // Step 3: Populate Examiner Steering Intervention, Inline Answer & Reveal Card
    if (elExaminerQuoteText) {
      elExaminerQuoteText.innerHTML = renderDualLanguageText(parsedCase.examinerIntervention, parsedCase.examinerInterventionTR);
    }
    if (elExaminerInlineAnswerText) {
      elExaminerInlineAnswerText.innerHTML = renderDualLanguageText(highlightDosagesAndUnits(parsedCase.examinerAnswer), highlightDosagesAndUnits(parsedCase.examinerAnswerTR));
    }
    if (elExaminerInlineAnswerBox) {
      elExaminerInlineAnswerBox.style.display = 'none';
    }
    if (elBtnToggleExaminerAnswer) {
      elBtnToggleExaminerAnswer.innerHTML = '<span>💡</span> Musterantwort anzeigen';
    }

    // Step 4: Populate Examiner Solution Card
    if (elRubricExaminerPromptText) {
      elRubricExaminerPromptText.innerHTML = renderDualLanguageText(parsedCase.examinerIntervention, parsedCase.examinerInterventionTR);
    }
    if (elRubricExaminerSolutionText) {
      elRubricExaminerSolutionText.innerHTML = renderDualLanguageText(highlightDosagesAndUnits(parsedCase.examinerAnswer), highlightDosagesAndUnits(parsedCase.examinerAnswerTR));
    }

    const examinerProfile = getExaminerProfileForCase(currentQ);
    if (examinerProfile && elExaminerRevealBox && elExaminerRevealCard) {
      elExaminerRevealBox.style.display = 'block';
      elExaminerRevealCard.style.display = 'none';
      if (elBadgeExaminerToggle) elBadgeExaminerToggle.setAttribute('aria-expanded', 'false');
      if (elExaminerBadgeTitle) {
        const shortName = examinerProfile.name.split('/')[0].trim();
        elExaminerBadgeTitle.textContent = `ÄKNO Düsseldorf: Prüfer-Profil (${shortName})`;
      }
      renderExaminerCardContent(examinerProfile, currentQ);
    } else if (elExaminerRevealBox) {
      elExaminerRevealBox.style.display = 'none';
    }

    // Step 4: Populate 3 High-Impact Model Answer Micro-Cards
    if (elRubricVerbalText) {
      elRubricVerbalText.innerHTML = renderDualLanguageText(parsedCase.verbalFramework, parsedCase.verbalFrameworkTR);
    }

    if (elRubricChecklistItems) {
      elRubricChecklistItems.innerHTML = '';
      parsedCase.checklist.forEach((itemText, idx) => {
        let itemTR = (parsedCase.checklistTR && parsedCase.checklistTR[idx]) || '';
        if (!itemTR && parsedCase.checklistTR && parsedCase.checklistTR.length > 0) {
          itemTR = parsedCase.checklistTR[idx % parsedCase.checklistTR.length];
        }

        const row = document.createElement('div');
        row.className = 'checklist-item-row translatable-box';
        if (itemTR) row.setAttribute('data-tr', itemTR);
        row.title = 'Antippen zum Abhaken / Çeviri için dokunun';
        const formatted = (mode === 'flashcard') ? generateClozeMaskedHtml(itemText) : itemText;
        row.innerHTML = `
          <div class="checklist-item-main">
            <span class="checklist-check">✓</span> 
            <div class="checklist-item-text">${formatted}</div>
          </div>
          ${itemTR ? `<div class="hover-tr-preview" aria-hidden="true"><span class="hover-tr-badge">🇹🇷</span> <span class="hover-tr-content">${itemTR}</span></div>` : ''}
        `;
        row.addEventListener('click', (e) => {
          if (e.target && e.target.classList && e.target.classList.contains('cloze-blur')) return;
          row.classList.toggle('checked-active');
        });
        elRubricChecklistItems.appendChild(row);
      });
    }

    if (elRubricPitfallText) {
      elRubricPitfallText.innerHTML = `<div class="pitfall-item"><span>⚠️</span> <div>${renderDualLanguageText(parsedCase.pitfalls, parsedCase.pitfallsTR)}</div></div>`;
    }

    // FAZ 2 & FAZ 4: Medical Ground-Truth Layer (Dosages table, Guidelines anchor, Legal checkpoint)
    if (typeof CurriculumEngine !== 'undefined') {
      const gt = CurriculumEngine.getMedicalGroundTruth(currentQ);
      const elDosagesWrap = document.getElementById('rubric-dosages-table-wrap');
      if (elDosagesWrap && gt && gt.dosages) {
        function translateDosageTermTR(term) {
          if (!term || typeof term !== 'string') return '';
          const clean = term.trim();
          const map = {
            'Substanz': 'İlaç / Etken Madde',
            'Siehe Klinik-SOP': 'Klinik SOP ye göre',
            'Gemäß Klinik-SOP': 'Klinik SOP rehberliğinde',
            'Strikte Leitlinienüberwachung': 'Sıkı kılavuz takibi'
          };
          return map[clean] || '';
        }

        let dosHtml = `<table class="dosages-table">
          <thead>
            <tr>
              <th title="🇹🇷 İlaç / Acil Müdahale">Substanz / Notfall-Intervention</th>
              <th title="🇹🇷 Tam Bolus Dozu">Exakte Bolus-Dosierung</th>
              <th title="🇹🇷 Kritik Sınır Değer / Perfüzör">Kritischer Grenzwert / Perfusor</th>
              <th title="🇹🇷 Klinik Endikasyon & Güvenlik Uyarısı">Klinische Indikation &amp; Sicherheitshinweis</th>
            </tr>
          </thead>
          <tbody>`;
        (gt.dosages || []).forEach(d => {
          const drugName = d.drug || 'Substanz';
          const doseVal = d.dose || 'Siehe Klinik-SOP';
          const maxDoseText = d.maxDose || d.limit || 'Gemäß Klinik-SOP';
          const limitsText = d.limits || d.note || (d.route ? `Applikation: ${d.route}` : 'Strikte Leitlinienüberwachung');

          const drugTr = d.drug_tr || translateDosageTermTR(drugName);
          const doseTr = d.dose_tr || translateDosageTermTR(doseVal);
          const maxDoseTr = d.maxDose_tr || d.limit_tr || translateDosageTermTR(maxDoseText);
          const limitsTr = d.limits_tr || d.note_tr || (d.route && !d.limits && !d.note ? `Uygulama yolu: ${d.route}` : translateDosageTermTR(limitsText));

          dosHtml += `<tr>
            <td><strong>${renderDualLanguageText(drugName, drugTr)}</strong></td>
            <td style="color: #dc2626; font-weight: 700;">${renderDualLanguageText(doseVal, doseTr)}</td>
            <td>${renderDualLanguageText(maxDoseText, maxDoseTr)}</td>
            <td>${renderDualLanguageText(limitsText, limitsTr)}</td>
          </tr>`;
        });
        dosHtml += `</tbody></table>`;
        elDosagesWrap.innerHTML = dosHtml;
      }

      const elGuidelinesContent = document.getElementById('rubric-guidelines-content');
      if (elGuidelinesContent && gt && gt.guideline) {
        const guidelineTitle = gt.guideline.title || 'DGAI / BDA Facharzt-Leitlinie';
        const guidelineTitleTR = gt.guideline.title_tr || 'DGAI / BDA Uzmanlık Kılavuzu';
        const guidelineOrg = gt.guideline.society || gt.guideline.org || 'DGAI / BDA';
        const guidelineAwmf = gt.guideline.awmf ? ` · ${gt.guideline.awmf}` : '';
        const guidelineYear = gt.guideline.year ? ` (${gt.guideline.year})` : '';
        const guidelineRec = gt.guideline.recommendation || gt.guideline.coreStatement || '';
        const guidelineRecTR = gt.guideline.recommendation_tr || gt.guideline.coreStatement_tr || '';
        const refDE = `📘 Offizielle Referenz: ${guidelineTitle} [${guidelineOrg}${guidelineAwmf}${guidelineYear}]`;
        const refTR = `📘 Resmi Kılavuz Referansı: ${guidelineTitleTR} [${guidelineOrg}${guidelineAwmf}${guidelineYear}]`;
        let gHtml = `<div class="guideline-ref-badge">${renderDualLanguageText(refDE, refTR)}</div>`;
        if (guidelineRec) {
          gHtml += `<div class="guideline-recommendation-box" style="margin-top: 0.6rem; font-size: 0.88rem; color: var(--text-primary); line-height: 1.5;">
            <div style="font-weight: 700; color: #0284c7; margin-bottom: 0.25rem;" title="🇹🇷 Temel Mesaj / DGAI Önerisi">📌 Kernaussage / DGAI-Empfehlung:</div>
            ${renderDualLanguageText(guidelineRec, guidelineRecTR)}
          </div>`;
        }
        if (gt.guideline.url) {
          gHtml += `<div style="margin-top: 0.45rem;"><a href="${gt.guideline.url}" target="_blank" rel="noopener noreferrer" style="font-size: 0.82rem; color: #0284c7; text-decoration: underline; font-weight: 600;">Offizielle AWMF / DGAI Leitlinie aufrufen ↗</a></div>`;
        }
        elGuidelinesContent.innerHTML = gHtml;
      }

      const legal = CurriculumEngine.getLegalCheckpoint(currentQ);
      const elLegalBlock = document.getElementById('rubric-block-legal');
      const elLegalContent = document.getElementById('rubric-legal-content');
      if (legal && elLegalBlock && elLegalContent) {
        elLegalBlock.style.display = 'block';
        const legalTitle = legal.title || legal.topic || 'ÄKNO Rechtsfrage & Aufklärung (NRW Medizinrecht)';
        const legalTitleTR = legal.titleTR || '';
        const legalScenario = legal.scenario || 'Klinische Entscheidungssituation';
        const legalScenarioTR = legal.scenarioTR || '';
        const legalRuleDE = legal.ruleDE || legal.rule || 'Gemäß Berufsordnung und Patientenrechtegesetz (§ 630 BGB).';
        const legalRuleTR = legal.ruleTR || '';
        const legalParagraph = legal.paragraph || legal.guideline || '';
        const pBadge = legalParagraph ? `<span style="font-size: 0.78rem; background: rgba(217, 119, 6, 0.15); color: #b45309; padding: 2px 7px; border-radius: 4px; font-weight: 600;">${escapeHtml(legalParagraph)}</span>` : '';

        elLegalContent.innerHTML = `
          <div style="font-weight: 700; color: #d97706; margin-bottom: 0.4rem; display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 0.25rem;">
            <span>⚖️ ${legalTitleTR ? renderDualLanguageText(legalTitle, legalTitleTR) : escapeHtml(legalTitle)}</span>
            ${pBadge}
          </div>
          <p style="margin-bottom: 0.45rem; font-size: 0.87rem; line-height: 1.45;"><strong>Fallkonstellation:</strong> ${legalScenarioTR ? renderDualLanguageText(legalScenario, legalScenarioTR) : escapeHtml(legalScenario)}</p>
          <div style="background: rgba(217, 119, 6, 0.08); padding: 0.65rem 0.8rem; border-radius: 6px; font-size: 0.85rem; border-left: 3px solid #d97706; line-height: 1.5;">
            <strong style="color: #b45309; display: block; margin-bottom: 0.25rem;" title="🇹🇷 ÄKNO Hukuk İlkesi">ÄKNO Rechts-Grundsatz:</strong>
            <div>${renderDualLanguageText(legalRuleDE, legalRuleTR)}</div>
          </div>
        `;
      } else if (elLegalBlock) {
        elLegalBlock.style.display = 'none';
      }
    }

    if (elFullReferenceBody) {
      elFullReferenceBody.innerHTML = renderDualLanguageText(parsedCase.fullTextDE, parsedCase.fullTextTR);
    }

    // Handle Cloze interaction in Flashcard mode (Mode C)
    if (mode === 'flashcard') {
      document.querySelectorAll('.cloze-blur').forEach(clozeEl => {
        clozeEl.addEventListener('click', (e) => {
          e.stopPropagation();
          clozeEl.classList.add('unmasked');
        });
      });
      if (elClozeControlsBar) elClozeControlsBar.style.display = 'flex';
    } else {
      if (elClozeControlsBar) elClozeControlsBar.style.display = 'none';
    }

    // FAZ 1: Prüfer-Zwischenfrage for Multiple Choice questions
    const elMcqPromptBox = document.getElementById('mcq-oral-prompt-box');
    const elBtnRevealMcq = document.getElementById('btn-reveal-mcq-options');

    // Render Options Container if question has options
    if (currentQ.options && currentQ.options.length > 0) {
      if (elMcqPromptBox) elMcqPromptBox.style.display = 'block';
      if (elOptionsContainer) {
        const shouldHideOptions = !qState.submitted && !qState.revealed;
        elOptionsContainer.style.display = shouldHideOptions ? 'none' : 'block';
        if (elBtnRevealMcq) {
          elBtnRevealMcq.style.display = shouldHideOptions ? 'inline-flex' : 'none';
        }
        elOptionsContainer.innerHTML = '';

        currentQ.options.forEach(opt => {
          const userChoice = qState.userChoices[opt.key];
          const optEl = document.createElement('div');
          optEl.className = 'option-card-item';
          optEl.dataset.key = opt.key;

          if (qState.submitted) {
            const isUserCorrect = (userChoice === opt.is_correct);
            optEl.classList.add(isUserCorrect ? 'eval-correct' : 'eval-incorrect');
          }

          const isTrueSelected = (userChoice === true);
          const isFalseSelected = (userChoice === false);

          optEl.innerHTML = `
            <div class="option-row">
              <div class="opt-letter-badge">${opt.key.toUpperCase()}</div>
              <div class="option-content">
                ${renderDualLanguageText(opt.text_de, opt.text_tr)}
              </div>
              <div class="option-toggles">
                <button type="button" class="btn-toggle-tf btn-true ${isTrueSelected ? 'active' : ''}" ${qState.submitted ? 'disabled' : ''} data-key="${opt.key}">
                  ✅ Richtig
                </button>
                <button type="button" class="btn-toggle-tf btn-false ${isFalseSelected ? 'active' : ''}" ${qState.submitted ? 'disabled' : ''} data-key="${opt.key}">
                  ❌ Falsch
                </button>
              </div>
            </div>
            ${qState.submitted ? `
              <div class="option-result-box">
                <div class="truth-tag ${opt.is_correct ? 'truth-true' : 'truth-false'}">
                  Aussage ${opt.key.toUpperCase()} ist: <strong>${opt.is_correct ? '✅ RICHTIG' : '❌ FALSCH'}</strong>
                </div>
                <div class="explanation-text">
                  ${renderDualLanguageText(opt.explanation_de, opt.explanation_tr)}
                </div>
              </div>
            ` : ''}
          `;

          if (!qState.submitted) {
            const btnTrue = optEl.querySelector('.btn-true');
            const btnFalse = optEl.querySelector('.btn-false');

            btnTrue.addEventListener('click', (e) => {
              e.stopPropagation();
              qState.userChoices[opt.key] = true;
              state.answers[currentQ.id] = qState;
              saveState();
              btnTrue.classList.add('active');
              btnFalse.classList.remove('active');
              optEl.classList.remove('opt-card-warning');
            });

            btnFalse.addEventListener('click', (e) => {
              e.stopPropagation();
              qState.userChoices[opt.key] = false;
              state.answers[currentQ.id] = qState;
              saveState();
              btnFalse.classList.add('active');
              btnTrue.classList.remove('active');
              optEl.classList.remove('opt-card-warning');
            });
          }

          elOptionsContainer.appendChild(optEl);
        });
      }

      if (elBtnCheck) {
        elBtnCheck.style.display = 'inline-flex';
        if (qState.submitted) {
          elBtnCheck.innerHTML = `<span>🔄</span> Erneut versuchen`;
          elBtnCheck.className = 'btn btn-secondary';
        } else {
          elBtnCheck.innerHTML = `<span>✅</span> Antworten Auswerten`;
          elBtnCheck.className = 'btn btn-primary';
        }
      }
    } else {
      if (elMcqPromptBox) elMcqPromptBox.style.display = 'none';
      if (elOptionsContainer) {
        elOptionsContainer.innerHTML = '';
        elOptionsContainer.style.display = 'none';
      }
      if (elBtnCheck) {
        const isRubricAlreadyOpen = (mode === 'guideline' || mode === 'flashcard');
        if (!qState.revealed && !qState.submitted && !isRubricAlreadyOpen) {
          elBtnCheck.style.display = 'inline-flex';
          elBtnCheck.innerHTML = `<span>👁️</span> Musterantwort freischalten <kbd class="kbd-hint">Space</kbd>`;
          elBtnCheck.className = 'btn btn-primary';
        } else {
          elBtnCheck.style.display = 'none';
        }
      }
    }

    // ──────────────────────── MODE SPECIFIC DISPLAY STATES ────────────────────────
    const isSim = (mode === 'simulation');
    document.body.classList.toggle('mode-simulation-active', isSim);

    const isSimBarActive = (state.viewMode === 'exam') || (typeof mockExamState !== 'undefined' && mockExamState && mockExamState.isActive);
    if (elExamSimulationBar) {
      elExamSimulationBar.style.display = isSimBarActive ? 'flex' : 'none';
    }
    if (elSimCaseCounter && isSim) {
      elSimCaseCounter.textContent = `Fall ${state.currentIndex + 1} von ${filteredQuestions.length}`;
    }

    const elBar1 = document.getElementById('step1-transition-bar');
    const elBar2 = document.getElementById('step2-transition-bar');
    const elBar3 = document.getElementById('step3-transition-bar');

    if (mode === 'guideline') {
      // Mode B: "Spickzettel / Leitfaden" (Continuous Reading - everything open)
      if (elStepperIndicatorBar) elStepperIndicatorBar.style.display = 'none';
      if (elOralToolsBar) elOralToolsBar.style.display = 'none';
      toggleStep2(true);
      toggleStep3(true);
      if (elRevealContainer) elRevealContainer.style.display = 'none';
      if (elHighImpactRubric) {
        elHighImpactRubric.style.display = 'flex';
        if (typeof switchRubricTab === 'function') switchRubricTab('solution');
      }
      if (elSelfAssessContainer) elSelfAssessContainer.style.display = 'flex';
      if (elBar1) elBar1.style.display = 'none';
      if (elBar2) elBar2.style.display = 'none';
      if (elBar3) elBar3.style.display = 'none';

    } else if (mode === 'flashcard') {
      // Mode C: "Blitz-Karteikarten" (Flashcard cloze)
      if (elStepperIndicatorBar) elStepperIndicatorBar.style.display = 'none';
      if (elOralToolsBar) elOralToolsBar.style.display = 'none';
      toggleStep2(false);
      toggleStep3(false);
      if (elRevealContainer) elRevealContainer.style.display = 'none';
      if (elHighImpactRubric) {
        elHighImpactRubric.style.display = 'flex';
        if (typeof switchRubricTab === 'function') switchRubricTab('solution');
      }
      if (elSelfAssessContainer) elSelfAssessContainer.style.display = 'flex';
      if (elBar1) elBar1.style.display = 'none';
      if (elBar2) elBar2.style.display = 'none';
      if (elBar3) elBar3.style.display = 'none';

    } else {
      // Mode A: "Prüfer-Simulation" (Stepped disclosure)
      if (elStepperIndicatorBar) elStepperIndicatorBar.style.display = 'flex';
      if (elOralToolsBar) elOralToolsBar.style.display = 'flex';

      if (qState.revealed || qState.submitted) {
        toggleStep2(true);
        toggleStep3(true);
        if (elRevealContainer) elRevealContainer.style.display = 'none';
        if (elHighImpactRubric) {
          elHighImpactRubric.style.display = 'flex';
          if (typeof switchRubricTab === 'function') switchRubricTab('solution');
        }
        if (elSelfAssessContainer) elSelfAssessContainer.style.display = 'flex';
        if (elBar1) elBar1.style.display = 'none';
        if (elBar2) elBar2.style.display = 'none';
        if (elBar3) elBar3.style.display = 'none';
      } else {
        // Progressive disclosure: Start at Step 1, advance step-by-step
        toggleStep2(false);
        toggleStep3(false);
        if (elRevealContainer) elRevealContainer.style.display = 'flex';
        if (elHighImpactRubric) elHighImpactRubric.style.display = 'none';
        if (elSelfAssessContainer) elSelfAssessContainer.style.display = 'none';
        if (elBar1) elBar1.style.display = 'flex';
        if (elBar2) elBar2.style.display = 'none';
        if (elBar3) elBar3.style.display = 'none';
      }
    }

    // Self-assessment status buttons & Dock sync
    const elDockSelfAssess = document.getElementById('dock-self-assess');
    const elBtnDockKnewIt = document.getElementById('btn-dock-knew-it');
    const elBtnDockDidntKnow = document.getElementById('btn-dock-didnt-know');

    const isOpenCase = (!currentQ.options || !currentQ.options.length);
    const isAnswerRevealed = qState.revealed || qState.submitted;

    if (elDockSelfAssess) {
      elDockSelfAssess.style.display = (isOpenCase && isAnswerRevealed) ? 'flex' : 'none';
    }

    if (qState.submitted) {
      if (qState.isCorrect) {
        if (elBtnKnewIt) elBtnKnewIt.classList.add('selected');
        if (elBtnDidntKnow) elBtnDidntKnow.classList.remove('selected');
        if (elBtnDockKnewIt) elBtnDockKnewIt.classList.add('selected');
        if (elBtnDockDidntKnow) elBtnDockDidntKnow.classList.remove('selected');
      } else {
        if (elBtnKnewIt) elBtnKnewIt.classList.remove('selected');
        if (elBtnDidntKnow) elBtnDidntKnow.classList.add('selected');
        if (elBtnDockKnewIt) elBtnDockKnewIt.classList.remove('selected');
        if (elBtnDockDidntKnow) elBtnDockDidntKnow.classList.add('selected');
      }
    } else {
      if (elBtnKnewIt) elBtnKnewIt.classList.remove('selected');
      if (elBtnDidntKnow) elBtnDidntKnow.classList.remove('selected');
      if (elBtnDockKnewIt) elBtnDockKnewIt.classList.remove('selected');
      if (elBtnDockDidntKnow) elBtnDockDidntKnow.classList.remove('selected');
    }

    // FAZ 5: Sync 3-Button Self-Assessment Buttons (Unsicher / Mit Hilfe / Prüfungssicher)
    const userQuality = qState.submitted ? (qState.quality || (qState.isCorrect ? 4 : 1)) : 0;
    const isSicherQuality = (userQuality === 5 || (userQuality === 4 && qState.isCorrect));
    const elBtnAssessUnsicher = document.getElementById('btn-assess-unsicher');
    const elBtnAssessMittel = document.getElementById('btn-assess-mittel');
    const elBtnAssessSicher = document.getElementById('btn-assess-sicher');
    const elBtnDockAssessUnsicher = document.getElementById('btn-dock-unsicher') || document.getElementById('btn-dock-assess-unsicher');
    const elBtnDockAssessMittel = document.getElementById('btn-dock-mittel') || document.getElementById('btn-dock-assess-mittel');
    const elBtnDockAssessSicher = document.getElementById('btn-dock-sicher') || document.getElementById('btn-dock-assess-sicher');

    if (elBtnAssessUnsicher) elBtnAssessUnsicher.classList.toggle('selected', userQuality === 1);
    if (elBtnAssessMittel) elBtnAssessMittel.classList.toggle('selected', userQuality === 3);
    if (elBtnAssessSicher) elBtnAssessSicher.classList.toggle('selected', isSicherQuality);
    if (elBtnDockAssessUnsicher) elBtnDockAssessUnsicher.classList.toggle('selected', userQuality === 1);
    if (elBtnDockAssessMittel) elBtnDockAssessMittel.classList.toggle('selected', userQuality === 3);
    if (elBtnDockAssessSicher) elBtnDockAssessSicher.classList.toggle('selected', isSicherQuality);

    updateStepperIndicator();
    updateAnalytics();
    if (typeof updateThumbBarNextLabel === 'function') updateThumbBarNextLabel();
    if (typeof scheduleQuestionSpeechPrewarm === 'function') scheduleQuestionSpeechPrewarm(currentQ);
  }

  // --- Reveal Answer (Open Q&A) ---
  function revealAnswer() {
    filteredQuestions = getFilteredQuestions();
    if (!filteredQuestions.length) return;

    const currentQ = filteredQuestions[state.currentIndex];
    let qState = state.answers[currentQ.id] || { userChoices: {}, submitted: false, revealed: false };

    qState.revealed = true;
    state.answers[currentQ.id] = qState;
    saveState();
    renderCurrentQuestion();
    if (typeof updateThumbBarNextLabel === 'function') updateThumbBarNextLabel();
  }

  // --- Self Assessment (Open Q&A) ---
  function selfAssess(knewIt, qualityOverride) {
    filteredQuestions = getFilteredQuestions();
    if (!filteredQuestions.length) return;

    const currentQ = filteredQuestions[state.currentIndex];
    let qState = state.answers[currentQ.id] || { userChoices: {}, submitted: false, revealed: false };

    const quality = qualityOverride !== undefined ? qualityOverride : (knewIt ? 4 : 1);
    qState.submitted = true;
    qState.isCorrect = knewIt;
    qState.quality = quality;
    state.answers[currentQ.id] = qState;

    // Automatic SuperMemo-2 Spaced Repetition calculation
    let sm2Item = null;
    if (typeof SM2Engine !== 'undefined') {
      state.sm2Data = state.sm2Data || {};
      state.sm2Data[currentQ.id] = SM2Engine.calculateSM2(quality, state.sm2Data[currentQ.id]);
      sm2Item = state.sm2Data[currentQ.id];
    }

    if (knewIt) {
      const days = sm2Item ? sm2Item.interval : 1;
      const ease = sm2Item ? sm2Item.easeFactor : '2.5';
      showToast(`✅ Gewusst! SM-2 Intervall: Wiederholung in ${days} Tag(en) (EF: ${ease})`, 'success', 3200);
    } else {
      showToast(`🔄 Im Wiederholungs-Fokus gespeichert (morgen fällig).`, 'info', 3200);
    }

    // Daily study count tracking
    const todayStr = new Date().toISOString().slice(0, 10);
    if (state.dailyDate !== todayStr) {
      state.dailyDate = todayStr;
      state.dailyCount = 0;
    }
    state.dailyCount = (state.dailyCount || 0) + 1;

    saveState();
    renderCurrentQuestion();
    updateAnalytics();
  }

  // --- Check & Submit Answer (Interactive Options Mode) ---
  function checkAnswer() {
    filteredQuestions = getFilteredQuestions();
    if (!filteredQuestions.length) return;

    const currentQ = filteredQuestions[state.currentIndex];
    if (!currentQ.options || !currentQ.options.length) {
      revealAnswer();
      return;
    }
    let qState = state.answers[currentQ.id] || { userChoices: {}, submitted: false };

    if (qState.submitted) {
      // Reset for re-trying
      qState.submitted = false;
      qState.userChoices = {};
      state.answers[currentQ.id] = qState;
      saveState();
      renderCurrentQuestion();
      showToast(`🔄 Frage zur erneuten Bearbeitung zurückgesetzt.`, 'info', 2500);
      return;
    }

    // Check if user has answered all options
    const unAnsweredKeys = currentQ.options.filter(opt => qState.userChoices[opt.key] === undefined);
    if (unAnsweredKeys.length > 0) {
      const keysStr = unAnsweredKeys.map(o => o.key.toUpperCase()).join(', ');
      
      // Highlight the unanswered option cards with gentle warning pulse
      if (elOptionsContainer) {
        unAnsweredKeys.forEach(opt => {
          const card = elOptionsContainer.querySelector(`.option-card-item[data-key="${opt.key}"]`);
          if (card) {
            card.classList.remove('opt-card-warning');
            void card.offsetWidth; // Force reflow to replay pulse
            card.classList.add('opt-card-warning');
          }
        });
      }

      showToast(`Bitte alle Aussagen bewerten! Noch offen: ${keysStr}`, 'warning', 4000);
      return;
    }

    // Calculate score
    let correctCount = 0;
    currentQ.options.forEach(opt => {
      if (qState.userChoices[opt.key] === opt.is_correct) {
        correctCount++;
      }
    });

    const totalOpts = currentQ.options.length;
    const isPassed = (correctCount / totalOpts) >= 0.8;

    qState.submitted = true;
    qState.isCorrect = isPassed;
    state.answers[currentQ.id] = qState;

    // Automatic SuperMemo-2 Spaced Repetition calculation for MCQ options
    let sm2Feedback = null;
    if (typeof SM2Engine !== 'undefined') {
      state.sm2Data = state.sm2Data || {};
      const quality = isPassed ? 4 : 1;
      state.sm2Data[currentQ.id] = SM2Engine.calculateSM2(quality, state.sm2Data[currentQ.id]);
      sm2Feedback = state.sm2Data[currentQ.id];
    }

    // Instant Clinical Feedback Toast
    if (isPassed) {
      const repTxt = sm2Feedback ? ` • Wiederholung in ${sm2Feedback.interval} Tag(en)` : '';
      showToast(`🎯 Bestanden! ${correctCount}/${totalOpts} Aussagen richtig bewertet${repTxt}`, 'success', 4000);
    } else {
      showToast(`⚠️ Nicht bestanden (${correctCount}/${totalOpts} richtig). Zur Wiederholung markiert.`, 'error', 4000);
    }

    // Authentic calendar day & consecutive streak tracking
    state.studyDays = state.studyDays || [];
    const todayDateStr = new Date().toISOString().slice(0, 10);
    if (!state.studyDays.includes(todayDateStr)) {
      state.studyDays.push(todayDateStr);
    }
    if (isPassed) {
      state.sessionStreak = (state.sessionStreak || 0) + 1;
    } else {
      state.sessionStreak = 0;
    }

    // Daily study count tracking
    const todayStrCheck = new Date().toISOString().slice(0, 10);
    if (state.dailyDate !== todayStrCheck) {
      state.dailyDate = todayStrCheck;
      state.dailyCount = 0;
    }
    state.dailyCount = (state.dailyCount || 0) + 1;

    saveState();
    renderCurrentQuestion();
    updateAnalytics();
  }

  // --- Flag for Review / Wiederholen ---
  function toggleFlagForReview() {
    filteredQuestions = getFilteredQuestions();
    if (!filteredQuestions.length) return;

    const currentQ = filteredQuestions[state.currentIndex];
    state.flagged[currentQ.id] = !state.flagged[currentQ.id];

    saveState();
    renderCurrentQuestion();
  }

  // --- ÄKNO Düsseldorf Exam Readiness Index Engine ---
  function calculateExamReadiness() {
    const total = EXAM_QUESTIONS.length;
    
    // Pillar 1: High-Yield & Düsseldorfer Protokoll-Fälle (35 pts max)
    const hyQuestions = EXAM_QUESTIONS.filter(q => q.is_high_yield || q.is_dus_protocol || (q.source_book && q.source_book.includes('Düsseldorf')));
    const hyAnsweredPassed = hyQuestions.filter(q => state.answers[q.id] && state.answers[q.id].submitted && state.answers[q.id].isCorrect).length;
    const hyScore = hyQuestions.length > 0 ? (hyAnsweredPassed / hyQuestions.length) * 35 : 0;

    // Pillar 2: Patient Safety & K.O.-Kriterien Radar (30 pts max - optimized lookup)
    const criticalQuestions = EXAM_QUESTIONS.filter(q => {
      return (q.examiner_tip && q.examiner_tip.toLowerCase().includes('k.o.')) ||
             (q.pitfalls && q.pitfalls.length > 15) ||
             (q.is_dus_protocol) ||
             (q.category && (q.category.includes('Notfall') || q.category.includes('Atemweg') || q.category.includes('Intensiv')));
    });
    const criticalFailed = criticalQuestions.filter(q => state.answers[q.id] && state.answers[q.id].submitted && !state.answers[q.id].isCorrect).length;
    const safetyScore = Math.max(0, Math.round(30 - (criticalFailed * 5)));

    // Pillar 3: SM-2 Long-Term Retention & Dosierungs-Mastery (20 pts max)
    let sm2Mastered = 0;
    if (state.sm2Data) {
      Object.values(state.sm2Data).forEach(item => {
        if (item && item.interval >= 6 && item.repetition >= 2) {
          sm2Mastered++;
        }
      });
    }
    const sm2Score = Math.min(20, Math.round((sm2Mastered / Math.max(1, Math.min(total, 60))) * 20));

    // Pillar 4: Oral Fluency & Spoken Simulation (15 pts max)
    const oralQuestions = EXAM_QUESTIONS.filter(q => !q.options || !q.options.length);
    const oralPassed = oralQuestions.filter(q => state.answers[q.id] && state.answers[q.id].submitted && state.answers[q.id].isCorrect).length;
    const oralScore = Math.min(15, Math.round((oralPassed / Math.max(1, Math.min(oralQuestions.length, 50))) * 15));

    const totalScore = Math.min(100, Math.round(hyScore + safetyScore + sm2Score + oralScore));

    return {
      totalScore,
      hyScore: Math.round(hyScore),
      hyAnsweredPassed,
      hyTotal: hyQuestions.length,
      safetyScore,
      criticalFailed,
      criticalTotal: criticalQuestions.length,
      sm2Score,
      sm2Mastered,
      oralScore,
      oralPassed,
      oralTotal: oralQuestions.length
    };
  }

  function renderReadinessModal() {
    const r = calculateExamReadiness();

    const elHeroCard = document.getElementById('readiness-hero-card');
    const elScoreVal = document.getElementById('readiness-score-val');
    const elVerdictBadge = document.getElementById('readiness-verdict-badge');
    const elVerdictTitle = document.getElementById('readiness-verdict-title');
    const elVerdictDesc = document.getElementById('readiness-verdict-desc');

    if (elScoreVal) elScoreVal.textContent = `${r.totalScore}%`;
    if (elHeroCard) {
      const deg = Math.round((r.totalScore / 100) * 360);
      elHeroCard.style.setProperty('--readiness-deg', `${deg}deg`);
    }

    if (elVerdictBadge && elVerdictTitle && elVerdictDesc) {
      if (r.criticalFailed > 0) {
        elVerdictBadge.className = 'readiness-verdict-badge status-unprepared';
        elVerdictBadge.textContent = '🚨 K.O.-Kriterium Verletzt';
        elVerdictTitle.textContent = 'Akutes Durchfall-Risiko bei ÄKNO Düsseldorf';
        elVerdictDesc.textContent = `In ${r.criticalFailed} kritischen Notfallfällen wurde ein potenziell tödlicher Kardinalfehler registriert. Bei der Facharztprüfung vor Prof. Annecke oder Prof. Hohn führt das Verkennen vitaler K.O.-Kriterien (z.B. MH, LAST, CICO, Notfall-Sectio) zum sofortigen Abbruch der Prüfung!`;
      } else if (r.totalScore >= 80) {
        elVerdictBadge.className = 'readiness-verdict-badge status-ready';
        elVerdictBadge.textContent = '🟢 Prüfungsreif (ÄKNO Düsseldorf)';
        elVerdictTitle.textContent = 'Exzellente Vorbereitung auf das Facharzt-Kolloquium';
        elVerdictDesc.textContent = 'Patientensicherheit und Notfall-Algorithmen (MH, LAST, CICO, Anaphylaxie, Massentransfusion) sind verlässlich abrufbar. Die 4-Stufen-Prüfungsrhetorik wird beherrscht. Beste Voraussetzungen für das Bestehen!';
      } else if (r.totalScore >= 55) {
        elVerdictBadge.className = 'readiness-verdict-badge status-conditional';
        elVerdictBadge.textContent = '🟡 Bedingt Prüfungsreif (Aufbautraining nötig)';
        elVerdictTitle.textContent = 'Gute Grundlagen – Fokus auf Düsseldorfer Protokolle';
        elVerdictDesc.textContent = 'Das theoretische Grundgerüst steht, jedoch fehlen noch Routine in den spezifischen Düsseldorfer Prüferfällen und die Festigung wichtiger Notfalldosierungen im Langzeitgedächtnis.';
      } else {
        elVerdictBadge.className = 'readiness-verdict-badge status-unprepared';
        elVerdictBadge.textContent = '🔴 Noch nicht prüfungsreif';
        elVerdictTitle.textContent = 'Umfassendes systematisches Training erforderlich';
        elVerdictDesc.textContent = 'Derzeit sind noch zu wenige Original-Protokollfälle und Notfallalgorithmen abgeschlossen. Es besteht ein hohes Risiko für Wissenslücken in unvorhergesehenen Prüfungssituationen.';
      }
    }

    // Update 4 Pillars
    const setPillar = (scoreId, fillId, textId, score, maxScore, text) => {
      const elS = document.getElementById(scoreId);
      const elF = document.getElementById(fillId);
      const elT = document.getElementById(textId);
      if (elS) elS.textContent = `${score} / ${maxScore} Pkt`;
      if (elF) elF.style.width = `${Math.min(100, Math.round((score / maxScore) * 100))}%`;
      if (elT) elT.textContent = text;
    };

    setPillar('pillar-hy-score', 'pillar-hy-fill', 'pillar-hy-text', r.hyScore, 35, `${r.hyAnsweredPassed} von ${r.hyTotal} ÄKNO Top-Fragen gelöst`);
    setPillar('pillar-safety-score', 'pillar-safety-fill', 'pillar-safety-text', r.safetyScore, 30, r.criticalFailed === 0 ? '🛡️ 100% Patientensicherheit – keine Kardinalfehler' : `⚠️ ${r.criticalFailed} Kardinalfehler registriert`);
    setPillar('pillar-sm2-score', 'pillar-sm2-fill', 'pillar-sm2-text', r.sm2Score, 20, `${r.sm2Mastered} Fakten im festen Langzeitgedächtnis (≥ 6 Tage)`);
    setPillar('pillar-oral-score', 'pillar-oral-fill', 'pillar-oral-text', r.oralScore, 15, `${r.oralPassed} mündliche Prüfungsfälle sicher strukturiert`);

    // Dynamic Recommendations
    const elRecList = document.getElementById('readiness-recommendations-list');
    if (elRecList) {
      elRecList.innerHTML = '';
      const recs = [];

      if (r.criticalFailed > 0) {
        recs.push({
          isCrit: true,
          txt: `🚨 <strong>Kardinalfehler sofort eliminieren:</strong> Wiederholen Sie dringend die ${r.criticalFailed} falsch beantworteten Notfallfragen (Maligne Hyperthermie, LAST, Notfallintubation).`
        });
      }

      if (r.hyAnsweredPassed < 50) {
        recs.push({
          isCrit: false,
          txt: '🏛️ <strong>Düsseldorfer Protokollfälle:</strong> Trainieren Sie prioritär die echten Prüfungsprotokolle von Prof. Annecke & Prof. Hohn (Leverkusen / ÄKNO).'
        });
      }

      if (r.sm2Mastered < 20) {
        recs.push({
          isCrit: false,
          txt: '🧠 <strong>Dosierungssicherheit im Langzeitgedächtnis:</strong> Nutzen Sie den SM-2 Modus für exakte Notfalldosierungen (Dantrolen, Intralipid, Adrenalin, Sugammadex).'
        });
      }

      if (r.oralPassed < 15) {
        recs.push({
          isCrit: false,
          txt: '🗣️ <strong>60-Sekunden Mündliche Rhetorik:</strong> Sprechen Sie Ihre Antworten mit Taste [V] laut ein, um Prüfungshemmungen abzubauen.'
        });
      }

      if (!recs.length) {
        recs.push({
          isCrit: false,
          txt: '⭐ <strong>Höchste Prüfungsreife:</strong> Halten Sie Ihre Tagesziele aufrecht und absolvieren Sie 1–2 vollständige 45-Minuten Prüfungssimulationen vor dem Examen.'
        });
      }

      recs.forEach(rec => {
        const item = document.createElement('div');
        item.className = 'readiness-rec-item' + (rec.isCrit ? ' rec-critical' : '');
        item.innerHTML = rec.txt;
        elRecList.appendChild(item);
      });
    }
  }

  // --- Update Analytics & Dashboard ---
  function updateAnalytics() {
    const total = EXAM_QUESTIONS.length;
    const answeredEntries = Object.values(state.answers).filter(a => a.submitted);
    const answeredCount = answeredEntries.length;
    const correctCount = answeredEntries.filter(a => a.isCorrect).length;
    const reviewCount = Object.values(state.flagged).filter(Boolean).length;

    const accuracyPct = answeredCount > 0 ? Math.round((correctCount / answeredCount) * 100) : 0;
    const progressPct = Math.round((answeredCount / total) * 100);

    if (elStatTotal) elStatTotal.textContent = total;
    if (elStatAnswered) elStatAnswered.textContent = answeredCount;
    if (elStatAccuracy) elStatAccuracy.textContent = `${accuracyPct}%`;
    if (elStatReview) elStatReview.textContent = reviewCount;
    if (elProgressBar) elProgressBar.style.width = `${progressPct}%`;

    const elStatProgressText = document.getElementById('stat-progress-text');
    if (elStatProgressText) {
      elStatProgressText.textContent = `${answeredCount} / ${total} (${progressPct}%)`;
    }

    // Dynamic ÄKNO Exam Readiness Score
    const readiness = calculateExamReadiness();
    const elStatReadiness = document.getElementById('stat-readiness-score');
    const elBadgeReadiness = document.getElementById('badge-readiness-trigger');
    if (elStatReadiness) {
      elStatReadiness.textContent = `${readiness.totalScore}%`;
    }
    if (elBadgeReadiness) {
      if (readiness.criticalFailed > 0) {
        elBadgeReadiness.style.borderColor = 'var(--danger)';
        elBadgeReadiness.style.background = 'var(--danger-bg)';
        if (elStatReadiness) elStatReadiness.style.color = 'var(--danger)';
      } else if (readiness.totalScore >= 80) {
        elBadgeReadiness.style.borderColor = 'var(--success)';
        elBadgeReadiness.style.background = 'var(--success-bg)';
        if (elStatReadiness) elStatReadiness.style.color = 'var(--success)';
      } else {
        elBadgeReadiness.style.borderColor = 'rgba(13, 148, 136, 0.35)';
        elBadgeReadiness.style.background = '';
        if (elStatReadiness) elStatReadiness.style.color = '';
      }
    }

    // Authentic Streak calculations (Calendar Days & Answer Streaks)
    const elStatStreak = document.getElementById('stat-streak');
    const elStatSessionStreak = document.getElementById('stat-session-streak');
    if (elStatStreak) {
      const activeDays = (state.studyDays && Array.isArray(state.studyDays)) ? state.studyDays.length : (answeredCount > 0 ? 1 : 0);
      elStatStreak.textContent = activeDays > 0 ? `${activeDays} ${activeDays === 1 ? 'Tag' : 'Tage'}` : '0 Tage';
    }
    if (elStatSessionStreak) {
      const consecutive = state.sessionStreak || 0;
      elStatSessionStreak.textContent = `⚡ ${consecutive} in Folge`;
    }

    const elStatHy = document.getElementById('stat-hy');
    if (elStatHy) {
      const hyCount = EXAM_QUESTIONS.filter(q => q.is_high_yield).length;
      elStatHy.textContent = hyCount;
    }

    // Dynamic SM-2 Spaced Repetition Due Counter on Filter Chip
    let sm2DueCount = 0;
    if (state.sm2Data) {
      const now = Date.now();
      Object.values(state.sm2Data).forEach(item => {
        if (item && item.dueDate && now >= item.dueDate) {
          sm2DueCount++;
        }
      });
    }
    const elChipSm2 = document.querySelector('.filter-chip[data-filter="sm2_due"]');
    if (elChipSm2) {
      elChipSm2.textContent = `🧠 Spaced Repetition (${sm2DueCount} fällig)`;
    }

    // Daily Goal calculation
    const todayStr = new Date().toISOString().slice(0, 10);
    if (state.dailyDate !== todayStr) {
      state.dailyDate = todayStr;
      state.dailyCount = 0;
    }
    const elStatDailyGoal = document.getElementById('stat-daily-goal');
    const elDailyGoalBarFill = document.getElementById('daily-goal-bar-fill');
    if (elStatDailyGoal) {
      elStatDailyGoal.textContent = `${state.dailyCount || 0} / 20`;
    }
    if (elDailyGoalBarFill) {
      const goalPct = Math.min(100, Math.round(((state.dailyCount || 0) / 20) * 100));
      elDailyGoalBarFill.style.width = `${goalPct}%`;
    }
  }

  // ⌘K Search Shortcut listener
  document.addEventListener('keydown', (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      const elToolbar = document.getElementById('toolbar-clean');
      const elBtnFilters = document.getElementById('btn-toggle-filters');
      if (elToolbar && (elToolbar.style.display === 'none' || !elToolbar.style.display) && elBtnFilters) {
        elBtnFilters.click();
      }
      if (elSearchInput) elSearchInput.focus();
    }
  });

  // --- Render Direct Jump Modal Grid (Categorized by Topics with Live Search & Filtering) ---
  let jumpModalSearchQuery = '';
  let jumpModalFilter = 'all';

  function renderJumpModalGrid() {
    if (!elQuestionGrid) return;
    elQuestionGrid.innerHTML = '';

    const query = jumpModalSearchQuery.trim().toLowerCase();
    
    // Filter questions based on modal search and chips
    const matchingQuestions = EXAM_QUESTIONS.filter(q => {
      // 1. Chip filter
      const qAns = state.answers[q.id];
      const isFlagged = !!state.flagged[q.id];
      if (jumpModalFilter === 'dus') {
        const isDus = !!q.is_dus_protocol || (q.source_book && (q.source_book.includes('Düsseldorf') || q.source_book.includes('D\u00fcsseldorf')));
        if (!isDus) return false;
      } else if (jumpModalFilter === 'high_yield') {
        if (!q.is_high_yield) return false;
      } else if (jumpModalFilter === 'unanswered') {
        if (qAns && qAns.submitted) return false;
      } else if (jumpModalFilter === 'incorrect') {
        if (!qAns || !qAns.submitted || qAns.isCorrect) return false;
      } else if (jumpModalFilter === 'review') {
        if (!isFlagged) return false;
      } else if (jumpModalFilter === 'notes') {
        const hasNote = state.userNotes && state.userNotes[q.id] && state.userNotes[q.id].trim();
        if (!hasNote) return false;
      }

      // 2. Text query
      if (query) {
        const textToSearch = [
          q.stem_de, q.stem_tr, q.question_de, q.question_tr,
          q.answer_de, q.category, q.source_book, q.examiner_tip
        ].filter(Boolean).join(' ').toLowerCase();
        if (!textToSearch.includes(query)) return false;
      }

      return true;
    });

    if (matchingQuestions.length === 0) {
      elQuestionGrid.innerHTML = '<div style="text-align: center; padding: 2rem; color: var(--text-muted); font-size: 0.95rem;">🔍 Keine Fragen gefunden für diese Filterauswahl.</div>';
      return;
    }

    const categories = Array.from(new Set(matchingQuestions.map(q => q.category)));
    
    categories.forEach(cat => {
      const catQuestions = matchingQuestions.filter(q => q.category === cat);
      if (!catQuestions.length) return;

      const block = document.createElement('div');
      block.className = 'q-grid-category-block';

      const title = document.createElement('div');
      title.className = 'grid-category-title';
      title.textContent = `${cat} (${catQuestions.length})`;
      block.appendChild(title);

      const gridSub = document.createElement('div');
      gridSub.className = 'question-grid';

      catQuestions.forEach(q => {
        const globalIdx = EXAM_QUESTIONS.findIndex(item => item.id === q.id) + 1;
        const btn = document.createElement('button');
        btn.className = 'q-grid-btn';
        btn.textContent = globalIdx;

        // Tooltip snippet
        const promptSnippet = (q.stem_de || q.question_de || '').substring(0, 75) + '...';
        btn.title = `Frage ${globalIdx}: ${promptSnippet}`;

        const qAns = state.answers[q.id];
        const isFlagged = !!state.flagged[q.id];
        const hasNote = state.userNotes && state.userNotes[q.id] && state.userNotes[q.id].trim();

        if (hasNote) {
          btn.classList.add('has-user-note');
        }

        if (isFlagged) {
          btn.classList.add('flagged-review');
        } else if (qAns && qAns.submitted) {
          if (qAns.isCorrect) {
            btn.classList.add('answered-correct');
          } else {
            btn.classList.add('answered-incorrect');
          }
        }

        const filteredIdx = filteredQuestions.findIndex(fq => fq.id === q.id);
        if (filteredIdx !== -1 && filteredIdx === state.currentIndex) {
          btn.classList.add('current');
        }

        btn.addEventListener('click', () => {
          if (filteredIdx === -1) {
            state.filterMode = 'all';
            state.categoryFilter = 'all';
            state.searchQuery = '';
            if (elSearchInput) elSearchInput.value = '';
            if (elCategoryFilter) elCategoryFilter.value = 'all';
            elFilterChips.forEach(c => c.classList.toggle('active', c.dataset.filter === 'all'));
            filteredQuestions = getFilteredQuestions();
          }
          
          const newIdx = filteredQuestions.findIndex(fq => fq.id === q.id);
          state.currentIndex = newIdx !== -1 ? newIdx : 0;
          saveState();
          renderCurrentQuestion();
          closeModal(elJumpModal);
        });

        gridSub.appendChild(btn);
      });

      block.appendChild(gridSub);
      elQuestionGrid.appendChild(block);
    });
  }

  function openQuestionGridModal() {
    // Wire up search & filter listeners once
    const jumpSearchInput = document.getElementById('jump-search-input');
    if (jumpSearchInput && !jumpSearchInput.dataset.wired) {
      jumpSearchInput.dataset.wired = 'true';
      jumpSearchInput.addEventListener('input', (e) => {
        jumpModalSearchQuery = e.target.value;
        renderJumpModalGrid();
      });
    }

    const jumpChips = document.querySelectorAll('.jump-chip');
    jumpChips.forEach(chip => {
      if (!chip.dataset.wired) {
        chip.dataset.wired = 'true';
        chip.addEventListener('click', () => {
          jumpChips.forEach(c => c.classList.remove('active'));
          chip.classList.add('active');
          jumpModalFilter = chip.dataset.jumpFilter || 'all';
          renderJumpModalGrid();
        });
      }
    });

    renderJumpModalGrid();
    elJumpModal.classList.add('active');
  }

  function closeModal(modalEl) {
    if (!modalEl) return;
    modalEl.classList.remove('active');
    if (modalEl._opener && typeof modalEl._opener.focus === 'function' && document.body.contains(modalEl._opener)) {
      try { modalEl._opener.focus(); } catch (e) {}
      modalEl._opener = null;
    }
  }

  // --- Keyboard Shortcuts Quick HUD Modal ---
  const elShortcutModal = document.getElementById('shortcut-modal');
  const elBtnShortcutFloat = document.getElementById('btn-shortcut-float');
  const elShortcutModalClose = document.getElementById('shortcut-modal-close');

  function toggleShortcutModal() {
    if (!elShortcutModal) return;
    if (elShortcutModal.classList.contains('active')) {
      closeModal(elShortcutModal);
    } else {
      elShortcutModal.classList.add('active');
    }
  }

  if (elBtnShortcutFloat) {
    elBtnShortcutFloat.addEventListener('click', toggleShortcutModal);
  }
  if (elShortcutModalClose) {
    elShortcutModalClose.addEventListener('click', () => closeModal(elShortcutModal));
  }
  if (elShortcutModal) {
    elShortcutModal.addEventListener('click', (e) => {
      if (e.target === elShortcutModal) closeModal(elShortcutModal);
    });
  }

  // --- Automatic Cloud Auto-Sync Engine (RESTful API Cloud KV Store) ---
  const elBtnCloudSyncNow = document.getElementById('btn-cloud-sync-now');
  let cloudSyncTimer = null;

  function updateCloudSyncBadge(status) {
    if (!elCloudSyncStatus) return;
    if (status === 'syncing') {
      elCloudSyncStatus.className = 'cloud-sync-badge syncing';
      elCloudSyncStatus.innerHTML = '<span class="cloud-icon">🔄</span> <span class="cloud-text">Speichert...</span>';
      elCloudSyncStatus.style.display = 'inline-flex';
    } else if (status === 'synced') {
      elCloudSyncStatus.className = 'cloud-sync-badge';
      elCloudSyncStatus.innerHTML = '<span class="cloud-icon">☁️</span> <span class="cloud-text">Synchronisiert</span>';
      elCloudSyncStatus.style.display = 'inline-flex';
    } else if (status === 'offline') {
      elCloudSyncStatus.className = 'cloud-sync-badge offline';
      elCloudSyncStatus.innerHTML = '';
      elCloudSyncStatus.style.display = 'none';
    }
  }

  // Pull latest cloud state asynchronously on app boot
  async function syncFromCloud() {
    try {
      updateCloudSyncBadge('syncing');
      const cloudState = (typeof StorageSync !== 'undefined' && typeof StorageSync.fetchFromCloud === 'function')
        ? await StorageSync.fetchFromCloud(CLOUD_SYNC_ENDPOINT)
        : null;

      if (cloudState) {
        // Field-by-field union merge: prevent overwriting newer bookmarks, notes, or answers
        if (typeof StorageSync !== 'undefined' && typeof StorageSync.mergeCloudState === 'function') {
          state = StorageSync.mergeCloudState(state, cloudState);
        } else {
          // Fallback robustAnswers & robustSm2 union merge
          const cloudAnswers = cloudState.answers || {};
          const localAnswers = state.answers || {};
          const allQIds = new Set([...Object.keys(cloudAnswers), ...Object.keys(localAnswers)]);
          const robustAnswers = {};
          allQIds.forEach(id => {
            const cAns = cloudAnswers[id];
            const lAns = localAnswers[id];
            robustAnswers[id] = (cAns && lAns) ? ((lAns.submitted || lAns.revealed) ? lAns : cAns) : (lAns || cAns);
          });
          const cloudSm2 = cloudState.sm2Cards || {};
          const localSm2 = state.sm2Cards || {};
          const allSm2Ids = new Set([...Object.keys(cloudSm2), ...Object.keys(localSm2)]);
          const robustSm2 = {};
          allSm2Ids.forEach(id => {
            const cCard = cloudSm2[id];
            const lCard = localSm2[id];
            robustSm2[id] = (cCard && lCard) ? ((new Date(lCard.lastReviewed || 0).getTime() >= new Date(cCard.lastReviewed || 0).getTime()) ? lCard : cCard) : (lCard || cCard);
          });
          state.answers = robustAnswers;
          state.sm2Cards = robustSm2;
        }

        saveStateLocalOnly();
        updateAnalytics();
        renderCurrentQuestion();
        pushToCloudDebounced();
        updateCloudSyncBadge('synced');
        return true;
      } else {
        updateCloudSyncBadge('offline');
        return false;
      }
    } catch (e) {
      updateCloudSyncBadge('offline');
      return false;
    }
  }

  // Push local state to cloud with 600ms debounce
  function pushToCloudDebounced() {
    if (!isUserAuthenticated()) return;
    updateCloudSyncBadge('syncing');
    if (cloudSyncTimer) clearTimeout(cloudSyncTimer);
    cloudSyncTimer = setTimeout(() => {
      pushToCloud();
    }, 600);
  }

  async function pushToCloud() {
    if (!isUserAuthenticated()) return;
    try {
      const ok = (typeof StorageSync !== 'undefined' && typeof StorageSync.pushToCloud === 'function')
        ? await StorageSync.pushToCloud(state, CLOUD_SYNC_ENDPOINT)
        : false;
      updateCloudSyncBadge(ok ? 'synced' : 'offline');
    } catch (e) {
      updateCloudSyncBadge('offline');
    }
  }

  function saveStateLocalOnly() {
    // Synchronize dual-named keys and preserve Study view read progress before persisting
    if (state.userNotes || state.notes) {
      const mergedNotes = { ...(state.notes || {}), ...(state.userNotes || {}) };
      state.userNotes = mergedNotes;
      state.notes = mergedNotes;
    }
    if (state.sm2Data || state.sm2Cards) {
      const mergedSm2 = { ...(state.sm2Cards || {}), ...(state.sm2Data || {}) };
      state.sm2Data = mergedSm2;
      state.sm2Cards = mergedSm2;
    }
    if (state.dailyCount || state.dailyReviews) {
      const mergedDaily = { ...(state.dailyReviews || {}), ...(state.dailyCount || {}) };
      state.dailyCount = mergedDaily;
      state.dailyReviews = mergedDaily;
    }
    try {
      const latestStudyRead = JSON.parse(localStorage.getItem('facharzt_melis_read_status_v1') || '{}');
      if (latestStudyRead && typeof latestStudyRead === 'object') {
        state.studyReadStatus = { ...(state.studyReadStatus || {}), ...latestStudyRead };
      }
    } catch (e) {}

    if (typeof StorageSync !== 'undefined' && typeof StorageSync.saveLocal === 'function') {
      StorageSync.saveLocal(state, STORAGE_KEY);
    } else {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      } catch (e) {}
    }
  }

  // --- LocalStorage & Device Synchronization Engine ---
  function saveState() {
    saveStateLocalOnly();
    pushToCloudDebounced();
  }

  function loadState() {
    try {
      let saved = localStorage.getItem(STORAGE_KEY);
      if (!saved) {
        saved = localStorage.getItem('facharzt_anaesthesie_state_v1');
      }
      if (saved) {
        const parsed = JSON.parse(saved);
        state = { ...state, ...parsed };
        if (!state.speechRateMigratedV2) {
          state.speechRate = 1.15;
          state.speechRateMigratedV2 = true;
          saveStateLocalOnly();
        }
      }
    } catch (e) {
      console.error('LocalStorage read error:', e);
    }

    document.documentElement.setAttribute('data-theme', state.theme);
    if (elSubToggle) {
      if (state.subtitleMode) {
        elSubToggle.classList.add('active');
      } else {
        elSubToggle.classList.remove('active');
      }
    }

    const isSim = (state.studyMode === 'simulation');
    document.body.classList.toggle('mode-simulation-active', isSim);
    const isExamActive = (state.viewMode === 'exam') || (typeof mockExamState !== 'undefined' && mockExamState && mockExamState.isActive);
    if (elExamSimulationBar) {
      elExamSimulationBar.style.display = isExamActive ? 'flex' : 'none';
    }

    if (state.studyMode) {
      if (elModeTabSim) elModeTabSim.classList.toggle('active', state.studyMode === 'simulation');
      if (elModeTabGuide) elModeTabGuide.classList.toggle('active', state.studyMode === 'guideline');
      if (elModeTabCloze) elModeTabCloze.classList.toggle('active', state.studyMode === 'flashcard');
    }

    if (isExamActive) {
      startExamSimulationTimer();
      acquireWakeLock();
    }

    const elAudioSpeedDisplay = document.getElementById('audio-speed-display');
    if (elAudioSpeedDisplay && state.speechRate) {
      elAudioSpeedDisplay.textContent = `${state.speechRate}x`;
    }
    const elTtsVoiceSelect = document.getElementById('tts-voice-mode-select');
    if (elTtsVoiceSelect && state.ttsVoiceMode) {
      elTtsVoiceSelect.value = state.ttsVoiceMode;
    }

    if (elAmbossPillarFilter && state.ambossPillarFilter) {
      elAmbossPillarFilter.value = state.ambossPillarFilter;
    }
    if (elTypeFilter && state.typeFilter) {
      elTypeFilter.value = state.typeFilter;
    }
    if (state.filterMode && elFilterChips) {
      let activeChipLabel = 'Alle Fragen';
      elFilterChips.forEach(c => {
        const isMatch = (c.dataset.filter === state.filterMode);
        c.classList.toggle('active', isMatch);
        if (isMatch) activeChipLabel = c.textContent.trim();
      });
      const elBadge = document.getElementById('active-filter-badge');
      if (elBadge) elBadge.textContent = activeChipLabel;
    }

    // Trigger cloud auto-sync asynchronously only when authenticated
    if (isUserAuthenticated()) {
      syncFromCloud();
    }
  }

  if (elBtnCloudSyncNow) {
    elBtnCloudSyncNow.addEventListener('click', async () => {
      const ok = await syncFromCloud();
      if (ok) {
        showToast('☁️ Cloud-Synchronisation erfolgreich ausgeführt!', 'success', 3500);
      } else {
        showToast('⚠️ Cloud-Synchronisation fehlgeschlagen oder offline.', 'warning', 3500);
      }
    });
  }

  // --- Export Progress (JSON Backup) ---
  if (elBtnExportProgress) {
    elBtnExportProgress.addEventListener('click', () => {
      const backupData = {
        version: '2.0',
        timestamp: new Date().toISOString(),
        state: state
      };

      const blob = new Blob([JSON.stringify(backupData, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `facharzt_anaesthesie_sicherung_${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
    });
  }

  // --- Import Progress ---
  if (elBtnImportTrigger && elImportFileInput) {
    elBtnImportTrigger.addEventListener('click', () => elImportFileInput.click());
  }

  if (elImportFileInput) {
    elImportFileInput.addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (!file) return;

      const reader = new FileReader();
      reader.onload = (event) => {
        try {
          const imported = JSON.parse(event.target.result);
          if (imported && imported.state && typeof imported.state === 'object' && !Array.isArray(imported.state)) {
            const safeState = { ...imported.state };
            delete safeState.__proto__;
            delete safeState.constructor;
            delete safeState.prototype;
            state = { ...state, ...safeState };
            saveState();
            renderCurrentQuestion();
            showToast('✅ Lernfortschritt erfolgreich importiert!', 'success', 3500);
            closeModal(elSettingsModal);
          } else {
            showToast('❌ Ungültige Sicherungsdatei.', 'error', 3500);
          }
        } catch (err) {
          showToast('❌ Fehler beim Lesen der Sicherungsdatei.', 'error', 3500);
        } finally {
          elImportFileInput.value = '';
        }
      };
      reader.readAsText(file);
    });
  }

  // --- Confirmed Reset Progress ---
  if (elBtnResetProgress) {
    elBtnResetProgress.addEventListener('click', () => {
      const confirmed = confirm("⚠️ Sind Sie sicher, dass Sie Ihren gesamten Lernfortschritt zurücksetzen möchten?\n\nAlle gespeicherten Antworten und Erfolgsstatistiken werden unwiderruflich gelöscht!");
      if (confirmed) {
        localStorage.removeItem(STORAGE_KEY);
        state.answers = {};
        state.flagged = {};
        state.userNotes = {};
        state.sm2Data = {};
        state.sm2Cards = {};
        state.dailyCount = 0;
        state.currentIndex = 0;
        saveState();
        updateAnalytics();
        renderCurrentQuestion();
        showToast('🗑️ Lernfortschritt komplett zurückgesetzt.', 'info', 3500);
        closeModal(elSettingsModal);
      }
    });
  }

  // --- Apple-Grade Tools & SOPs Dropdown Navigation ---
  const elNavToolsBtn = document.getElementById('nav-tools-menu-btn');
  const elNavToolsDropdown = document.getElementById('nav-tools-dropdown');
  if (elNavToolsBtn && elNavToolsDropdown) {
    elNavToolsBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const isOpen = elNavToolsDropdown.classList.toggle('active');
      elNavToolsBtn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
    });

    elNavToolsDropdown.querySelectorAll('.dropdown-item').forEach(item => {
      item.addEventListener('click', () => {
        elNavToolsDropdown.classList.remove('active');
        elNavToolsBtn.setAttribute('aria-expanded', 'false');
      });
    });

    document.addEventListener('click', (e) => {
      if (!elNavToolsDropdown.contains(e.target) && e.target !== elNavToolsBtn) {
        elNavToolsDropdown.classList.remove('active');
        elNavToolsBtn.setAttribute('aria-expanded', 'false');
      }
    });
  }

  // --- Emergency Pocket Cards Modal ---
  const elPocketTrigger = document.getElementById('pocket-trigger');
  const elPocketCardsModal = document.getElementById('pocket-cards-modal');
  const elPocketModalClose = document.getElementById('pocket-modal-close');

  if (elPocketTrigger && elPocketCardsModal) {
    elPocketTrigger.addEventListener('click', () => elPocketCardsModal.classList.add('active'));
  }
  if (elPocketModalClose && elPocketCardsModal) {
    elPocketModalClose.addEventListener('click', () => closeModal(elPocketCardsModal));
  }

  // Pocket Cards Category Filter
  const elPocketFilterBar = document.getElementById('pocket-filter-bar');
  if (elPocketFilterBar && elPocketCardsModal) {
    const filterBtns = elPocketFilterBar.querySelectorAll('.pocket-filter-btn');
    const cardItems = elPocketCardsModal.querySelectorAll('.pocket-card-item');
    const modalBody = elPocketCardsModal.querySelector('.modal-body');

    filterBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        filterBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        const filterVal = btn.getAttribute('data-filter');

        cardItems.forEach(card => {
          if (filterVal === 'all') {
            card.classList.remove('hidden');
          } else {
            const cardCat = card.getAttribute('data-category') || '';
            if (cardCat.split(' ').includes(filterVal)) {
              card.classList.remove('hidden');
            } else {
              card.classList.add('hidden');
            }
          }
        });
        if (modalBody) {
          modalBody.scrollTop = 0;
        }
      });
    });
  }

  // --- ÄKNO Düsseldorf Guide Modal ---
  const elAeknoGuideTrigger = document.getElementById('aekno-guide-trigger');
  const elAeknoGuideModal = document.getElementById('aekno-guide-modal');
  const elAeknoGuideModalClose = document.getElementById('aekno-guide-modal-close');

  if (elAeknoGuideTrigger && elAeknoGuideModal) {
    elAeknoGuideTrigger.addEventListener('click', () => elAeknoGuideModal.classList.add('active'));
  }
  if (elAeknoGuideModalClose && elAeknoGuideModal) {
    elAeknoGuideModalClose.addEventListener('click', () => closeModal(elAeknoGuideModal));
  }
  if (elAeknoGuideModal) {
    elAeknoGuideModal.addEventListener('click', (e) => {
      if (e.target === elAeknoGuideModal) closeModal(elAeknoGuideModal);
    });

    // Tab switching
    const guideTabBtns = elAeknoGuideModal.querySelectorAll('.aekno-tab-btn');
    const guidePanels = elAeknoGuideModal.querySelectorAll('.aekno-panel');
    guideTabBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        guideTabBtns.forEach(b => b.classList.remove('active'));
        guidePanels.forEach(p => {
          p.classList.remove('active');
          p.style.display = 'none';
        });
        btn.classList.add('active');
        const tabId = btn.getAttribute('data-tab');
        const targetPanel = document.getElementById(`aekno-panel-${tabId}`);
        if (targetPanel) {
          targetPanel.classList.add('active');
          targetPanel.style.display = 'block';
        }
      });
    });

    // Launch buttons
    const btnLaunchDus = document.getElementById('btn-launch-dus-cases');
    const btnLaunchHy = document.getElementById('btn-launch-aekno-hy');
    const btnLaunchMock = document.getElementById('btn-launch-mock-exam');

    if (btnLaunchDus) {
      btnLaunchDus.addEventListener('click', () => {
        closeModal(elAeknoGuideModal);
        const dusChip = document.querySelector('.filter-chip[data-filter="dus_examiners"]');
        if (dusChip) {
          dusChip.click();
        } else {
          state.filterMode = 'dus_examiners';
          state.currentIndex = 0;
          renderCurrentQuestion();
          updateAnalytics();
        }
      });
    }
    if (btnLaunchHy) {
      btnLaunchHy.addEventListener('click', () => {
        closeModal(elAeknoGuideModal);
        const hyChip = document.querySelector('.filter-chip[data-filter="high_yield"]');
        if (hyChip) {
          hyChip.click();
        } else {
          state.filterMode = 'high_yield';
          state.currentIndex = 0;
          renderCurrentQuestion();
          updateAnalytics();
        }
      });
    }
    if (btnLaunchMock) {
      btnLaunchMock.addEventListener('click', () => {
        closeModal(elAeknoGuideModal);
        const mockBtn = document.getElementById('mock-exam-trigger');
        if (mockBtn) mockBtn.click();
      });
    }
  }

  // --- ÄKNO Düsseldorf Prüfungs-Reife & Readiness Radar Modal Engine ---
  const elReadinessTrigger = document.getElementById('readiness-trigger');
  const elBadgeReadinessTrigger = document.getElementById('badge-readiness-trigger');
  const elReadinessModal = document.getElementById('readiness-modal');
  const elReadinessModalClose = document.getElementById('readiness-modal-close');

  function openReadinessModal() {
    if (!elReadinessModal) return;
    renderReadinessModal();
    elReadinessModal.classList.add('active');
  }

  if (elReadinessTrigger) elReadinessTrigger.addEventListener('click', openReadinessModal);
  if (elBadgeReadinessTrigger) elBadgeReadinessTrigger.addEventListener('click', openReadinessModal);
  if (elReadinessModalClose && elReadinessModal) {
    elReadinessModalClose.addEventListener('click', () => closeModal(elReadinessModal));
  }
  if (elReadinessModal) {
    elReadinessModal.addEventListener('click', (e) => {
      if (e.target === elReadinessModal) closeModal(elReadinessModal);
    });
  }

  // Readiness Action Buttons
  const btnTrainWeakness = document.getElementById('btn-train-weakness');
  const btnTrainDusProtocol = document.getElementById('btn-train-dus-protocol');
  const btnTrainSm2Due = document.getElementById('btn-train-sm2-due');

  if (btnTrainWeakness) {
    btnTrainWeakness.addEventListener('click', () => {
      closeModal(elReadinessModal);
      const chip = document.querySelector('.filter-chip[data-filter="weakness"]');
      if (chip) chip.click();
      showToast('🎯 Schwachstellen-Fokus aktiviert. Eliminieren Sie vorrangig Ihre Fehler!', 'warning', 4000);
    });
  }

  if (btnTrainDusProtocol) {
    btnTrainDusProtocol.addEventListener('click', () => {
      closeModal(elReadinessModal);
      const chip = document.querySelector('.filter-chip[data-filter="dus_examiners"]');
      if (chip) chip.click();
      showToast('🏛️ Düsseldorfer Original-Protokollfälle von Prof. Annecke & Prof. Hohn aktiviert!', 'info', 4000);
    });
  }

  if (btnTrainSm2Due) {
    btnTrainSm2Due.addEventListener('click', () => {
      closeModal(elReadinessModal);
      const chip = document.querySelector('.filter-chip[data-filter="sm2_due"]');
      if (chip) chip.click();
      showToast('🧠 Fällige Spaced-Repetition Fragen für dauerhafte Dosierungssicherheit aktiviert!', 'info', 4000);
    });
  }

  // --- Quick Dock Self-Assessment Listeners ---
  const elBtnDockKnewIt = document.getElementById('btn-dock-knew-it');
  const elBtnDockDidntKnow = document.getElementById('btn-dock-didnt-know');
  if (elBtnDockKnewIt) {
    elBtnDockKnewIt.addEventListener('click', (e) => {
      e.stopPropagation();
      selfAssess(true);
    });
  }
  if (elBtnDockDidntKnow) {
    elBtnDockDidntKnow.addEventListener('click', (e) => {
      e.stopPropagation();
      selfAssess(false);
    });
  }

  // --- Clinical Anesthesia Calculator Modal (Modularized in js/calculators.js) ---
  if (typeof ClinicalCalculators !== 'undefined' && typeof ClinicalCalculators.init === 'function') {
    ClinicalCalculators.init(closeModal);
  }


  // ==========================================================================
  // ANESTHESIA ABBREVIATIONS & ACRONYMS GUIDE (KÜRZEL-LEXIKON / KISALTMALAR KILAVUZU)
  // ==========================================================================
  const elAbbrevTrigger = document.getElementById('abbrev-trigger');
  const elAbbrevModal = document.getElementById('abbrev-modal');
  const elAbbrevModalClose = document.getElementById('abbrev-modal-close');
  const elAbbrevSearchInput = document.getElementById('abbrev-search-input');
  const elAbbrevSearchClear = document.getElementById('abbrev-search-clear');
  const elAbbrevFilterBar = document.getElementById('abbrev-filter-bar');
  const elAbbrevCardsGrid = document.getElementById('abbrev-cards-grid');
  const elAbbrevStatusText = document.getElementById('abbrev-status-text');
  const elAbbrevCountAll = document.getElementById('abbrev-count-all');
  const elAbbrevToggleTr = document.getElementById('abbrev-toggle-tr');

  let abbrevCurrentCat = 'all';
  let abbrevSearchQuery = '';
  let abbrevShowTurkish = true;

  function initAbbreviationsGuide() {
    const list = (typeof ANESTHESIA_ABBREVIATIONS !== 'undefined' ? ANESTHESIA_ABBREVIATIONS : (window.ANESTHESIA_ABBREVIATIONS || []));
    if (elAbbrevCountAll) {
      elAbbrevCountAll.textContent = list.length;
    }

    if (elAbbrevTrigger && elAbbrevModal) {
      elAbbrevTrigger.addEventListener('click', () => {
        elAbbrevModal.classList.add('active');
        renderAbbreviations();
        if (elAbbrevSearchInput) {
          setTimeout(() => elAbbrevSearchInput.focus(), 80);
        }
      });
    }

    if (elAbbrevModalClose && elAbbrevModal) {
      elAbbrevModalClose.addEventListener('click', () => closeModal(elAbbrevModal));
    }

    if (elAbbrevModal) {
      elAbbrevModal.addEventListener('click', (e) => {
        if (e.target === elAbbrevModal) closeModal(elAbbrevModal);
      });
    }

    if (elAbbrevSearchInput) {
      elAbbrevSearchInput.addEventListener('input', (e) => {
        abbrevSearchQuery = e.target.value;
        if (elAbbrevSearchClear) {
          elAbbrevSearchClear.style.display = abbrevSearchQuery ? 'block' : 'none';
        }
        renderAbbreviations();
      });
    }

    if (elAbbrevSearchClear && elAbbrevSearchInput) {
      elAbbrevSearchClear.addEventListener('click', () => {
        elAbbrevSearchInput.value = '';
        abbrevSearchQuery = '';
        elAbbrevSearchClear.style.display = 'none';
        renderAbbreviations();
        elAbbrevSearchInput.focus();
      });
    }

    if (elAbbrevFilterBar) {
      const filterBtns = elAbbrevFilterBar.querySelectorAll('.abbrev-filter-btn');
      filterBtns.forEach(btn => {
        btn.addEventListener('click', () => {
          filterBtns.forEach(b => b.classList.remove('active'));
          btn.classList.add('active');
          abbrevCurrentCat = btn.getAttribute('data-cat') || 'all';
          renderAbbreviations();
        });
      });
    }

    if (elAbbrevToggleTr) {
      elAbbrevToggleTr.addEventListener('change', (e) => {
        abbrevShowTurkish = e.target.checked;
        const trElements = elAbbrevCardsGrid ? elAbbrevCardsGrid.querySelectorAll('.abbrev-tr-content') : [];
        trElements.forEach(el => {
          el.style.display = abbrevShowTurkish ? (el.classList.contains('abbrev-term-tr') ? 'flex' : 'block') : 'none';
        });
      });
    }

    // Keyboard shortcuts (Alt+A to open/toggle, Escape to close)
    document.addEventListener('keydown', (e) => {
      if (e.altKey && (e.key === 'a' || e.key === 'A')) {
        e.preventDefault();
        if (elAbbrevModal) {
          if (elAbbrevModal.classList.contains('active')) {
            closeModal(elAbbrevModal);
          } else {
            elAbbrevModal.classList.add('active');
            renderAbbreviations();
            if (elAbbrevSearchInput) setTimeout(() => elAbbrevSearchInput.focus(), 80);
          }
        }
      }
      if (e.key === 'Escape' && elAbbrevModal && elAbbrevModal.classList.contains('active')) {
        closeModal(elAbbrevModal);
      }
    });

    renderAbbreviations();
  }

  function renderAbbreviations() {
    if (!elAbbrevCardsGrid) return;
    const allItems = (typeof ANESTHESIA_ABBREVIATIONS !== 'undefined' ? ANESTHESIA_ABBREVIATIONS : (window.ANESTHESIA_ABBREVIATIONS || []));
    const query = abbrevSearchQuery.trim().toLowerCase();

    const filtered = allItems.filter(item => {
      // 1. Category filter
      if (abbrevCurrentCat !== 'all' && item.category !== abbrevCurrentCat) {
        return false;
      }
      // 2. Search query filter
      if (query) {
        const matchAbbr = item.abbr && item.abbr.toLowerCase().includes(query);
        const matchDeFull = item.de_full && item.de_full.toLowerCase().includes(query);
        const matchTrFull = item.tr_full && item.tr_full.toLowerCase().includes(query);
        const matchDeDesc = item.de_desc && item.de_desc.toLowerCase().includes(query);
        const matchTrDesc = item.tr_desc && item.tr_desc.toLowerCase().includes(query);
        const matchPearl = (item.exam_pearl && item.exam_pearl.toLowerCase().includes(query)) ||
                           (item.exam_pearl_tr && item.exam_pearl_tr.toLowerCase().includes(query));
        return matchAbbr || matchDeFull || matchTrFull || matchDeDesc || matchTrDesc || matchPearl;
      }
      return true;
    });

    if (elAbbrevStatusText) {
      elAbbrevStatusText.textContent = `Zeigt ${filtered.length} von ${allItems.length} Abkürzungen`;
    }

    if (filtered.length === 0) {
      elAbbrevCardsGrid.innerHTML = `
        <div class="abbrev-empty-state">
          <div class="empty-icon">🔍</div>
          <h3>Keine Abkürzung gefunden</h3>
          <p>Für die Suche nach "<strong>${escapeHtml(abbrevSearchQuery)}</strong>" liegt kein Eintrag vor.</p>
        </div>
      `;
      return;
    }

    elAbbrevCardsGrid.innerHTML = filtered.map(item => {
      const escapedAbbr = escapeHtml(item.abbr);
      const escapedCatDe = escapeHtml(item.category_de);
      const escapedDeFull = escapeHtml(item.de_full);
      const escapedTrFull = escapeHtml(item.tr_full);
      const escapedDeDesc = escapeHtml(item.de_desc);
      const escapedTrDesc = escapeHtml(item.tr_desc);
      const escapedPearl = item.exam_pearl ? escapeHtml(item.exam_pearl) : '';
      const escapedPearlTr = item.exam_pearl_tr ? escapeHtml(item.exam_pearl_tr) : '';

      return `
        <div class="abbrev-card" data-cat="${item.category}">
          <div class="abbrev-card-top">
            <div class="abbrev-badge-group">
              <span class="abbrev-badge">${escapedAbbr}</span>
              <span class="abbrev-cat-tag">${escapedCatDe}</span>
            </div>
            <button class="abbrev-audio-btn" data-speech="${escapeHtml(item.abbr + ': ' + item.de_full + '. ' + item.de_desc)}" title="Aussprache & Begriff auf Deutsch anhören">
              🔊
            </button>
          </div>

          <div class="abbrev-full-terms">
            <div class="abbrev-term-de">
              <span class="abbrev-flag">🇩🇪</span>
              <span>${escapedDeFull}</span>
            </div>
            <div class="abbrev-term-tr abbrev-tr-content" style="display: ${abbrevShowTurkish ? 'flex' : 'none'};">
              <span class="abbrev-flag">🇹🇷</span>
              <span>${escapedTrFull}</span>
            </div>
          </div>

          <div class="abbrev-desc-block">
            <div class="abbrev-desc-de">${escapedDeDesc}</div>
            <div class="abbrev-desc-tr abbrev-tr-content" style="display: ${abbrevShowTurkish ? 'block' : 'none'};">
              ${escapedTrDesc}
            </div>
          </div>

          ${escapedPearl ? `
            <div class="abbrev-pearl-box">
              <div class="abbrev-pearl-de">${escapedPearl}</div>
              ${escapedPearlTr ? `<div class="abbrev-pearl-tr abbrev-tr-content" style="display: ${abbrevShowTurkish ? 'block' : 'none'};">${escapedPearlTr}</div>` : ''}
            </div>
          ` : ''}
        </div>
      `;
    }).join('');

    // Attach speech buttons to speakMedicalText
    const audioBtns = elAbbrevCardsGrid.querySelectorAll('.abbrev-audio-btn');
    audioBtns.forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const textToSpeak = btn.getAttribute('data-speech');
        if (typeof speakMedicalText === 'function') {
          speakMedicalText(textToSpeak, btn);
        } else if (typeof window.speakText === 'function') {
          window.speakText(textToSpeak, btn);
        }
      });
    });
  }

  // Initialize guide
  initAbbreviationsGuide();

  // ==========================================================================
  // NATURAL MEDICAL SPEECH SYNTHESIS ENGINE (Profi-Sprachausgabe & Stimmenwahl)
  // ==========================================================================

  // --- Medical Text Speech Preprocessor (Expands abbreviations into phonetic natural German) ---
  function prepareMedicalTextForSpeech(rawText) {
    const engine = (typeof MedicalSpeechEngine !== 'undefined') ? MedicalSpeechEngine : (typeof require !== 'undefined' ? require('./js/speech_engine.js') : null);
    if (engine && typeof engine.prepareMedicalTextForSpeech === 'function') {
      return engine.prepareMedicalTextForSpeech(rawText);
    }
    return String(rawText || '');
  }

  // --- Clean German Speech Text Extractor (Filters out Turkish collapsibles & buttons) ---
  function getCleanSpeechText(elementOrText) {
    const engine = (typeof MedicalSpeechEngine !== 'undefined') ? MedicalSpeechEngine : (typeof require !== 'undefined' ? require('./js/speech_engine.js') : null);
    if (engine && typeof engine.getCleanSpeechText === 'function') {
      return engine.getCleanSpeechText(elementOrText);
    }
    return prepareMedicalTextForSpeech(elementOrText);
  }

  // --- Smart German Voice Ranking & Selection Engine ---
  let preferredGermanVoice = null;
  let availableGermanVoices = [];

  function scoreGermanVoice(v) {
    const engine = (typeof MedicalSpeechEngine !== 'undefined') ? MedicalSpeechEngine : (typeof require !== 'undefined' ? require('./js/speech_engine.js') : null);
    return engine ? engine.scoreGermanVoice(v) : 0;
  }

  function rankGermanVoices(voices) {
    const engine = (typeof MedicalSpeechEngine !== 'undefined') ? MedicalSpeechEngine : (typeof require !== 'undefined' ? require('./js/speech_engine.js') : null);
    return engine ? engine.rankGermanVoices(voices) : (voices || []);
  }

  function getVoiceQualityBadge(v) {
    const engine = (typeof MedicalSpeechEngine !== 'undefined') ? MedicalSpeechEngine : (typeof require !== 'undefined' ? require('./js/speech_engine.js') : null);
    return engine ? engine.getVoiceQualityBadge(v) : '<span class="voice-badge-system">System</span>';
  }

  function getCleanVoiceDisplayName(name) {
    const engine = (typeof MedicalSpeechEngine !== 'undefined') ? MedicalSpeechEngine : (typeof require !== 'undefined' ? require('./js/speech_engine.js') : null);
    return engine ? engine.getCleanVoiceDisplayName(name) : (name || 'Stimme');
  }

  // --- Natural Neural Stream & Gemini Studio TTS Player (Mac & iPhone) ---
  const SILENT_WAV_URI = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQAAAAA=';
  let sharedAudioPlayer = null;
  let naturalAudioPlayer = null;
  let preloadedNextAudio = null;
  let preloadedNextIndex = -1;
  let activeBlobObjectUrl = null;
  let naturalAudioQueue = [];
  let currentChunkIndex = 0;
  let isSpeakingMedical = false;
  let isPausedMedical = false;
  let activeMedicalText = '';
  let activeMedicalTriggerBtn = null;
  let onSpeechCompleteCallback = null;
  let _speakSessionId = 0;
  let isFallbackSpeaking = false;
  let activeFallbackSession = 0;
  let _prewarmTimerId = null;

  function ensureUnlockedAudioPlayer() {
    if (!sharedAudioPlayer && typeof Audio !== 'undefined') {
      sharedAudioPlayer = new Audio();
      try { sharedAudioPlayer.referrerPolicy = 'no-referrer'; } catch (e) {}
    }
    naturalAudioPlayer = sharedAudioPlayer;
    return sharedAudioPlayer;
  }

  function initNaturalAudioPlayer() {
    ensureUnlockedAudioPlayer();
  }

  function chunkTextForTTS(text, maxLen = 180) {
    const engine = (typeof MedicalSpeechEngine !== 'undefined') ? MedicalSpeechEngine : (typeof require !== 'undefined' ? require('./js/speech_engine.js') : null);
    if (engine && typeof engine.chunkTextForTTS === 'function') {
      return engine.chunkTextForTTS(text, maxLen);
    }
    return [text];
  }

  function preloadAudioChunk(idx) {
    if (idx < 0 || idx >= naturalAudioQueue.length) {
      preloadedNextAudio = null;
      preloadedNextIndex = -1;
      return;
    }
    const nextText = (naturalAudioQueue[idx] || '').trim();
    if (!nextText) {
      preloadedNextAudio = null;
      preloadedNextIndex = -1;
      return;
    }

    const voiceMode = state.ttsVoiceMode || 'gemini:Charon';
    if (voiceMode.startsWith('gemini:') && geminiEvaluator && geminiEvaluator.hasApiKey() && typeof geminiEvaluator.synthesizeSpeech === 'function') {
      const geminiVoiceName = voiceMode.split(':')[1] || 'Charon';
      geminiEvaluator.synthesizeSpeech(nextText, geminiVoiceName, 5500).catch(() => {});
      return;
    }

    try {
      const audio = new Audio();
      try { audio.referrerPolicy = 'no-referrer'; } catch (e) {}
      audio.preload = 'auto';
      const encoded = encodeURIComponent(nextText);
      audio.src = `https://translate.google.com/translate_tts?ie=UTF-8&q=${encoded}&tl=de&client=tw-ob`;
      audio.load();
      preloadedNextAudio = audio;
      preloadedNextIndex = idx;
    } catch (e) {
      preloadedNextAudio = null;
      preloadedNextIndex = -1;
    }
  }

  function scheduleQuestionSpeechPrewarm(q) {
    if (_prewarmTimerId) clearTimeout(_prewarmTimerId);
    if (!q) return;
    const voiceMode = state.ttsVoiceMode || 'gemini:Charon';
    if (!voiceMode.startsWith('gemini:') || !geminiEvaluator || !geminiEvaluator.hasApiKey()) return;
    _prewarmTimerId = setTimeout(() => {
      try {
        if (isSpeakingMedical) return;
        const rawStem = q.stem_de || q.question_de || '';
        const clean = getCleanSpeechText(rawStem);
        if (!clean) return;
        const chunks = chunkTextForTTS(clean, 180);
        if (chunks.length > 0) {
          const geminiVoiceName = (state.ttsVoiceMode || 'gemini:Charon').split(':')[1] || 'Charon';
          geminiEvaluator.synthesizeSpeech(chunks[0], geminiVoiceName, 5500).catch(() => {});
        }
      } catch (e) {}
    }, 650);
  }

  function playCurrentAudioChunk() {
    if (!isSpeakingMedical || currentChunkIndex >= naturalAudioQueue.length) {
      stopMedicalSpeech();
      return;
    }
    const chunkText = naturalAudioQueue[currentChunkIndex];
    if (!chunkText || !chunkText.trim()) {
      currentChunkIndex++;
      playCurrentAudioChunk();
      return;
    }

    // Capture session and index at the exact moment this chunk begins.
    const capturedSession = _speakSessionId;
    const capturedIndex   = currentChunkIndex;

    const player = ensureUnlockedAudioPlayer();
    if (!player) {
      fallbackToWebSpeech();
      return;
    }

    try {
      player.onended = null;
      player.onerror = null;
      player.onplaying = null;
      player.pause();
    } catch (e) {}

    // Atomic fallback guard: ensure fallbackToWebSpeech is triggered AT MOST ONCE per chunk
    let fallbackTriggered = false;
    function triggerFallback() {
      if (fallbackTriggered) return;
      fallbackTriggered = true;
      if (!isSpeakingMedical || _speakSessionId !== capturedSession || currentChunkIndex !== capturedIndex) return;
      if (naturalAudioPlayer) {
        try {
          naturalAudioPlayer.onended = null;
          naturalAudioPlayer.onerror = null;
          naturalAudioPlayer.pause();
        } catch (e) {}
      }
      fallbackToWebSpeech();
    }

    function startDirectStreamPlayback(srcUrl, isGeminiBlob = false) {
      if (!isSpeakingMedical || _speakSessionId !== capturedSession || currentChunkIndex !== capturedIndex) return;

      const elAudioSpeakText = document.getElementById('audio-speak-text');
      if (elAudioSpeakText && activeMedicalTriggerBtn && activeMedicalTriggerBtn.id === 'btn-audio-speak') {
        elAudioSpeakText.textContent = 'Stoppen';
      }

      player.onplaying = () => {
        if (!isSpeakingMedical || _speakSessionId !== capturedSession || currentChunkIndex !== capturedIndex) return;
        if (currentChunkIndex + 1 < naturalAudioQueue.length) {
          preloadAudioChunk(currentChunkIndex + 1);
        }
      };

      player.onended = () => {
        if (!isSpeakingMedical || _speakSessionId !== capturedSession || currentChunkIndex !== capturedIndex) {
          return;
        }
        currentChunkIndex++;
        if (currentChunkIndex < naturalAudioQueue.length) {
          playCurrentAudioChunk();
        } else {
          stopMedicalSpeech();
        }
      };

      player.onerror = () => {
        if (isGeminiBlob) {
          const encoded = encodeURIComponent(chunkText.trim());
          const fallbackStreamUrl = `https://translate.google.com/translate_tts?ie=UTF-8&q=${encoded}&tl=de&client=tw-ob`;
          startDirectStreamPlayback(fallbackStreamUrl, false);
        } else {
          triggerFallback();
        }
      };

      try { player.referrerPolicy = 'no-referrer'; } catch (e) {}
      player.src = srcUrl;
      player.playbackRate = state.speechRate || 1.15;

      const playPromise = player.play();
      if (playPromise !== undefined) {
        playPromise.catch(() => {
          if (isGeminiBlob) {
            const encoded = encodeURIComponent(chunkText.trim());
            const fallbackStreamUrl = `https://translate.google.com/translate_tts?ie=UTF-8&q=${encoded}&tl=de&client=tw-ob`;
            startDirectStreamPlayback(fallbackStreamUrl, false);
          } else {
            triggerFallback();
          }
        });
      }
    }

    const voiceMode = state.ttsVoiceMode || 'gemini:Charon';
    if (voiceMode.startsWith('gemini:') && geminiEvaluator && geminiEvaluator.hasApiKey() && typeof geminiEvaluator.synthesizeSpeech === 'function') {
      const geminiVoiceName = voiceMode.split(':')[1] || 'Charon';
      const isCached = typeof geminiEvaluator.hasCachedSpeech === 'function' && geminiEvaluator.hasCachedSpeech(chunkText, geminiVoiceName);

      // Kick off next sentence pre-synthesis in parallel immediately so chunk[i+1] is ready in RAM
      if (currentChunkIndex + 1 < naturalAudioQueue.length) {
        preloadAudioChunk(currentChunkIndex + 1);
      }

      if (!isCached && currentChunkIndex === 0) {
        const elAudioSpeakText = document.getElementById('audio-speak-text');
        if (elAudioSpeakText && activeMedicalTriggerBtn && activeMedicalTriggerBtn.id === 'btn-audio-speak') {
          elAudioSpeakText.textContent = 'Lädt...';
        }
      }

      geminiEvaluator.synthesizeSpeech(chunkText, geminiVoiceName, 3800).then(wavBlob => {
        if (!isSpeakingMedical || _speakSessionId !== capturedSession || currentChunkIndex !== capturedIndex) return;
        if (activeBlobObjectUrl && typeof URL !== 'undefined' && URL.revokeObjectURL) {
          try { URL.revokeObjectURL(activeBlobObjectUrl); } catch (e) {}
        }
        activeBlobObjectUrl = URL.createObjectURL(wavBlob);
        startDirectStreamPlayback(activeBlobObjectUrl, true);
      }).catch(() => {
        if (!isSpeakingMedical || _speakSessionId !== capturedSession || currentChunkIndex !== capturedIndex) return;
        const encoded = encodeURIComponent(chunkText.trim());
        const streamUrl = `https://translate.google.com/translate_tts?ie=UTF-8&q=${encoded}&tl=de&client=tw-ob`;
        startDirectStreamPlayback(streamUrl, false);
      });
      return;
    }

    const encoded = encodeURIComponent(chunkText.trim());
    const streamUrl = `https://translate.google.com/translate_tts?ie=UTF-8&q=${encoded}&tl=de&client=tw-ob`;
    startDirectStreamPlayback(streamUrl, false);
  }

  // --- Voice Engine: Permanent Google Deutsch (HD Natural) ---
  function updateGermanVoice() {
    if (!('speechSynthesis' in window)) return;
    const allVoices = window.speechSynthesis.getVoices();
    if (!allVoices || !allVoices.length) return;
    // Specifically lock to Google Deutsch or highest quality German neural voice
    preferredGermanVoice = allVoices.find(v => v.lang.startsWith('de') && (v.name.includes('Google') || v.name.includes('Natural') || v.name.includes('Online') || v.name.includes('Premium') || v.name.includes('Enhanced')))
      || allVoices.find(v => v.lang.startsWith('de') && !v.name.includes('Compact'))
      || allVoices.find(v => v.lang.startsWith('de'))
      || null;
  }

  if ('speechSynthesis' in window) {
    updateGermanVoice();
    window.speechSynthesis.onvoiceschanged = updateGermanVoice;
  }

  function updateSpeechUiState(mode = null) {
    const effective = mode || (isPausedMedical ? 'paused' : (isSpeakingMedical ? 'speaking' : 'idle'));

    const elBtnAudioStop = document.getElementById('btn-audio-stop');
    const elBtnAudioRestart = document.getElementById('btn-audio-restart');
    const elAudioSpeakText = document.getElementById('audio-speak-text');
    const elBtnAudioSpeak = document.getElementById('btn-audio-speak');
    const tbListen = document.getElementById('tb-listen');

    if (effective === 'speaking') {
      if (elBtnAudioStop) elBtnAudioStop.style.display = 'inline-flex';
      if (elBtnAudioRestart) elBtnAudioRestart.style.display = 'inline-flex';
      if (elAudioSpeakText) elAudioSpeakText.textContent = 'Pause';
      if (elBtnAudioSpeak) {
        elBtnAudioSpeak.classList.add('speaking');
        elBtnAudioSpeak.classList.remove('is-paused');
        const icon = elBtnAudioSpeak.querySelector('.audio-speaker-icon');
        if (icon) icon.textContent = '⏸️';
      }
      if (activeMedicalTriggerBtn && activeMedicalTriggerBtn !== elBtnAudioSpeak) {
        activeMedicalTriggerBtn.classList.add('speaking');
        activeMedicalTriggerBtn.classList.remove('is-paused');
      }
      if (tbListen) {
        tbListen.classList.add('is-active');
        const small = tbListen.querySelector('small');
        if (small) small.textContent = 'Pause';
      }
    } else if (effective === 'paused') {
      if (elBtnAudioStop) elBtnAudioStop.style.display = 'inline-flex';
      if (elBtnAudioRestart) elBtnAudioRestart.style.display = 'inline-flex';
      if (elAudioSpeakText) elAudioSpeakText.textContent = 'Weiter';
      if (elBtnAudioSpeak) {
        elBtnAudioSpeak.classList.remove('speaking');
        elBtnAudioSpeak.classList.add('is-paused');
        const icon = elBtnAudioSpeak.querySelector('.audio-speaker-icon');
        if (icon) icon.textContent = '▶️';
      }
      if (activeMedicalTriggerBtn && activeMedicalTriggerBtn !== elBtnAudioSpeak) {
        activeMedicalTriggerBtn.classList.remove('speaking');
        activeMedicalTriggerBtn.classList.add('is-paused');
      }
      if (tbListen) {
        tbListen.classList.add('is-active');
        const small = tbListen.querySelector('small');
        if (small) small.textContent = 'Weiter';
      }
    } else { // idle
      if (elBtnAudioStop) elBtnAudioStop.style.display = 'none';
      if (elBtnAudioRestart) elBtnAudioRestart.style.display = 'none';
      if (elAudioSpeakText) elAudioSpeakText.textContent = 'Vorlesen';
      if (elBtnAudioSpeak) {
        elBtnAudioSpeak.classList.remove('speaking', 'is-paused');
        const icon = elBtnAudioSpeak.querySelector('.audio-speaker-icon');
        if (icon) icon.textContent = '🔊';
      }
      document.querySelectorAll('.speaking, .is-paused').forEach(el => {
        el.classList.remove('speaking');
        el.classList.remove('is-paused');
      });
      if (tbListen) {
        tbListen.classList.remove('is-active');
        const small = tbListen.querySelector('small');
        if (small) small.textContent = 'Vorlesen';
      }
    }
  }

  function pauseMedicalSpeech() {
    if (!isSpeakingMedical || isPausedMedical) return;
    isPausedMedical = true;
    if (naturalAudioPlayer && !naturalAudioPlayer.paused) {
      try { naturalAudioPlayer.pause(); } catch (e) {}
    }
    if ('speechSynthesis' in window && window.speechSynthesis.speaking) {
      try { window.speechSynthesis.pause(); } catch (e) {}
    }
    updateSpeechUiState('paused');
  }

  function resumeMedicalSpeech() {
    if (!isPausedMedical) return;
    isPausedMedical = false;
    isSpeakingMedical = true;
    updateSpeechUiState('speaking');

    if (naturalAudioPlayer && naturalAudioPlayer.src && naturalAudioPlayer.paused && !naturalAudioPlayer.ended) {
      try {
        const p = naturalAudioPlayer.play();
        if (p !== undefined) {
          p.catch(() => playCurrentAudioChunk());
        }
        return;
      } catch (e) {}
    }
    if ('speechSynthesis' in window && window.speechSynthesis.paused) {
      try {
        window.speechSynthesis.resume();
        return;
      } catch (e) {}
    }
    playCurrentAudioChunk();
  }

  function restartMedicalSpeech() {
    _speakSessionId++;

    // If playing a direct pre-rendered local audio file
    if (naturalAudioPlayer && naturalAudioPlayer.src && (!naturalAudioQueue || !naturalAudioQueue.length)) {
      try {
        naturalAudioPlayer.currentTime = 0;
        const p = naturalAudioPlayer.play();
        if (p !== undefined) p.catch(() => {});
        isSpeakingMedical = true;
        isPausedMedical = false;
        updateSpeechUiState('speaking');
        return;
      } catch (e) {}
    }

    if (naturalAudioPlayer) {
      try {
        naturalAudioPlayer.onended = null;
        naturalAudioPlayer.onerror = null;
        naturalAudioPlayer.pause();
      } catch (e) {}
    }
    if ('speechSynthesis' in window) {
      try { window.speechSynthesis.cancel(); } catch (e) {}
    }
    currentChunkIndex = 0;
    isSpeakingMedical = true;
    isPausedMedical = false;
    updateSpeechUiState('speaking');
    playCurrentAudioChunk();
  }

  function stopMedicalSpeech() {
    isSpeakingMedical = false;
    isPausedMedical = false;
    _speakSessionId++; // Invalidate any pending 'ended' or async TTS events from the old session
    isFallbackSpeaking = false;

    // Stop HTML5 Audio stream — null out handlers FIRST so no callback fires, but keep sharedAudioPlayer unlocked.
    if (naturalAudioPlayer) {
      try {
        naturalAudioPlayer.onended = null;
        naturalAudioPlayer.onerror = null;
        naturalAudioPlayer.onplaying = null;
        naturalAudioPlayer.pause();
      } catch (e) {}
    }

    if (preloadedNextAudio) {
      try {
        preloadedNextAudio.pause();
        preloadedNextAudio.src = '';
      } catch (e) {}
      preloadedNextAudio = null;
      preloadedNextIndex = -1;
    }

    if (activeBlobObjectUrl && typeof URL !== 'undefined' && URL.revokeObjectURL) {
      try { URL.revokeObjectURL(activeBlobObjectUrl); } catch (e) {}
      activeBlobObjectUrl = null;
    }

    // Stop Web Speech Synthesis
    if ('speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch (e) {}
    }

    document.querySelectorAll('.speaking, .is-paused').forEach(el => {
      el.classList.remove('speaking');
      el.classList.remove('is-paused');
    });
    activeMedicalTriggerBtn = null;
    naturalAudioQueue = [];
    currentChunkIndex = 0;

    // Reset UI state to idle
    updateSpeechUiState('idle');

    if (typeof onSpeechCompleteCallback === 'function') {
      const cb = onSpeechCompleteCallback;
      onSpeechCompleteCallback = null;
      cb();
    }
  }

  function fallbackToWebSpeech(remainingText = null) {
    if (!('speechSynthesis' in window)) {
      stopMedicalSpeech();
      return;
    }

    // STRICT MUTEX: If a fallback loop is ALREADY active for this session, never start another one!
    if (isFallbackSpeaking && activeFallbackSession === _speakSessionId) {
      return;
    }
    isFallbackSpeaking = true;
    activeFallbackSession = _speakSessionId;
    const capturedSession = _speakSessionId;

    try {
      window.speechSynthesis.cancel();
    } catch (e) {}

    const textToSpeak = remainingText || (naturalAudioQueue.slice(currentChunkIndex).join(' '));
    if (!textToSpeak || !textToSpeak.trim()) {
      stopMedicalSpeech();
      return;
    }

    const rawChunks = textToSpeak.split(/(?<=[.!?])\s+(?=[A-ZÄÖÜ0-9])/g).filter(s => s.trim().length > 0);
    const chunks = rawChunks.length ? rawChunks : [textToSpeak];
    let chunkIdx = 0;

    function speakNextFallbackChunk() {
      if (!isSpeakingMedical || _speakSessionId !== capturedSession || chunkIdx >= chunks.length) {
        if (_speakSessionId === capturedSession) {
          stopMedicalSpeech();
        }
        return;
      }

      const chunk = chunks[chunkIdx++].trim();
      if (!chunk) {
        speakNextFallbackChunk();
        return;
      }

      const utterance = new SpeechSynthesisUtterance(chunk);
      utterance.lang = 'de-DE';
      if (preferredGermanVoice) utterance.voice = preferredGermanVoice;
      utterance.rate = state.speechRate || 1.15;
      utterance.pitch = state.speechPitch || 1.0;

      utterance.onend = () => {
        if (isSpeakingMedical && _speakSessionId === capturedSession) {
          setTimeout(speakNextFallbackChunk, 25);
        }
      };

      utterance.onerror = (e) => {
        if (e.error === 'canceled' || e.error === 'interrupted') return;
        if (isSpeakingMedical && _speakSessionId === capturedSession) {
          speakNextFallbackChunk();
        }
      };

      window.speechSynthesis.speak(utterance);
    }

    speakNextFallbackChunk();
  }

  function speakMedicalText(textOrElement, triggerBtn = null, onEnd = null, directAudioSrc = null) {
    const cleanText = getCleanSpeechText(textOrElement);

    // If currently speaking and user clicks the active button -> PAUSE!
    if (isSpeakingMedical && !isPausedMedical && triggerBtn && triggerBtn === activeMedicalTriggerBtn) {
      pauseMedicalSpeech();
      return;
    }
    // If currently paused and user clicks the active button -> RESUME!
    if (isPausedMedical && triggerBtn && triggerBtn === activeMedicalTriggerBtn) {
      resumeMedicalSpeech();
      return;
    }

    // New text or different trigger button -> clear old completion callback so interrupted speech doesn't trigger it
    onSpeechCompleteCallback = null;
    stopMedicalSpeech();

    if (!cleanText || !cleanText.trim()) return;

    activeMedicalText = cleanText;
    isSpeakingMedical = true;
    isPausedMedical = false;
    activeMedicalTriggerBtn = triggerBtn;
    onSpeechCompleteCallback = onEnd;

    updateSpeechUiState('speaking');

    // Priority 0: Pre-rendered high-fidelity local studio audio (English learning app model)
    if (directAudioSrc) {
      const player = ensureUnlockedAudioPlayer();
      const sessionAtStart = _speakSessionId;
      let fallbackTriggered = false;
      const triggerChunkFallback = () => {
        if (fallbackTriggered || sessionAtStart !== _speakSessionId || !isSpeakingMedical) return;
        fallbackTriggered = true;
        player.onerror = null;
        naturalAudioQueue = chunkTextForTTS(cleanText, 180);
        currentChunkIndex = 0;
        playCurrentAudioChunk();
      };
      player.onended = () => {
        stopMedicalSpeech();
      };
      player.onerror = triggerChunkFallback;
      try { player.referrerPolicy = 'no-referrer'; } catch (e) {}
      player.src = directAudioSrc;
      player.playbackRate = state.speechRate || 1.15;
      const p = player.play();
      if (p !== undefined) {
        p.catch(triggerChunkFallback);
      }
      return;
    }

    const isOnline = (typeof navigator !== 'undefined' && navigator.onLine !== false);
    const voiceMode = state.ttsVoiceMode || 'gemini:Charon';

    // Mode 1: Apple Siri / System WebSpeech directly
    if (voiceMode === 'system' || !isOnline) {
      fallbackToWebSpeech(cleanText);
      return;
    }

    // Synchronously unlock the shared HTMLAudioElement inside the user click gesture
    // so async Gemini TTS synthesis or multi-sentence transitions never hit NotAllowedError.
    const player = ensureUnlockedAudioPlayer();
    if (player && voiceMode.startsWith('gemini:')) {
      try {
        player.src = SILENT_WAV_URI;
        const p = player.play();
        if (p !== undefined) p.catch(() => {});
      } catch (e) {}
    }

    naturalAudioQueue = chunkTextForTTS(cleanText, 180);
    currentChunkIndex = 0;
    playCurrentAudioChunk();
  }

  // Global aliases so all cockpit / emergency / simulation calls use the natural medical engine
  window.speakText = speakMedicalText;
  window.pauseMedicalSpeech = pauseMedicalSpeech;
  window.resumeMedicalSpeech = resumeMedicalSpeech;
  window.restartMedicalSpeech = restartMedicalSpeech;
  window.stopMedicalSpeech = stopMedicalSpeech;

  // --- YouTube-Style Playback Speed Menu, Range Slider & Gemini Voice Controller ---
  const elBtnAudioSpeed = document.getElementById('btn-audio-speed');
  const elAudioSpeedDisplay = document.getElementById('audio-speed-display');
  const elAudioSpeedDropdown = document.getElementById('audio-speed-dropdown');
  const elAudioSpeedSlider = document.getElementById('audio-speed-slider');
  const elSpeedSliderValBadge = document.getElementById('speed-slider-val-badge');
  const elSpeedControlWrapper = document.getElementById('speed-control-wrapper');
  const elSpeedPresetsList = document.getElementById('speed-presets-list');
  const elTtsVoiceModeSelect = document.getElementById('tts-voice-mode-select');

  if (elTtsVoiceModeSelect) {
    if (state.ttsVoiceMode) {
      elTtsVoiceModeSelect.value = state.ttsVoiceMode;
    }
    elTtsVoiceModeSelect.addEventListener('change', (e) => {
      e.stopPropagation();
      const mode = e.target.value || 'gemini:Charon';
      state.ttsVoiceMode = mode;
      try { localStorage.setItem('facharzt_tts_voice_mode', mode); } catch (err) {}
      saveState();
      if (mode.startsWith('gemini:') && (!geminiEvaluator || !geminiEvaluator.hasApiKey()) && localStorage.getItem(AUTH_KEY) !== 'true') {
        showToast('💡 Tipp: Für Gemini Studio Stimmen bitte unter 🔑 KI-Key Ihren Gemini API-Key hinterlegen (sonst Gapless-Stream).', 'info', 4000);
      }
    });
  }

  function setPlaybackSpeed(rate, updateSlider = true) {
    const clampedRate = Math.min(3.0, Math.max(0.5, parseFloat(rate.toFixed(2))));
    state.speechRate = clampedRate;
    saveState();

    if (elAudioSpeedDisplay) elAudioSpeedDisplay.textContent = `${clampedRate}x`;
    if (elSpeedSliderValBadge) elSpeedSliderValBadge.textContent = `${clampedRate}x`;
    if (updateSlider && elAudioSpeedSlider) elAudioSpeedSlider.value = clampedRate;

    const elQuickSpeedBadge = document.getElementById('quick-speed-badge');
    if (elQuickSpeedBadge) elQuickSpeedBadge.textContent = `⚡ ${clampedRate}x`;

    const elQuickSpeedSlider = document.getElementById('quick-speed-slider');
    if (updateSlider && elQuickSpeedSlider) elQuickSpeedSlider.value = clampedRate;

    // Live update active stream or local audio playback rate (just like YouTube!)
    if (naturalAudioPlayer) {
      try { naturalAudioPlayer.playbackRate = clampedRate; } catch (e) {}
    }

    // Highlight matching preset button
    if (elSpeedPresetsList) {
      elSpeedPresetsList.querySelectorAll('.speed-preset-item').forEach(btn => {
        const btnRate = parseFloat(btn.getAttribute('data-rate'));
        btn.classList.toggle('active', Math.abs(btnRate - clampedRate) < 0.02);
      });
    }

    // Highlight matching quick speed snap button on bar
    const elQuickSpeedPills = document.getElementById('quick-speed-pills');
    if (elQuickSpeedPills) {
      elQuickSpeedPills.querySelectorAll('.quick-speed-btn').forEach(btn => {
        const btnSpeed = parseFloat(btn.getAttribute('data-speed'));
        btn.classList.toggle('active', Math.abs(btnSpeed - clampedRate) < 0.06);
      });
    }
  }

  // Initialize UI with saved speechRate
  if (state.speechRate) {
    setPlaybackSpeed(state.speechRate, true);
  }

  // Interactive Scrubbable Speed Slider & Magnetic Snap Points (0.5x - 3.0x)
  const elQuickSpeedPills = document.getElementById('quick-speed-pills');
  const elQuickSpeedSlider = document.getElementById('quick-speed-slider');
  const elQuickSpeedBadge = document.getElementById('quick-speed-badge');

  if (elQuickSpeedSlider) {
    const SNAP_TARGETS = [1.0, 1.5, 2.0];
    const SNAP_THRESHOLD = 0.08;

    elQuickSpeedSlider.addEventListener('input', (e) => {
      let rawVal = parseFloat(e.target.value);
      // Magnetic snapping to 1.0x, 1.5x, 2.0x per user requirement
      for (const snap of SNAP_TARGETS) {
        if (Math.abs(rawVal - snap) <= SNAP_THRESHOLD) {
          rawVal = snap;
          elQuickSpeedSlider.value = snap;
          break;
        }
      }
      setPlaybackSpeed(rawVal, false);
    });
  }

  if (elQuickSpeedPills) {
    elQuickSpeedPills.querySelectorAll('.quick-speed-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const targetRate = parseFloat(btn.getAttribute('data-speed'));
        if (!isNaN(targetRate)) {
          setPlaybackSpeed(targetRate, true);
          if (typeof playAudioTone === 'function') playAudioTone(520, 'sine', 0.08);
        }
      });
    });
  }

  if (elQuickSpeedBadge) {
    elQuickSpeedBadge.addEventListener('click', (e) => {
      e.stopPropagation();
      const current = state.speechRate || 1.5;
      let next = 1.5;
      if (Math.abs(current - 1.0) < 0.08) next = 1.5;
      else if (Math.abs(current - 1.5) < 0.08) next = 2.0;
      else if (Math.abs(current - 2.0) < 0.08) next = 1.0;
      else next = 1.5;
      setPlaybackSpeed(next, true);
      if (typeof playAudioTone === 'function') playAudioTone(580, 'sine', 0.08);
    });
  }

  if (elBtnAudioSpeed && elAudioSpeedDropdown) {
    elBtnAudioSpeed.addEventListener('click', (e) => {
      e.stopPropagation();
      const isVisible = (elAudioSpeedDropdown.style.display !== 'none');
      elAudioSpeedDropdown.style.display = isVisible ? 'none' : 'block';
      if (elSpeedControlWrapper) elSpeedControlWrapper.classList.toggle('open', !isVisible);
      if (!isVisible && elAudioSpeedSlider) {
        elAudioSpeedSlider.value = state.speechRate || 1.15;
        if (elSpeedSliderValBadge) elSpeedSliderValBadge.textContent = `${state.speechRate || 1.15}x`;
      }
      if (!isVisible && elTtsVoiceModeSelect && state.ttsVoiceMode) {
        elTtsVoiceModeSelect.value = state.ttsVoiceMode;
      }
    });

    if (elAudioSpeedSlider) {
      elAudioSpeedSlider.addEventListener('input', (e) => {
        setPlaybackSpeed(parseFloat(e.target.value), false);
      });
    }

    if (elSpeedPresetsList) {
      elSpeedPresetsList.querySelectorAll('.speed-preset-item').forEach(btn => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          const targetRate = parseFloat(btn.getAttribute('data-rate'));
          setPlaybackSpeed(targetRate, true);
          if (typeof playAudioTone === 'function') playAudioTone(520, 'sine', 0.08);
          elAudioSpeedDropdown.style.display = 'none';
          if (elSpeedControlWrapper) elSpeedControlWrapper.classList.remove('open');
        });
      });
    }

    // Click outside to dismiss speed menu
    document.addEventListener('click', (e) => {
      if (elAudioSpeedDropdown.style.display !== 'none') {
        if (elSpeedControlWrapper && !elSpeedControlWrapper.contains(e.target)) {
          elAudioSpeedDropdown.style.display = 'none';
          elSpeedControlWrapper.classList.remove('open');
        }
      }
    });
  }

  // --- Audio Speech Reader (Question Stem) ---
  const elBtnAudioSpeak = document.getElementById('btn-audio-speak');
  if (elBtnAudioSpeak) {
    elBtnAudioSpeak.addEventListener('click', () => {
      filteredQuestions = getFilteredQuestions();
      if (!filteredQuestions.length) return;
      const currentQ = filteredQuestions[state.currentIndex];
      const textToRead = currentQ.stem_de || currentQ.question_de || '';
      const localAudioFile = (typeof LOCAL_AUDIO_MANIFEST !== 'undefined' && currentQ && LOCAL_AUDIO_MANIFEST[currentQ.id]) ? LOCAL_AUDIO_MANIFEST[currentQ.id] : null;
      speakMedicalText(textToRead, elBtnAudioSpeak, null, localAudioFile);
    });
  }

  // --- Audio Pronunciation Interrupter / Stop Button ---
  const elBtnAudioStop = document.getElementById('btn-audio-stop');
  if (elBtnAudioStop) {
    elBtnAudioStop.addEventListener('click', (e) => {
      e.stopPropagation();
      stopMedicalSpeech();
    });
  }

  // --- Audio Pronunciation: Restart Button (Baştan Başla) ---
  const elBtnAudioRestart = document.getElementById('btn-audio-restart');
  if (elBtnAudioRestart) {
    elBtnAudioRestart.addEventListener('click', (e) => {
      e.stopPropagation();
      restartMedicalSpeech();
    });
  }

  // --- Audio Pronunciation: Examiner Question ---
  const elBtnAudioSpeakExaminer = document.getElementById('btn-audio-speak-examiner');
  if (elBtnAudioSpeakExaminer) {
    elBtnAudioSpeakExaminer.addEventListener('click', () => {
      const elQuote = document.getElementById('examiner-quote-text');
      speakMedicalText(elQuote, elBtnAudioSpeakExaminer);
    });
  }

  // --- Inline Step 1 Answer Toggle ---
  if (elBtnToggleStep1Answer) {
    elBtnToggleStep1Answer.addEventListener('click', () => {
      if (!elStep1InlineAnswerBox) return;
      const isVisible = (elStep1InlineAnswerBox.style.display !== 'none');
      elStep1InlineAnswerBox.style.display = isVisible ? 'none' : 'block';
      elBtnToggleStep1Answer.innerHTML = isVisible
        ? '<span>💡</span> Musterantwort anzeigen'
        : '<span>💡</span> Musterantwort verbergen';
    });
  }

  // --- Audio Pronunciation: Step 1 Model Answer ---
  const speakStep1 = () => {
    filteredQuestions = getFilteredQuestions();
    const currentQ = filteredQuestions[state.currentIndex];
    if (!currentQ) return;
    const parsedCase = parseOralExamCase(currentQ);
    const textToSpeak = parsedCase.fullTextDE || parsedCase.verbalFramework;
    if (textToSpeak) {
      speakMedicalText(textToSpeak, elBtnAudioSpeakStep1Ans);
    }
  };
  if (elBtnAudioSpeakStep1Ans) elBtnAudioSpeakStep1Ans.addEventListener('click', speakStep1);
  if (elBtnAudioSpeakStep1Box) elBtnAudioSpeakStep1Box.addEventListener('click', speakStep1);

  // --- Inline Step 2 Answer Toggle ---
  if (elBtnToggleStep2Answer) {
    elBtnToggleStep2Answer.addEventListener('click', () => {
      if (!elStep2InlineAnswerBox) return;
      toggleStep2(true);
      const isVisible = (elStep2InlineAnswerBox.style.display !== 'none');
      elStep2InlineAnswerBox.style.display = isVisible ? 'none' : 'block';
      elBtnToggleStep2Answer.innerHTML = isVisible
        ? '<span>💡</span> Auswertung anzeigen'
        : '<span>💡</span> Auswertung verbergen';
    });
  }

  // --- Audio Pronunciation: Step 2 Findings & Measures ---
  const speakStep2 = () => {
    filteredQuestions = getFilteredQuestions();
    const currentQ = filteredQuestions[state.currentIndex];
    if (!currentQ) return;
    const parsedCase = parseOralExamCase(currentQ);
    if (parsedCase && parsedCase.vitalsInterpretationDE) {
      speakMedicalText(parsedCase.vitalsInterpretationDE, elBtnAudioSpeakStep2Ans);
    }
  };
  if (elBtnAudioSpeakStep2Ans) elBtnAudioSpeakStep2Ans.addEventListener('click', speakStep2);
  if (elBtnAudioSpeakStep2Box) elBtnAudioSpeakStep2Box.addEventListener('click', speakStep2);

  // --- Inline Examiner Answer Toggle ---
  if (elBtnToggleExaminerAnswer) {
    elBtnToggleExaminerAnswer.addEventListener('click', () => {
      if (!elExaminerInlineAnswerBox) return;
      const isVisible = (elExaminerInlineAnswerBox.style.display !== 'none');
      elExaminerInlineAnswerBox.style.display = isVisible ? 'none' : 'block';
      elBtnToggleExaminerAnswer.innerHTML = isVisible
        ? '<span>💡</span> Musterantwort anzeigen'
        : '<span>💡</span> Musterantwort verbergen';
    });
  }

  // --- Audio Pronunciation: Examiner Model Answer (Step 3 inline) ---
  if (elBtnAudioSpeakExaminerAns) {
    elBtnAudioSpeakExaminerAns.addEventListener('click', () => {
      filteredQuestions = getFilteredQuestions();
      const currentQ = filteredQuestions[state.currentIndex];
      if (!currentQ) return;
      const parsedCase = parseOralExamCase(currentQ);
      if (parsedCase && parsedCase.examinerAnswer) {
        speakMedicalText(parsedCase.examinerAnswer, elBtnAudioSpeakExaminerAns);
      }
    });
  }

  // --- Audio Pronunciation: Examiner Solution Card (Step 4) ---
  if (elBtnAudioSpeakSolution) {
    elBtnAudioSpeakSolution.addEventListener('click', () => {
      filteredQuestions = getFilteredQuestions();
      const currentQ = filteredQuestions[state.currentIndex];
      if (!currentQ) return;
      const parsedCase = parseOralExamCase(currentQ);
      if (parsedCase && parsedCase.examinerAnswer) {
        speakMedicalText(parsedCase.examinerAnswer, elBtnAudioSpeakSolution);
      }
    });
  }

  // --- Audio Pronunciation: Verbal Redemittel / Wie sage ich es? ---
  const elBtnAudioSpeakVerbal = document.getElementById('btn-audio-speak-verbal');
  if (elBtnAudioSpeakVerbal) {
    elBtnAudioSpeakVerbal.addEventListener('click', () => {
      const elVerbal = document.getElementById('rubric-verbal-text');
      speakMedicalText(elVerbal, elBtnAudioSpeakVerbal);
    });
  }

  // --- Audio Pronunciation: Düsseldorfer Redemittel / Redefluss-Baukasten (Step 1, 2, 3) ---
  function speakRedeflussText(step, btnEl) {
    filteredQuestions = getFilteredQuestions();
    const currentQ = filteredQuestions[state.currentIndex];
    let textToSpeak = '';
    if (currentQ && typeof CurriculumEngine !== 'undefined') {
      const rf = CurriculumEngine.getRedeflussBaukasten(currentQ);
      const stepKey = `step${step}`;
      if (rf && rf[stepKey]) {
        textToSpeak = rf[stepKey].de || rf[stepKey].textDE || '';
      }
    }
    if (!textToSpeak) {
      const txtEl = document.getElementById(`redefluss-de-step${step}`);
      textToSpeak = txtEl ? (txtEl.textContent || txtEl.innerText || '').trim() : '';
    }
    if (textToSpeak) {
      const targetBtn = btnEl || document.getElementById(`btn-speak-redef-${step}`);
      speakMedicalText(textToSpeak, targetBtn);
    }
  }
  window.speakRedeflussText = speakRedeflussText;

  if (elBtnSpeakRedef1) elBtnSpeakRedef1.addEventListener('click', (e) => { e.stopPropagation(); speakRedeflussText(1, elBtnSpeakRedef1); });
  if (elBtnSpeakRedef2) elBtnSpeakRedef2.addEventListener('click', (e) => { e.stopPropagation(); speakRedeflussText(2, elBtnSpeakRedef2); });
  if (elBtnSpeakRedef3) elBtnSpeakRedef3.addEventListener('click', (e) => { e.stopPropagation(); speakRedeflussText(3, elBtnSpeakRedef3); });

  // --- Printable PDF Study Summary ---
  const elBtnPrintSummary = document.getElementById('btn-print-summary');
  if (elBtnPrintSummary) {
    elBtnPrintSummary.addEventListener('click', () => {
      const flaggedIds = Object.keys(state.flagged).filter(id => state.flagged[id]);
      const flaggedQuestions = EXAM_QUESTIONS.filter(q => flaggedIds.includes(q.id));

      if (!flaggedQuestions.length) {
        showToast('📄 Sie haben derzeit keine Fragen mit ★ Wiederholen markiert.', 'info', 3500);
        return;
      }

      let printHtml = `
        <!DOCTYPE html>
        <html>
        <head>
          <title>Facharzt Anästhesie - Spickzettel & Zusammenfassung</title>
          <style>
            body { font-family: sans-serif; padding: 20px; line-height: 1.5; color: #1e293b; }
            h1 { color: #0d9488; border-bottom: 2px solid #0d9488; padding-bottom: 8px; }
            .q-box { border: 1px solid #cbd5e1; padding: 12px; margin-bottom: 16px; border-radius: 6px; page-break-inside: avoid; }
            .q-title { font-weight: bold; color: #0f172a; margin-bottom: 6px; }
            .q-ans { background: #f1f5f9; padding: 8px; border-radius: 4px; font-size: 0.9em; margin-top: 6px; }
            .q-note { background: #fffbeb; border-left: 3px solid #f59e0b; padding: 6px 10px; font-size: 0.88em; margin-top: 6px; }
          </style>
        </head>
        <body>
          <h1>⚕️ Facharztprüfung Anästhesiologie - Spickzettel (${flaggedQuestions.length} Fragen)</h1>
          <p>Erstellt für Dr. Melis Engin am ${new Date().toLocaleDateString('de-DE')}</p>
      `;

      flaggedQuestions.forEach((q, idx) => {
        const stem = escapeHtml(q.stem_de || q.question_de || '');
        const ans = escapeHtml(q.answer_de || q.explanation_de || '');
        const note = escapeHtml(state.userNotes ? state.userNotes[q.id] : '');
        const cat = escapeHtml(q.category || '');

        printHtml += `
          <div class="q-box">
            <div class="q-title">${idx + 1}. [${cat}] ${stem}</div>
            <div class="q-ans"><strong>Antwort:</strong> ${ans}</div>
            ${note ? `<div class="q-note"><strong>Eigene Notiz:</strong> ${note}</div>` : ''}
          </div>
        `;
      });

      printHtml += `</body></html>`;

      const printWin = window.open('', '_blank');
      if (!printWin) {
        showToast('⚠️ Pop-up wurde vom Browser blockiert. Bitte Pop-ups für das Drucken erlauben.', 'warning', 4000);
        return;
      }
      printWin.document.write(printHtml);
      printWin.document.close();
      printWin.focus();
      setTimeout(() => printWin.print(), 500);
    });
  }

  // --- Navigation & UI Handlers ---
  if (elBtnNext) {
    elBtnNext.addEventListener('click', () => {
      navigateToNextQuestion();
    });
  }

  if (elBtnPrev) {
    elBtnPrev.addEventListener('click', () => {
      navigateToPrevQuestion();
    });
  }

  if (elBtnCheck) elBtnCheck.addEventListener('click', checkAnswer);
  if (elBtnReview) elBtnReview.addEventListener('click', toggleFlagForReview);
  if (elBtnKnewIt) elBtnKnewIt.addEventListener('click', () => selfAssess(true));
  if (elBtnDidntKnow) elBtnDidntKnow.addEventListener('click', () => selfAssess(false));

  // --- FAZ 5: 3-Button Self-Assessment (SM-2: Unsicher / Mit Hilfe / Prüfungssicher) ---
  const elBtnAssessUnsicher = document.getElementById('btn-assess-unsicher');
  const elBtnAssessMittel = document.getElementById('btn-assess-mittel');
  const elBtnAssessSicher = document.getElementById('btn-assess-sicher');
  const elBtnDockAssessUnsicher = document.getElementById('btn-dock-unsicher') || document.getElementById('btn-dock-assess-unsicher');
  const elBtnDockAssessMittel = document.getElementById('btn-dock-mittel') || document.getElementById('btn-dock-assess-mittel');
  const elBtnDockAssessSicher = document.getElementById('btn-dock-sicher') || document.getElementById('btn-dock-assess-sicher');

  if (elBtnAssessUnsicher) elBtnAssessUnsicher.addEventListener('click', () => selfAssess(false, 1));
  if (elBtnAssessMittel) elBtnAssessMittel.addEventListener('click', () => selfAssess(true, 3));
  if (elBtnAssessSicher) elBtnAssessSicher.addEventListener('click', () => selfAssess(true, 5));

  if (elBtnDockAssessUnsicher) elBtnDockAssessUnsicher.addEventListener('click', () => selfAssess(false, 1));
  if (elBtnDockAssessMittel) elBtnDockAssessMittel.addEventListener('click', () => selfAssess(true, 3));
  if (elBtnDockAssessSicher) elBtnDockAssessSicher.addEventListener('click', () => selfAssess(true, 5));

  // --- FAZ 1 & FAZ 5: 3-Stufen-Lernpfad Navigation & Smart-Session Launcher ---
  const elStagePill1 = document.getElementById('btn-stage-1') || document.getElementById('stage-pill-1');
  const elStagePill2 = document.getElementById('btn-stage-2') || document.getElementById('stage-pill-2');
  const elStagePill3 = document.getElementById('btn-stage-3') || document.getElementById('stage-pill-3');
  const elBtnSmartSession = document.getElementById('btn-smart-session');

  function updateCurriculumPillsUI(activeNum) {
    const p1 = document.getElementById('btn-stage-1') || document.getElementById('stage-pill-1');
    const p2 = document.getElementById('btn-stage-2') || document.getElementById('stage-pill-2');
    const p3 = document.getElementById('btn-stage-3') || document.getElementById('stage-pill-3');
    if (p1) p1.classList.toggle('active', activeNum === 1);
    if (p2) p2.classList.toggle('active', activeNum === 2);
    if (p3) p3.classList.toggle('active', activeNum === 3);
  }

  if (elStagePill1) {
    elStagePill1.addEventListener('click', () => {
      updateCurriculumPillsUI(1);
      state.filterMode = 'stage_1';
      state.currentIndex = 0;
      if (elFilterChips) elFilterChips.forEach(c => c.classList.toggle('active', c.dataset.filter === 'stage_1'));
      updateActiveFilterBadge('🚨 Stufe 1: Top-50');
      saveState();
      renderCurrentQuestion();
      showToast('⭐ Stufe 1: Top-50 Überlebensfälle (High-Yield & K.O.) aktiviert', 'info', 3000);
    });
  }

  if (elStagePill2) {
    elStagePill2.addEventListener('click', () => {
      updateCurriculumPillsUI(2);
      state.filterMode = 'stage_2';
      state.currentIndex = 0;
      if (elFilterChips) elFilterChips.forEach(c => c.classList.toggle('active', c.dataset.filter === 'stage_2'));
      updateActiveFilterBadge('🏥 Stufe 2: Vertiefung');
      saveState();
      renderCurrentQuestion();
      showToast('🩺 Stufe 2: Klinische Vertiefung (Fallbasierte Routine) aktiviert', 'info', 3000);
    });
  }

  if (elStagePill3) {
    elStagePill3.addEventListener('click', () => {
      updateCurriculumPillsUI(3);
      const mockTrigger = document.getElementById('mock-exam-trigger');
      if (mockTrigger) {
        mockTrigger.click();
      } else {
        const simModal = document.getElementById('mock-exam-modal');
        if (simModal) {
          simModal.classList.add('active');
          if (mockExamEngine) {
            mockExamEngine.startNewExam();
            renderMockExamActiveCase();
          }
        }
      }
    });
  }

  if (elBtnSmartSession) {
    elBtnSmartSession.addEventListener('click', () => {
      state.filterMode = 'smart_session';
      state.currentIndex = 0;
      if (elFilterChips) elFilterChips.forEach(c => c.classList.toggle('active', c.dataset.filter === 'smart_session'));
      updateActiveFilterBadge('⚡ Smart-Session');
      saveState();
      renderCurrentQuestion();
      showToast('⚡ Akıllı Günlük Antrenman (15-20 dk): Sadece zayıf noktalar ve zamanı gelen kritik vakalar!', 'success', 3500);
    });
  }

  // --- FAZ 6: View Mode Switcher (Lern-Modus vs. Prüfungs-Modus) ---
  const elBtnViewModeLearn = document.getElementById('btn-view-mode-learn');
  const elBtnViewModeExam = document.getElementById('btn-view-mode-exam');

  function applyViewMode(mode, shouldSave = true) {
    state.viewMode = mode || 'learn';
    if (state.viewMode === 'exam') {
      document.body.classList.add('view-mode-exam');
      if (elBtnViewModeExam) elBtnViewModeExam.classList.add('active');
      if (elBtnViewModeLearn) elBtnViewModeLearn.classList.remove('active');
      if (elExamSimulationBar) {
        elExamSimulationBar.style.display = 'flex';
        startExamSimulationTimer();
      }
      if (shouldSave) {
        showToast('⏱️ Prüfungs-Modus aktiviert: Alle Hilfen ausgeblendet. Volle Konzentration auf Fall & Vitalwerte!', 'info', 2800);
      }
    } else {
      document.body.classList.remove('view-mode-exam');
      if (elBtnViewModeLearn) elBtnViewModeLearn.classList.add('active');
      if (elBtnViewModeExam) elBtnViewModeExam.classList.remove('active');
      if (elExamSimulationBar && (typeof mockExamState === 'undefined' || !mockExamState || !mockExamState.isActive)) {
        elExamSimulationBar.style.display = 'none';
      }
    }
    if (shouldSave) {
      saveState();
    }
  }

  if (elBtnViewModeLearn) elBtnViewModeLearn.addEventListener('click', () => applyViewMode('learn'));
  if (elBtnViewModeExam) elBtnViewModeExam.addEventListener('click', () => applyViewMode('exam'));

  // --- FAZ 3: Spickzettel & Prüfer-Zwischenfrage Handlers ---
  const elBtnToggleSpick = document.getElementById('btn-toggle-spickzettel');
  const elBtnCloseSpick = document.getElementById('btn-close-spickzettel');
  const elVorabSpickBox = document.getElementById('vorab-spickzettel-box');
  if (elBtnToggleSpick && elVorabSpickBox) {
    elBtnToggleSpick.addEventListener('click', () => {
      const isVisible = elVorabSpickBox.style.display === 'block';
      elVorabSpickBox.style.display = isVisible ? 'none' : 'block';
      if (!isVisible) {
        elBtnToggleSpick.innerHTML = '<span>✕ Spickzettel schließen</span>';
        elBtnToggleSpick.classList.add('active');
      } else {
        elBtnToggleSpick.innerHTML = '<span>📘 30-Sekunden-Spickzettel</span>';
        elBtnToggleSpick.classList.remove('active');
      }
    });
  }
  if (elBtnCloseSpick && elVorabSpickBox) {
    elBtnCloseSpick.addEventListener('click', () => {
      elVorabSpickBox.style.display = 'none';
      if (elBtnToggleSpick) {
        elBtnToggleSpick.innerHTML = '<span>📘 30-Sekunden-Spickzettel</span>';
        elBtnToggleSpick.classList.remove('active');
      }
    });
  }

  const elBtnRevealMcqOptions = document.getElementById('btn-reveal-mcq-options');
  if (elBtnRevealMcqOptions) {
    elBtnRevealMcqOptions.addEventListener('click', () => {
      if (elOptionsContainer) elOptionsContainer.style.display = 'block';
      elBtnRevealMcqOptions.style.display = 'none';
      if (typeof updateThumbBarNextLabel === 'function') updateThumbBarNextLabel();
    });
  }

  // --- FAZ 3: Düsseldorfer Redemittel / Redefluss-Baukasten Collapsible Chips ---
  [1, 2, 3].forEach(step => {
    const header = document.getElementById(`btn-toggle-redefluss-step${step}`);
    const body = document.getElementById(`redefluss-body-step${step}`);
    if (header && body) {
      header.addEventListener('click', () => {
        const isHidden = (body.style.display === 'none' || !body.style.display);
        body.style.display = isHidden ? 'block' : 'none';
        header.setAttribute('aria-expanded', isHidden ? 'true' : 'false');
        const caret = header.querySelector('.chip-caret');
        if (caret) caret.textContent = isHidden ? '▴' : '▾';
      });
      header.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          header.click();
        }
      });
    }
  });

  // Delegated click handler ensures safety if Redefluss speech buttons are rendered dynamically (.btn-speak-redefluss)
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('.btn-speak-redefluss');
    if (btn && btn !== elBtnSpeakRedef1 && btn !== elBtnSpeakRedef2 && btn !== elBtnSpeakRedef3) {
      e.stopPropagation();
      e.preventDefault();
      const step = btn.getAttribute('data-step') || (btn.id ? btn.id.replace('btn-speak-redef-', '') : '1');
      speakRedeflussText(step, btn);
    }
  });

  // --- FAZ 4: ÄKNO BGA-Trainer Mini-Tool ---
  const elBgaTrigger = document.getElementById('btn-bga-trainer-trigger');
  const elBgaModal = document.getElementById('bga-trainer-modal');
  const elBgaClose = document.getElementById('btn-close-bga-modal');
  const elBgaSelect = document.getElementById('bga-case-select');

  function renderBGACase(caseId) {
    if (typeof CurriculumEngine === 'undefined') return;
    const cases = CurriculumEngine.BGA_TRAINING_CASES || [];
    const bCase = cases.find(c => c.id === caseId) || cases[0];
    if (!bCase) return;

    if (elBgaSelect && elBgaSelect.value !== bCase.id) {
      elBgaSelect.value = bCase.id;
    }

    const curIdx = cases.findIndex(c => c.id === bCase.id);
    const elCounter = document.getElementById('bga-case-counter-badge');
    const elTitleBadge = document.getElementById('bga-case-title-badge');
    if (elCounter) elCounter.textContent = `Fall ${curIdx + 1} von ${cases.length}`;
    if (elTitleBadge) {
      elTitleBadge.textContent = bCase.title;
      if (bCase.title_tr) elTitleBadge.title = `🇹🇷 ${bCase.title_tr}`;
    }

    const elDesc = document.getElementById('bga-case-description');
    const patientText = bCase.patient || bCase.title || 'Klinisches Szenario';
    const patientTrText = bCase.patient_tr || bCase.title_tr || '';
    if (elDesc) {
      elDesc.innerHTML = `
        <div class="bga-scenario-card">
          <div class="bga-scenario-header">
            <span>📋</span>
            <strong>Klinisches Szenario:</strong>
          </div>
          ${renderDualLanguageText(patientText, patientTrText)}
        </div>
      `;
    }

    const elDisplay = document.getElementById('bga-monitor-display');
    if (elDisplay) {
      const vitalGlossaryDE = {
        'ph':      { lbl: 'pH',     hint: 'Norm: 7,35–7,45',    desc: 'Säure-Basen-Status (Norm: 7,35–7,45)' },
        'pco2':    { lbl: 'pCO₂',   hint: 'Norm: 35–45 mmHg',   desc: 'CO₂-Partialdruck (Norm: 35–45 mmHg)' },
        'po2':     { lbl: 'pO₂',    hint: 'Norm: 75–100 mmHg',  desc: 'O₂-Partialdruck (Norm: 75–100 mmHg)' },
        'hco3':    { lbl: 'HCO₃⁻',  hint: 'Norm: 22–26 mmol/l', desc: 'Aktuelles Bikarbonat (Norm: 22–26 mmol/l)' },
        'be':      { lbl: 'BE',     hint: 'Norm: -2 bis +2',    desc: 'Basenabweichung (Norm: -2 bis +2 mmol/l)' },
        'lactate': { lbl: 'Laktat', hint: 'Norm: < 2,0 mmol/l', desc: 'Laktat / Gewebeperfusion (Norm: < 2,0 mmol/l)' },
        'na':      { lbl: 'Na⁺',    hint: 'Norm: 135–145',      desc: 'Natrium (Norm: 135–145 mmol/l)' },
        'k':       { lbl: 'K⁺',     hint: 'Norm: 3,5–5,0',      desc: 'Kalium (Norm: 3,5–5,0 mmol/l)' },
        'cl':      { lbl: 'Cl⁻',    hint: 'Norm: 98–106',       desc: 'Chlorid (Norm: 98–106 mmol/l)' },
        'hb':      { lbl: 'Hb',     hint: 'Norm: 12–16 g/dl',   desc: 'Hämoglobin (Norm: 12–16 g/dl)' }
      };

      let tilesHtml = '';
      for (const [k, v] of Object.entries(bCase.vitals)) {
        const keyLower = k.toLowerCase().trim();
        const info = vitalGlossaryDE[keyLower] || { lbl: k.toUpperCase(), hint: 'Klinischer Wert', desc: 'Klinischer Vitalwert' };
        tilesHtml += `
          <div class="bga-tile" title="${info.desc}" tabindex="0">
            <div class="bga-tile-lbl">${info.lbl}</div>
            <div class="bga-tile-val">${v}</div>
            <div class="bga-tile-hint">${info.hint}</div>
          </div>
        `;
      }
      elDisplay.innerHTML = tilesHtml;
    }

    const elSteps = document.getElementById('bga-steps-container');
    if (elSteps) {
      const stepsTr = bCase.systematicSteps_tr || {};
      elSteps.innerHTML = `
        <div class="bga-step-item">
          <div class="bga-step-header"><span class="bga-step-badge">Schritt 1</span><strong>1. Oxygenierung:</strong></div>
          <div class="bga-step-content">${renderDualLanguageText(bCase.systematicSteps.step1_oxygenation, stepsTr.step1_oxygenation || '')}</div>
        </div>
        <div class="bga-step-item">
          <div class="bga-step-header"><span class="bga-step-badge">Schritt 2</span><strong>2. Säure-Basen-Status:</strong></div>
          <div class="bga-step-content">${renderDualLanguageText(bCase.systematicSteps.step2_acidBase, stepsTr.step2_acidBase || '')}</div>
        </div>
        <div class="bga-step-item">
          <div class="bga-step-header"><span class="bga-step-badge">Schritt 3</span><strong>3. Kompensation:</strong></div>
          <div class="bga-step-content">${renderDualLanguageText(bCase.systematicSteps.step3_compensation, stepsTr.step3_compensation || '')}</div>
        </div>
        <div class="bga-step-item">
          <div class="bga-step-header"><span class="bga-step-badge">Schritt 4</span><strong>4. Anionenlücke &amp; Elektrolyte:</strong></div>
          <div class="bga-step-content">${renderDualLanguageText(bCase.systematicSteps.step4_anionGap, stepsTr.step4_anionGap || '')}</div>
        </div>
      `;
    }

    const elAction = document.getElementById('bga-action-card');
    if (elAction) {
      const actionTr = bCase.clinicalAction_tr || '';
      elAction.innerHTML = `
        <div style="font-weight: 700; color: #dc2626; margin-bottom: 0.35rem; display: flex; align-items: center; gap: 0.4rem;">
          <span>🚨</span> <strong>Konsequenz &amp; ÄKNO Intervention:</strong>
        </div>
        ${renderDualLanguageText(bCase.clinicalAction, actionTr)}
      `;
    }
  }

  function initBgaTrainer() {
    if (typeof CurriculumEngine === 'undefined') return;
    const cases = CurriculumEngine.BGA_TRAINING_CASES || [];
    if (elBgaSelect) {
      elBgaSelect.innerHTML = cases.map(c => 
        `<option value="${c.id}">${c.title}</option>`
      ).join('');
      elBgaSelect.addEventListener('change', () => {
        renderBGACase(elBgaSelect.value);
      });
    }

    const elBtnPrev = document.getElementById('btn-bga-prev-case');
    const elBtnNext = document.getElementById('btn-bga-next-case');
    const elBtnRandom = document.getElementById('btn-bga-random-case');

    if (elBtnPrev) {
      elBtnPrev.addEventListener('click', (e) => {
        e.preventDefault();
        const curIdx = cases.findIndex(c => c.id === (elBgaSelect ? elBgaSelect.value : ''));
        const nextIdx = (curIdx <= 0) ? cases.length - 1 : curIdx - 1;
        renderBGACase(cases[nextIdx].id);
      });
    }
    if (elBtnNext) {
      elBtnNext.addEventListener('click', (e) => {
        e.preventDefault();
        const curIdx = cases.findIndex(c => c.id === (elBgaSelect ? elBgaSelect.value : ''));
        const nextIdx = (curIdx >= cases.length - 1) ? 0 : curIdx + 1;
        renderBGACase(cases[nextIdx].id);
      });
    }
    if (elBtnRandom) {
      elBtnRandom.addEventListener('click', (e) => {
        e.preventDefault();
        const curIdx = cases.findIndex(c => c.id === (elBgaSelect ? elBgaSelect.value : ''));
        let randIdx = Math.floor(Math.random() * cases.length);
        if (cases.length > 1 && randIdx === curIdx) {
          randIdx = (randIdx + 1) % cases.length;
        }
        renderBGACase(cases[randIdx].id);
      });
    }

    if (elBgaTrigger && elBgaModal) {
      elBgaTrigger.addEventListener('click', () => {
        elBgaModal.classList.add('active');
        if (elBgaSelect) renderBGACase(elBgaSelect.value);
      });
    }
    if (elBgaClose && elBgaModal) {
      elBgaClose.addEventListener('click', () => closeModal(elBgaModal));
    }
    if (elBgaModal) {
      elBgaModal.addEventListener('click', (e) => {
        if (e.target === elBgaModal) closeModal(elBgaModal);
      });
    }
  }

  // --- Personal Medical Notes Auto-Save & Cloud Sync Engine ---
  const elUserNoteText = document.getElementById('user-note-text');
  const elBtnSaveNote = document.getElementById('btn-save-note');
  const elNoteSaveToast = document.getElementById('note-save-toast');

  if (elBtnSaveNote) {
    elBtnSaveNote.addEventListener('click', () => {
      filteredQuestions = getFilteredQuestions();
      if (!filteredQuestions.length) return;
      const currentQ = filteredQuestions[state.currentIndex];
      if (!currentQ) return;
      const noteVal = elUserNoteText ? elUserNoteText.value.trim() : '';

      if (!state.userNotes) state.userNotes = {};
      if (!state.notes) state.notes = {};
      if (!state.notesUpdatedAt) state.notesUpdatedAt = {};
      state.userNotes[currentQ.id] = noteVal;
      state.notes[currentQ.id] = noteVal;
      state.notesUpdatedAt[currentQ.id] = Date.now();

      saveState(); // Saves locally & pushes to cloud debounced!

      if (elNoteSaveToast) {
        elNoteSaveToast.style.display = 'inline-block';
        setTimeout(() => {
          if (elNoteSaveToast) elNoteSaveToast.style.display = 'none';
        }, 2500);
      }
    });
  }

  let noteInputDebounceTimer = null;
  if (elUserNoteText) {
    elUserNoteText.addEventListener('input', () => {
      if (!filteredQuestions.length) filteredQuestions = getFilteredQuestions();
      const currentQ = filteredQuestions[state.currentIndex];
      if (!currentQ) return;
      if (!state.userNotes) state.userNotes = {};
      if (!state.notes) state.notes = {};
      if (!state.notesUpdatedAt) state.notesUpdatedAt = {};
      state.userNotes[currentQ.id] = elUserNoteText.value;
      state.notes[currentQ.id] = elUserNoteText.value;
      state.notesUpdatedAt[currentQ.id] = Date.now();
      const elUserNoteBadge = document.getElementById('user-note-badge');
      if (elUserNoteBadge) {
        elUserNoteBadge.style.display = elUserNoteText.value.trim() ? 'inline-flex' : 'none';
      }
      if (noteInputDebounceTimer) clearTimeout(noteInputDebounceTimer);
      noteInputDebounceTimer = setTimeout(() => {
        saveState();
      }, 450);
    });
  }

  if (elThemeToggle) {
    const themeIcons = { sepia: '📜', light: '☀️', dark: '🌙' };
    const themeTitles = {
      sepia: 'Sepia (Sıcak Sarımsı Okuma)',
      light: 'Heller Modus (Aydınlık)',
      dark: 'Dunkler Modus (Gece)'
    };
    const applyAppTheme = (themeName) => {
      const t = ['sepia', 'light', 'dark'].includes(themeName) ? themeName : 'sepia';
      state.theme = t;
      document.documentElement.setAttribute('data-theme', t);
      const span = elThemeToggle.querySelector('span');
      if (span) span.textContent = themeIcons[t];
      elThemeToggle.title = themeTitles[t];
      elThemeToggle.classList.toggle('active', t === 'dark');
    };
    applyAppTheme(state.theme || 'sepia');
    elThemeToggle.addEventListener('click', () => {
      const themes = ['sepia', 'light', 'dark'];
      const nextIdx = (themes.indexOf(state.theme) + 1) % themes.length;
      applyAppTheme(themes[nextIdx]);
      saveState();
    });
  }

  if (elSubToggle) {
    elSubToggle.addEventListener('click', () => {
      state.subtitleMode = !state.subtitleMode;
      elSubToggle.classList.toggle('active', state.subtitleMode);
      saveState();
      renderCurrentQuestion();
    });
  }

  // Jump & Settings Modals
  if (elGridTrigger) elGridTrigger.addEventListener('click', openQuestionGridModal);
  if (elJumpModalClose && elJumpModal) elJumpModalClose.addEventListener('click', () => closeModal(elJumpModal));
  if (elJumpModal) {
    elJumpModal.addEventListener('click', (e) => {
      if (e.target === elJumpModal) closeModal(elJumpModal);
    });
  }

  function updateGeminiSettingsUI() {
    if (geminiEvaluator && elGeminiApiKeyInput) {
      const userKey = (typeof geminiEvaluator.getUserKey === 'function')
        ? geminiEvaluator.getUserKey()
        : geminiEvaluator.getApiKey();
      elGeminiApiKeyInput.value = userKey ? userKey : '';
      if (elGeminiKeyMsg) {
        if (geminiEvaluator.hasApiKey()) {
          elGeminiKeyMsg.style.display = 'block';
          elGeminiKeyMsg.style.color = '#10b981';
          elGeminiKeyMsg.innerHTML = '✅ <strong>Gemini 3.6 Flash ist aktiv!</strong> Ihre mündlichen Antworten werden direkt von Google Gemini analysiert.';
        } else {
          elGeminiKeyMsg.style.display = 'none';
        }
      }
    }
  }

  if (elBtnSaveGeminiKey && elGeminiApiKeyInput && geminiEvaluator) {
    elBtnSaveGeminiKey.addEventListener('click', () => {
      const raw = elGeminiApiKeyInput.value.trim();
      if (!raw) {
        geminiEvaluator.setApiKey('');
        if (elGeminiKeyMsg) {
          elGeminiKeyMsg.style.display = 'block';
          elGeminiKeyMsg.style.color = '#f59e0b';
          elGeminiKeyMsg.textContent = 'Key entfernt.';
        }
        showToast('Gemini API-Key entfernt.', 'info');
        return;
      }
      geminiEvaluator.setApiKey(raw);
      if (elGeminiKeyMsg) {
        elGeminiKeyMsg.style.display = 'block';
        elGeminiKeyMsg.style.color = '#10b981';
        elGeminiKeyMsg.innerHTML = '✅ <strong>API-Key gespeichert!</strong> Gemini AI Facharzt-Prüfer ist einsatzbereit.';
      }
      showToast('✅ Gemini API-Key erfolgreich gespeichert!', 'success');
    });
  }

  if (elBtnTestGeminiKey && elGeminiApiKeyInput && geminiEvaluator) {
    elBtnTestGeminiKey.addEventListener('click', async () => {
      const key = elGeminiApiKeyInput.value.trim() || geminiEvaluator.getApiKey();
      if (!key) {
        showToast('⚠️ Bitte geben Sie zuerst einen API-Key ein.', 'warning');
        return;
      }
      if (elGeminiKeyMsg) {
        elGeminiKeyMsg.style.display = 'block';
        elGeminiKeyMsg.style.color = '#7c3aed';
        elGeminiKeyMsg.innerHTML = '⚡ Verbindung zu Google Gemini wird getestet...';
      }
      try {
        const modelsToTry = ['gemini-3.6-flash', 'gemini-flash-lite-latest', 'gemini-3.5-flash-lite', 'gemini-3.1-flash-lite'];
        let testRes = null;
        let activeModel = modelsToTry[0];
        for (const m of modelsToTry) {
          activeModel = m;
          const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
          const timer = controller ? setTimeout(() => controller.abort(), 10000) : null;
          try {
            testRes = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent?key=${key}`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              signal: controller ? controller.signal : undefined,
              body: JSON.stringify({
                contents: [{ parts: [{ text: 'Antworte mit: {"status": "ok"}' }] }],
                generationConfig: { responseMimeType: 'application/json' }
              })
            });
          } catch (fetchErr) {
            testRes = null;
          } finally {
            if (timer) clearTimeout(timer);
          }
          if (testRes && testRes.ok) break;
        }
        if (testRes && testRes.ok) {
          if (elGeminiApiKeyInput.value.trim()) {
            geminiEvaluator.setApiKey(key);
          }
          if (elGeminiKeyMsg) {
            elGeminiKeyMsg.style.color = '#10b981';
            elGeminiKeyMsg.innerHTML = `🎉 <strong>Verbindungstest erfolgreich!</strong> ${activeModel} antwortet optimal.`;
          }
          showToast('🎉 Gemini Verbindung erfolgreich getestet!', 'success');
        } else {
          const status = testRes ? testRes.status : 'Timeout';
          const errDetail = status === 503
            ? 'Google-Server vorübergehend ausgelastet (503). Bitte in wenigen Sekunden erneut testen.'
            : 'Ungültiger Key oder API-Fehler.';
          if (elGeminiKeyMsg) {
            elGeminiKeyMsg.style.color = '#ef4444';
            elGeminiKeyMsg.innerHTML = `❌ <strong>Fehler (${status}):</strong> ${errDetail}`;
          }
          showToast(`❌ Fehler beim Key-Test (${status})`, 'error');
        }
      } catch (err) {
        if (elGeminiKeyMsg) {
          elGeminiKeyMsg.style.color = '#ef4444';
          elGeminiKeyMsg.innerHTML = `❌ <strong>Netzwerkfehler:</strong> ${err.message}`;
        }
        showToast(`❌ Netzwerkfehler beim Testen: ${err.message}`, 'error');
      }
    });
  }

  if (elSettingsTrigger && elSettingsModal) {
    elSettingsTrigger.addEventListener('click', () => {
      elSettingsModal.classList.add('active');
      updateGeminiSettingsUI();
    });
  }
  if (elSettingsModalClose && elSettingsModal) elSettingsModalClose.addEventListener('click', () => closeModal(elSettingsModal));
  if (elSettingsModal) {
    elSettingsModal.addEventListener('click', (e) => {
      if (e.target === elSettingsModal) closeModal(elSettingsModal);
    });
  }

  // User Guide Modal
  const elUserGuideTrigger = document.getElementById('user-guide-trigger');
  const elUserGuideModal = document.getElementById('user-guide-modal');
  const elUserGuideModalClose = document.getElementById('user-guide-modal-close');
  const elBtnUserGuideCloseBottom = document.getElementById('btn-user-guide-close-bottom');

  if (elUserGuideTrigger && elUserGuideModal) {
    elUserGuideTrigger.addEventListener('click', () => elUserGuideModal.classList.add('active'));
  }
  if (elUserGuideModalClose && elUserGuideModal) {
    elUserGuideModalClose.addEventListener('click', () => closeModal(elUserGuideModal));
  }
  if (elBtnUserGuideCloseBottom && elUserGuideModal) {
    elBtnUserGuideCloseBottom.addEventListener('click', () => closeModal(elUserGuideModal));
  }
  if (elUserGuideModal) {
    elUserGuideModal.addEventListener('click', (e) => {
      if (e.target === elUserGuideModal) closeModal(elUserGuideModal);
    });
  }

  // Filter Drawer Toggle & Active Filter Badge
  const elBtnToggleFilters = document.getElementById('btn-toggle-filters');
  const elFilterDrawer = document.getElementById('filter-drawer');
  const elActiveFilterBadge = document.getElementById('active-filter-badge');

  function updateActiveFilterBadge(label) {
    if (elActiveFilterBadge) {
      elActiveFilterBadge.textContent = label || 'Alle Fragen';
    }
  }


  // Filter Chips
  if (elFilterChips) {
    elFilterChips.forEach(chip => {
      chip.addEventListener('click', () => {
        elFilterChips.forEach(c => c.classList.remove('active'));
        chip.classList.add('active');
        state.filterMode = chip.dataset.filter;
        state.currentIndex = 0;
        updateActiveFilterBadge(chip.textContent.trim());
        saveState();
        renderCurrentQuestion();
      });
    });
  }

  // Category Filter Dropdown
  if (elCategoryFilter) {
    elCategoryFilter.addEventListener('change', (e) => {
      state.categoryFilter = e.target.value;
      state.currentIndex = 0;
      saveState();
      renderCurrentQuestion();
    });
  }

  // Type Filter Dropdown
  if (elTypeFilter) {
    elTypeFilter.addEventListener('change', (e) => {
      state.typeFilter = e.target.value;
      state.currentIndex = 0;
      saveState();
      renderCurrentQuestion();
    });
  }

  // AMBOSS 5 Säulen Pillar Filter Dropdown
  if (elAmbossPillarFilter) {
    elAmbossPillarFilter.addEventListener('change', (e) => {
      state.ambossPillarFilter = e.target.value;
      state.currentIndex = 0;
      saveState();
      renderCurrentQuestion();
    });
  }

  // Live Medical Full-Text Search Input & Clear Button
  const elBtnClearSearch = document.getElementById('btn-clear-search');
  if (elSearchInput) {
    let searchDebounceTimer = null;
    if (elBtnClearSearch) {
      elBtnClearSearch.style.display = elSearchInput.value.trim() ? 'block' : 'none';
    }
    elSearchInput.addEventListener('input', (e) => {
      const val = e.target.value;
      if (elBtnClearSearch) {
        elBtnClearSearch.style.display = val.trim() ? 'block' : 'none';
      }
      clearTimeout(searchDebounceTimer);
      searchDebounceTimer = setTimeout(() => {
        state.searchQuery = val.trim();
        state.currentIndex = 0;
        renderCurrentQuestion();
      }, 250);
    });
  }
  if (elBtnClearSearch) {
    elBtnClearSearch.addEventListener('click', () => {
      if (elSearchInput) {
        elSearchInput.value = '';
        elSearchInput.focus();
      }
      elBtnClearSearch.style.display = 'none';
      state.searchQuery = '';
      state.currentIndex = 0;
      renderCurrentQuestion();
    });
  }

  // Practice Mode Dropdown
  if (elModeSelect) {
    elModeSelect.addEventListener('change', (e) => {
      const val = e.target.value;
      state.randomOrder = (val === 'random');
      if (state.randomOrder) {
        filteredQuestions.sort(() => Math.random() - 0.5);
      }
      state.currentIndex = 0;
      saveState();
      renderCurrentQuestion();
    });
  }

  // --- 45-MIN TIMED MOCK ORAL EXAM MODAL CONTROLLER ---
  const elMockExamModal = document.getElementById('mock-exam-modal');
  const elMockExamTrigger = document.getElementById('mock-exam-trigger');
  const elMockExamClose = document.getElementById('mock-exam-close');
  const elMockTimerDisplay = document.getElementById('mock-timer-display');
  const elMockCaseTabs = document.getElementById('mock-case-tabs');
  const elMockExamBodyContent = document.getElementById('mock-exam-body-content');
  const elMockExamSidebar = document.getElementById('mock-exam-sidebar');
  const elMockExamReport = document.getElementById('mock-exam-report');
  const elBtnMockPause = document.getElementById('btn-mock-pause');

  let mockExamEngine = null;
  if (typeof MockExamSimulation !== 'undefined') {
    mockExamEngine = new MockExamSimulation(EXAM_QUESTIONS);
  }

  let mockCandidateNotes = ['', '', '', ''];
  let mockSpeechRecognizer = null;
  let isMockRecording = false;
  let isMockPaused = false;

  function renderMockExamHUD() {
    if (!mockExamEngine || !elMockCaseTabs) return;
    elMockCaseTabs.innerHTML = '';
    const domainLabels = ['1. Anästhesie', '2. Pharmakol.', '3. Intensiv', '4. Notfall'];
    mockExamEngine.activeCases.forEach((c, idx) => {
      const btn = document.createElement('button');
      btn.className = 'mock-tab-btn' + (idx === mockExamEngine.currentCaseIndex ? ' active' : '');
      const isScored = !!mockExamEngine.scores[idx];
      btn.textContent = `${domainLabels[idx] || 'Fall ' + (idx + 1)}` + (isScored ? ' ✓' : '');
      btn.addEventListener('click', () => {
        if (mockSpeechRecognizer && isMockRecording) {
          try { mockSpeechRecognizer.stop(); } catch (e) {}
        }
        mockExamEngine.currentCaseIndex = idx;
        renderMockExamActiveCase();
      });
      elMockCaseTabs.appendChild(btn);
    });
  }

  function renderMockExamActiveCase() {
    renderMockExamHUD();
    if (!mockExamEngine || !elMockExamBodyContent) return;
    const activeQ = mockExamEngine.activeCases[mockExamEngine.currentCaseIndex];
    if (!activeQ) return;

    if (elMockExamReport) elMockExamReport.style.display = 'none';
    if (elMockExamBodyContent) elMockExamBodyContent.style.display = 'block';
    if (elMockExamSidebar) elMockExamSidebar.style.display = 'flex';

    const parsed = parseOralExamCase(activeQ);
    const mockExaminer = getExaminerProfileForCase(activeQ);
    const currentCaseNum = mockExamEngine.currentCaseIndex + 1;

    // --- LEFT MAIN STAGE ---
    elMockExamBodyContent.innerHTML = `
      <div class="mock-case-view" style="background: var(--bg-card); padding: 1.5rem; border-radius: 12px; border: 1px solid var(--border-color); box-shadow: var(--shadow-sm);">
        <!-- Case Meta Header -->
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem; border-bottom: 1px solid var(--border-color); padding-bottom: 0.75rem;">
          <div style="display: flex; align-items: center; gap: 8px;">
            <span style="font-weight: 800; font-size: 0.95rem; color: var(--primary); text-transform: uppercase; letter-spacing: 0.04em;">
              🏛️ ÄKNO Prüfungsfall ${currentCaseNum} von 4 &bull; ${parsed.clinicalContext}
            </span>
          </div>
          <div style="display: flex; align-items: center; gap: 8px;">
            <span style="font-size: 0.78rem; background: var(--bg-tertiary); color: var(--text-muted); padding: 3px 8px; border-radius: var(--radius-full); font-weight: 600;">
              ${escapeHtml(activeQ.category)}
            </span>
            <button type="button" id="btn-mock-speak-case" class="btn-card-action" style="display: inline-flex; align-items: center; gap: 5px; padding: 4px 10px; font-size: 0.8rem; font-weight: 600; cursor: pointer; border-radius: var(--radius-full); border: 1px solid var(--border-color); background: var(--bg-secondary); color: var(--primary);">
              🔊 Prüfer Vorlesen
            </button>
          </div>
        </div>

        <!-- Case Vignette (Clinical Stem) -->
        <div style="margin-bottom: 1.25rem; font-size: 1.12rem; line-height: 1.55; color: var(--text-primary); font-weight: 500;">
          ${renderDualLanguageText(parsed.stem, activeQ.stem_tr || activeQ.question_tr)}
        </div>

        <!-- Real-Time Clinical Monitor & Vitals Strip -->
        <div class="mock-vitals-strip" style="background: #0b1118; color: #f8fafc; padding: 1rem; border-radius: 10px; margin-bottom: 1.25rem; border: 1px solid #1e293b;">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.65rem;">
            <strong style="color: #38bdf8; font-size: 0.85rem; letter-spacing: 0.05em; text-transform: uppercase;">📟 Klinischer Patienten-Monitor &amp; Vitalparameter:</strong>
            <span style="color: #94a3b8; font-size: 0.75rem;">Echtzeit-Telemetrie</span>
          </div>
          <div style="color: #cbd5e1; margin-bottom: 0.75rem; font-size: 0.88rem; line-height: 1.45;">
            ${renderDualLanguageText(parsed.vitals.notes, parsed.vitals.notes_tr)}
          </div>
          <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(110px, 1fr)); gap: 8px;">
            <div class="vital-chip vital-chip-hr" style="background: #1e293b; padding: 8px 10px; border-radius: 6px; border-left: 3px solid #22c55e;">
              <div style="font-size: 0.7rem; color: #94a3b8; text-transform: uppercase;">HF / Frequenz</div>
              <div style="font-size: 1.05rem; font-weight: 800; color: #22c55e;">♥ ${parsed.vitals.hr}</div>
            </div>
            <div class="vital-chip vital-chip-bp" style="background: #1e293b; padding: 8px 10px; border-radius: 6px; border-left: 3px solid #f43f5e;">
              <div style="font-size: 0.7rem; color: #94a3b8; text-transform: uppercase;">RR / MAP</div>
              <div style="font-size: 1.05rem; font-weight: 800; color: #f43f5e;">${parsed.vitals.bp}</div>
            </div>
            <div class="vital-chip vital-chip-spo2" style="background: #1e293b; padding: 8px 10px; border-radius: 6px; border-left: 3px solid #38bdf8;">
              <div style="font-size: 0.7rem; color: #94a3b8; text-transform: uppercase;">SpO₂ (Pulsoxy)</div>
              <div style="font-size: 1.05rem; font-weight: 800; color: #38bdf8;">${parsed.vitals.spo2}</div>
            </div>
            <div class="vital-chip vital-chip-etco2" style="background: #1e293b; padding: 8px 10px; border-radius: 6px; border-left: 3px solid #facc15;">
              <div style="font-size: 0.7rem; color: #94a3b8; text-transform: uppercase;">EtCO₂ (Kapno)</div>
              <div style="font-size: 1.05rem; font-weight: 800; color: #facc15;">${parsed.vitals.etco2}</div>
            </div>
            <div class="vital-chip vital-chip-temp" style="background: #1e293b; padding: 8px 10px; border-radius: 6px; border-left: 3px solid #c084fc;">
              <div style="font-size: 0.7rem; color: #94a3b8; text-transform: uppercase;">Temperatur</div>
              <div style="font-size: 1.05rem; font-weight: 800; color: #c084fc;">${parsed.vitals.temp}</div>
            </div>
          </div>
        </div>

        <!-- Prüfer-Intervention (Akute Krise / Zwischenfrage) -->
        <div style="background: rgba(239, 68, 68, 0.08); border: 1.5px solid rgba(239, 68, 68, 0.4); border-left: 5px solid #ef4444; padding: 1.1rem 1.25rem; border-radius: 8px; margin-bottom: 1.25rem;">
          <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 0.35rem;">
            <strong style="color: #ef4444; font-size: 0.95rem; display: flex; align-items: center; gap: 6px;">
              ⚠️ Prüfer-Intervention (Akute Zwischenfrage):
            </strong>
            <button type="button" id="btn-mock-speak-intervention" class="btn-card-action" style="padding: 2px 8px; font-size: 0.76rem; border-radius: var(--radius-full); background: transparent; border: 1px solid rgba(239, 68, 68, 0.4); color: #ef4444; cursor: pointer;">
              🔊 Frage vorlesen
            </button>
          </div>
          <div style="font-size: 1.05rem; line-height: 1.5; color: var(--text-primary); font-weight: 600;">
            ${renderDualLanguageText(parsed.examinerIntervention, parsed.examinerInterventionTR)}
          </div>
        </div>

        <!-- Interactive Voice Speech Answer Module (German STT) -->
        <div class="mock-speech-box" style="margin-bottom: 1.25rem;">
          <div style="display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 8px; margin-bottom: 0.65rem;">
            <div style="display: flex; align-items: center; gap: 8px;">
              <button type="button" id="btn-mock-mic" class="btn-mock-mic">
                <span>🎙️</span> <span id="btn-mock-mic-label">Antwort Sprechen (Deutsch STT)</span>
              </button>
              <span id="mock-mic-status-hint" style="font-size: 0.8rem; color: var(--text-muted);">
                Mikrofon aktivieren ve Almanca sözlü yanıtınızı verin
              </span>
            </div>
            <button type="button" id="btn-mock-clear-stt" style="background: none; border: none; font-size: 0.78rem; color: var(--text-muted); cursor: pointer;">
              Temizle ✕
            </button>
          </div>
          <div id="mock-speech-transcript" style="min-height: 52px; background: var(--bg-tertiary); border: 1px solid var(--border-color); border-radius: 8px; padding: 0.75rem; font-size: 0.92rem; line-height: 1.45; color: var(--text-primary); font-style: italic;">
            Mikrofon butonuna tıklayıp sözlü cevabınızı verdiğinizde konuşmanız buraya dökülecek ve ÄKNO rubriğine göre değerlendirilecektir...
          </div>
          <div id="mock-speech-eval-result" style="display: none; margin-top: 8px;"></div>
        </div>

        <!-- Progressive Reveal of Model Solution & Guidelines -->
        <div style="display: flex; flex-direction: column; gap: 8px; margin-bottom: 1.25rem;">
          <details style="background: var(--bg-secondary); border: 1px solid var(--border-color); border-radius: 8px; padding: 0.75rem 1rem;">
            <summary style="font-weight: 700; cursor: pointer; color: #f59e0b; display: flex; align-items: center; gap: 6px;">
              <span>⚡</span> Erste 3 Sofortmaßnahmen zur Prüfer-Intervention (İlk 3 Acil Hamle)
            </summary>
            <div style="margin-top: 0.75rem; padding-top: 0.75rem; border-top: 1px solid var(--border-color); line-height: 1.5; white-space: pre-line; font-size: 0.92rem;">
              ${renderDualLanguageText(highlightDosagesAndUnits(parsed.examinerAnswer), highlightDosagesAndUnits(parsed.examinerAnswerTR))}
            </div>
          </details>

          <details style="background: var(--bg-secondary); border: 1px solid var(--border-color); border-radius: 8px; padding: 0.75rem 1rem;">
            <summary style="font-weight: 700; cursor: pointer; color: var(--accent-color); display: flex; align-items: center; gap: 6px;">
              <span>🗣️</span> Formulierungshilfe &amp; Redemittel (Sözlü Sınav Cümle Kalıpları)
            </summary>
            <div style="margin-top: 0.75rem; padding-top: 0.75rem; border-top: 1px solid var(--border-color); line-height: 1.5; font-size: 0.92rem;">
              ${renderDualLanguageText(parsed.verbalFramework, parsed.verbalFrameworkTR)}
            </div>
          </details>

          <details style="background: var(--bg-secondary); border: 1px solid var(--border-color); border-radius: 8px; padding: 0.75rem 1rem;">
            <summary style="font-weight: 700; cursor: pointer; color: #ef4444; display: flex; align-items: center; gap: 6px;">
              <span>⚠️</span> Kritische Prüfungsfalle &amp; K.O.-Kriterium (Sınavı Kaybettiren Hata)
            </summary>
            <div style="margin-top: 0.75rem; padding-top: 0.75rem; border-top: 1px solid var(--border-color); line-height: 1.5; font-size: 0.92rem; color: #ef4444; font-weight: 500;">
              ${renderDualLanguageText(parsed.pitfalls, parsed.pitfallsTR)}
            </div>
          </details>

          <details class="mock-case-full-solution" style="background: var(--bg-secondary); border: 1px solid var(--border-color); border-radius: 8px; padding: 0.75rem 1rem;">
            <summary style="font-weight: 700; cursor: pointer; color: var(--primary); display: flex; align-items: center; gap: 6px;">
              <span>🎯</span> Vollständige DGAI Leitlinien-Musterantwort (Eksiksiz Kılavuz Çözümü)
            </summary>
            <div style="margin-top: 0.75rem; padding-top: 0.75rem; border-top: 1px solid var(--border-color); line-height: 1.55; font-size: 0.92rem;">
              ${renderDualLanguageText(highlightDosagesAndUnits(parsed.fullTextDE), highlightDosagesAndUnits(parsed.fullTextTR))}
            </div>
          </details>
        </div>
      </div>
    `;

    // --- RIGHT SIDEBAR: COCKPIT, SCRATCHPAD, SOPS & SCORING ---
    if (elMockExamSidebar) {
      elMockExamSidebar.innerHTML = `
        <!-- Examiner Profile Card -->
        ${mockExaminer ? `
        <div class="mock-examiner-profile-card">
          <div style="font-weight: 800; color: var(--primary); margin-bottom: 0.25rem; font-size: 0.95rem;">
            🏛️ ÄKNO Prüfer: ${escapeHtml(mockExaminer.name)}
          </div>
          <div style="font-size: 0.8rem; color: var(--text-muted); margin-bottom: 0.5rem;">
            📍 ${escapeHtml(mockExaminer.hospital)}
          </div>
          <div style="font-size: 0.85rem; line-height: 1.4; margin-bottom: 0.35rem;">
            <strong>🎯 Schwerpunkt:</strong> ${renderDualLanguageText(mockExaminer.focus, mockExaminer.focus_tr)}
          </div>
          <div style="font-size: 0.85rem; line-height: 1.4; color: #ef4444;">
            <strong>⚠️ K.O.-Falle:</strong> ${renderDualLanguageText(mockExaminer.trap, mockExaminer.trap_tr)}
          </div>
        </div>
        ` : ''}

        <!-- Melis'in Sınav Karalama Not Defteri -->
        <div class="mock-scratchpad-card">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.5rem;">
            <strong style="font-size: 0.88rem; color: var(--text-primary); display: flex; align-items: center; gap: 5px;">
              <span>📝</span> Sınav Karalama Notları
            </strong>
            <span style="font-size: 0.74rem; color: var(--text-muted);">Fall ${currentCaseNum} Notları</span>
          </div>
          <div style="display: flex; gap: 4px; margin-bottom: 0.5rem; flex-wrap: wrap;">
            <button type="button" class="btn-scratch-tag" data-tag="[A: Atemweg] " style="padding: 2px 7px; font-size: 0.75rem; border-radius: 4px; border: 1px solid var(--border-color); background: var(--bg-card); cursor: pointer;">+ A</button>
            <button type="button" class="btn-scratch-tag" data-tag="[B: Beatmung] " style="padding: 2px 7px; font-size: 0.75rem; border-radius: 4px; border: 1px solid var(--border-color); background: var(--bg-card); cursor: pointer;">+ B</button>
            <button type="button" class="btn-scratch-tag" data-tag="[C: Kreislauf] " style="padding: 2px 7px; font-size: 0.75rem; border-radius: 4px; border: 1px solid var(--border-color); background: var(--bg-card); cursor: pointer;">+ C</button>
            <button type="button" class="btn-scratch-tag" data-tag="[D: Drugs] " style="padding: 2px 7px; font-size: 0.75rem; border-radius: 4px; border: 1px solid var(--border-color); background: var(--bg-card); cursor: pointer;">+ D</button>
            <button type="button" class="btn-scratch-tag" data-tag="[E: Environment] " style="padding: 2px 7px; font-size: 0.75rem; border-radius: 4px; border: 1px solid var(--border-color); background: var(--bg-card); cursor: pointer;">+ E</button>
          </div>
          <textarea id="mock-scratchpad-input" class="mock-scratchpad-textarea" placeholder="Sözlü cevabınızı yapılandırmak için buraya hızlı notlar alın (örn. A: FiO2 1.0, C: Noradrenalin 10 µg bolus)...">${escapeHtml(mockCandidateNotes[mockExamEngine.currentCaseIndex] || '')}</textarea>
        </div>

        <!-- Quick Emergency SOPs Accordion -->
        <div class="mock-sop-card">
          <details>
            <summary class="mock-sop-summary">
              <span>📇 Acil SOP Hızlı Referansı</span>
              <span style="font-size: 0.75rem; color: var(--text-muted);">MH, LAST, CICO, ALS ▾</span>
            </summary>
            <div class="mock-sop-content">
              <div style="margin-bottom: 6px;"><strong>🚨 MH:</strong> Dantrolen 2,5 mg/kg i.v. alle 10 min bis max. 10 mg/kg; Trigger stop, Hyperventilation 100% O2.</div>
              <div style="margin-bottom: 6px;"><strong>💉 LAST:</strong> Lipid 20% Bolus 1,5 ml/kg über 1 min, dann 0,25 ml/kg/min; Adrenalin nur minidosiert (&le; 1 &micro;g/kg).</div>
              <div style="margin-bottom: 6px;"><strong>🌪️ CICO:</strong> FONA (Koniotomie) scalpel-bougie-tube; 100% O2, Muskelrelaxans optimieren.</div>
              <div><strong>⚡ ALS:</strong> VF/pVT 3. Schock -> Adrenalin 1 mg + Amiodaron 300 mg. Kompression 100-120/min.</div>
            </div>
          </details>
        </div>

        <!-- Examiner Scoring & Navigation -->
        <div style="background: var(--bg-secondary); border: 1.5px solid var(--border-color); border-radius: 12px; padding: 1rem; margin-top: auto;">
          <strong style="display: block; font-size: 0.9rem; margin-bottom: 0.65rem; color: var(--text-primary);">
            🗣️ Prüfungs-Benotung für Fall ${currentCaseNum}:
          </strong>
          <div class="sm2-btn-group" style="display: flex; flex-direction: column; gap: 6px; margin-bottom: 0.85rem;">
            <button class="sm2-btn hard btn-mock-grade" data-rating="1" style="justify-content: center; padding: 8px;">
              🔴 Mangelhaft (Note 5.0 - Nicht bestanden)
            </button>
            <button class="sm2-btn good btn-mock-grade" data-rating="3" style="justify-content: center; padding: 8px;">
              🟡 Befriedigend (Note 3.0 - Bestanden)
            </button>
            <button class="sm2-btn easy btn-mock-grade" data-rating="5" style="justify-content: center; padding: 8px;">
              🟢 Sehr Gut (Note 1.0 - Souverän bestanden)
            </button>
          </div>
          <div style="font-size: 0.75rem; color: var(--text-muted); text-align: center;">
            ${currentCaseNum < 4 ? `Bir sonraki vaka: Fall ${currentCaseNum + 1} von 4` : 'Son vaka: Puanlandıktan sonra sonuç raporu açılacaktır.'}
          </div>
        </div>
      `;

      // Scratchpad sync
      const elScratchInput = document.getElementById('mock-scratchpad-input');
      if (elScratchInput) {
        elScratchInput.addEventListener('input', (e) => {
          mockCandidateNotes[mockExamEngine.currentCaseIndex] = e.target.value;
        });
      }

      // Quick scratch tags
      elMockExamSidebar.querySelectorAll('.btn-scratch-tag').forEach(tagBtn => {
        tagBtn.addEventListener('click', () => {
          if (!elScratchInput) return;
          const tag = tagBtn.dataset.tag;
          elScratchInput.value += tag;
          mockCandidateNotes[mockExamEngine.currentCaseIndex] = elScratchInput.value;
          elScratchInput.focus();
        });
      });

      // Grade buttons
      const ratingBtns = elMockExamSidebar.querySelectorAll('.btn-mock-grade');
      ratingBtns.forEach(b => {
        b.addEventListener('click', (e) => {
          const rating = parseInt(e.currentTarget.dataset.rating, 10);
          mockExamEngine.recordCaseScore(mockExamEngine.currentCaseIndex, rating, 4, 4);

          if (mockExamEngine.currentCaseIndex < 3) {
            mockExamEngine.nextCase();
            renderMockExamActiveCase();
          } else {
            showMockExamSummary();
          }
        });
      });
    }

    // Audio Vorlesen Listeners
    const btnSpeakCase = document.getElementById('btn-mock-speak-case');
    if (btnSpeakCase) {
      btnSpeakCase.addEventListener('click', () => {
        speakMedicalText(parsed.stem, btnSpeakCase);
      });
    }

    const btnSpeakIntervention = document.getElementById('btn-mock-speak-intervention');
    if (btnSpeakIntervention) {
      btnSpeakIntervention.addEventListener('click', () => {
        speakMedicalText(parsed.examinerIntervention, btnSpeakIntervention);
      });
    }

    // Speech STT Listener
    const btnMic = document.getElementById('btn-mock-mic');
    const elTranscript = document.getElementById('mock-speech-transcript');
    const elEvalResult = document.getElementById('mock-speech-eval-result');
    const btnClearStt = document.getElementById('btn-mock-clear-stt');

    if (btnClearStt && elTranscript) {
      btnClearStt.addEventListener('click', () => {
        elTranscript.textContent = 'Mikrofon butonuna tıklayıp sözlü cevabınızı verdiğinizde konuşmanız buraya dökülecektir...';
        if (elEvalResult) {
          elEvalResult.style.display = 'none';
          elEvalResult.innerHTML = '';
        }
      });
    }

    if (btnMic) {
      btnMic.addEventListener('click', () => {
        const rubricPearls = [activeQ.category, parsed.clinicalContext].concat(parsed.examinerAnswer.split(' '));
        toggleMockSpeechRecognition(btnMic, elTranscript, elEvalResult, activeQ.id, rubricPearls);
      });
    }
  }

  function toggleMockSpeechRecognition(btn, resultDiv, evalDiv, qId, rubricPearls) {
    const SpeechAPI = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechAPI) {
      showToast('Spracherkennung wird in diesem Browser nicht unterstützt.', 'warning');
      return;
    }
    if (isMockRecording && mockSpeechRecognizer) {
      mockSpeechRecognizer.stop();
      return;
    }
    try {
      mockSpeechRecognizer = new SpeechAPI();
      mockSpeechRecognizer.lang = 'de-DE';
      mockSpeechRecognizer.continuous = true;
      mockSpeechRecognizer.interimResults = true;

      mockSpeechRecognizer.onstart = () => {
        isMockRecording = true;
        btn.classList.add('active');
        const lbl = document.getElementById('btn-mock-mic-label');
        if (lbl) lbl.textContent = '🛑 Aufnahme stoppen';
        if (resultDiv && resultDiv.parentElement) resultDiv.parentElement.classList.add('recording');
      };

      let finalTranscript = '';
      mockSpeechRecognizer.onresult = (event) => {
        let interim = '';
        for (let i = event.resultIndex; i < event.results.length; ++i) {
          if (event.results[i].isFinal) {
            finalTranscript += event.results[i][0].transcript + ' ';
          } else {
            interim += event.results[i][0].transcript;
          }
        }
        if (resultDiv) {
          resultDiv.textContent = finalTranscript + interim;
        }
      };

      mockSpeechRecognizer.onerror = (e) => {
        console.warn('Mock speech error:', e);
      };

      mockSpeechRecognizer.onend = () => {
        isMockRecording = false;
        btn.classList.remove('active');
        const lbl = document.getElementById('btn-mock-mic-label');
        if (lbl) lbl.textContent = '🎙️ Antwort Sprechen (Deutsch STT)';
        if (resultDiv && resultDiv.parentElement) resultDiv.parentElement.classList.remove('recording');

        if (finalTranscript.trim() && evalDiv && typeof MockExamSimulation !== 'undefined') {
          const evalRes = MockExamSimulation.evaluateCandidateAnswer(qId, finalTranscript, rubricPearls);
          evalDiv.style.display = 'block';
          evalDiv.innerHTML = `
            <div style="padding: 0.85rem; border-radius: 8px; background: ${evalRes.passed ? 'rgba(16, 185, 129, 0.12)' : 'rgba(239, 68, 68, 0.12)'}; border: 1.5px solid ${evalRes.passed ? '#10b981' : '#ef4444'};">
              <strong style="color: ${evalRes.passed ? '#10b981' : '#ef4444'}; font-size: 0.95rem;">
                ${evalRes.passed ? '✅ ÄKNO Rückmeldung: Bestanden' : '🚨 ÄKNO Rückmeldung: ' + (evalRes.koViolated ? 'K.O.-Kriterium verletzt!' : 'Nicht bestanden')}
              </strong>
              <div style="font-size: 0.85rem; margin-top: 5px; line-height: 1.45; color: var(--text-primary);">
                ${escapeHtml(evalRes.examinerFeedback || evalRes.feedback || evalRes.gradeText || '')}
              </div>
            </div>
          `;
        }
      };

      mockSpeechRecognizer.start();
    } catch (err) {
      console.error('STT Start Error:', err);
    }
  }

  function showMockExamSummary() {
    if (!mockExamEngine || !elMockExamReport) return;
    if (mockSpeechRecognizer && isMockRecording) {
      try { mockSpeechRecognizer.stop(); } catch (e) {}
    }
    const summary = mockExamEngine.finishExam();

    if (elMockExamBodyContent) elMockExamBodyContent.style.display = 'none';
    if (elMockExamSidebar) elMockExamSidebar.style.display = 'none';
    elMockExamReport.style.display = 'block';

    let scoresHtml = summary.scores.map((s, idx) => {
      if (!s) return '';
      const safeTitle = escapeHtml(String(s.title || '').substring(0, 50));
      return `<div style="display: flex; justify-content: space-between; align-items: center; padding: 0.75rem 0; border-bottom: 1px solid var(--border-color);">
        <span><strong>Fall ${idx + 1}:</strong> ${safeTitle}...</span>
        <strong style="font-size: 0.95rem;">${s.rating === 5 ? '🟢 Sehr Gut (1.0)' : (s.rating === 3 ? '🟡 Befriedigend (3.0)' : '🔴 Mangelhaft (5.0)')}</strong>
      </div>`;
    }).join('');

    elMockExamReport.innerHTML = `
      <div style="max-width: 800px; margin: 0 auto; padding: 2.5rem; background: var(--bg-card); border-radius: 16px; border: 1.5px solid var(--border-color); box-shadow: var(--shadow-md); text-align: center;">
        <span style="font-size: 3rem; display: block; margin-bottom: 0.5rem;">🏆</span>
        <h2 style="font-size: 1.75rem; font-weight: 800; margin-bottom: 0.5rem; color: var(--text-primary);">${summary.statusText}</h2>
        <div style="font-size: 1.4rem; font-weight: 800; color: var(--primary); margin-bottom: 0.5rem;">${summary.grade}</div>
        <p style="color: var(--text-secondary); margin-bottom: 1.75rem;">
          Benötigte Prüfungszeit: <strong>${Math.floor(summary.timeSpentSeconds / 60)} Min. ${summary.timeSpentSeconds % 60} Sek.</strong> (45 Minuten Gesamtrahmen)
        </p>

        <div style="text-align: left; background: var(--bg-tertiary); padding: 1.25rem 1.5rem; border-radius: 12px; margin-bottom: 2rem; border: 1px solid var(--border-color);">
          <div style="font-weight: 700; margin-bottom: 0.5rem; text-transform: uppercase; font-size: 0.8rem; color: var(--text-muted); letter-spacing: 0.05em;">
            ÄKNO DÜSSELDORF PRÜFUNGSERGEBNIS NACH DOMÄNEN:
          </div>
          ${scoresHtml}
        </div>

        <div style="display: flex; gap: 12px; justify-content: center; flex-wrap: wrap;">
          <button id="btn-mock-restart" class="btn btn-primary" style="padding: 0.85rem 1.75rem; font-size: 0.95rem; font-weight: 700; border-radius: var(--radius-full);">
            ⏱️ Neue 45-Min Prüfung starten
          </button>
          <button id="btn-mock-exit-final" class="btn btn-secondary" style="padding: 0.85rem 1.5rem; font-size: 0.95rem; font-weight: 600; border-radius: var(--radius-full);">
            Sınavdan Çık &amp; Ana Sayfaya Dön
          </button>
        </div>
      </div>
    `;

    const btnRestart = document.getElementById('btn-mock-restart');
    if (btnRestart) {
      btnRestart.addEventListener('click', () => {
        if (mockExamEngine) {
          mockCandidateNotes = ['', '', '', ''];
          isMockPaused = false;
          if (elBtnMockPause) {
            elBtnMockPause.textContent = '⏸️';
            elBtnMockPause.title = 'Prüfung pausieren';
          }
          if (elMockTimerDisplay) elMockTimerDisplay.style.opacity = '1';
          mockExamEngine.startNewExam();
          renderMockExamActiveCase();
        }
      });
    }

    const btnExit = document.getElementById('btn-mock-exit-final');
    if (btnExit) {
      btnExit.addEventListener('click', () => {
        if (mockExamEngine) mockExamEngine.stopTimer();
        if (mockSpeechRecognizer && isMockRecording) {
          try { mockSpeechRecognizer.stop(); } catch (e) {}
        }
        closeModal(elMockExamModal);
      });
    }
  }

  // Pause / Resume handler
  if (elBtnMockPause) {
    elBtnMockPause.addEventListener('click', () => {
      if (!mockExamEngine) return;
      isMockPaused = !isMockPaused;
      if (isMockPaused) {
        mockExamEngine.stopTimer();
        elBtnMockPause.textContent = '▶️';
        elBtnMockPause.title = 'Prüfung fortsetzen';
        if (elMockTimerDisplay) elMockTimerDisplay.style.opacity = '0.4';
      } else {
        mockExamEngine.startTimer();
        elBtnMockPause.textContent = '⏸️';
        elBtnMockPause.title = 'Prüfung pausieren';
        if (elMockTimerDisplay) elMockTimerDisplay.style.opacity = '1';
      }
    });
  }

  if (elMockExamTrigger && elMockExamModal) {
    elMockExamTrigger.addEventListener('click', () => {
      elMockExamModal.classList.add('active');
      mockCandidateNotes = ['', '', '', ''];
      isMockPaused = false;
      if (elMockTimerDisplay) elMockTimerDisplay.style.opacity = '1';
      if (elBtnMockPause) {
        elBtnMockPause.textContent = '⏸️';
        elBtnMockPause.title = 'Prüfung pausieren';
      }
      if (mockExamEngine) {
        mockExamEngine.onTickCallback = (secs, formatted) => {
          if (elMockTimerDisplay) {
            elMockTimerDisplay.textContent = formatted;
            if (secs < 300) {
              elMockTimerDisplay.className = 'hud-timer hud-timer-clock danger';
            } else if (secs < 600) {
              elMockTimerDisplay.className = 'hud-timer hud-timer-clock warning';
            } else {
              elMockTimerDisplay.className = 'hud-timer hud-timer-clock';
            }
          }
        };

        mockExamEngine.onFinishCallback = () => {
          showMockExamSummary();
        };

        mockExamEngine.startNewExam();
        renderMockExamActiveCase();
      }
    });
  }

  if (elMockExamClose && elMockExamModal) {
    elMockExamClose.addEventListener('click', () => {
      closeModal(elMockExamModal);
      if (mockExamEngine) mockExamEngine.stopTimer();
      if (mockSpeechRecognizer && isMockRecording) {
        try { mockSpeechRecognizer.stop(); } catch (e) {}
      }
    });
  }

  // --- Diagnostic Image Lightbox & Zoom Engine ---
  function initImageLightbox() {
    let lightboxModal = document.getElementById('image-lightbox-modal');
    let lightboxCloseTimer = null;
    if (!lightboxModal) {
      lightboxModal = document.createElement('div');
      lightboxModal.id = 'image-lightbox-modal';
      lightboxModal.className = 'modal-backdrop';
      lightboxModal.style.display = 'none';
      lightboxModal.innerHTML = `
        <div class="modal-card" style="max-width: 95vw; max-height: 95vh; background: rgba(0,0,0,0.95); border: 1px solid var(--border-color); display: flex; flex-direction: column; align-items: center; justify-content: center; position: relative; padding: 1.5rem;">
          <button class="modal-close" id="lightbox-close" aria-label="Schließen" style="position: absolute; top: 12px; right: 16px; color: #fff; font-size: 1.8rem; cursor: pointer; background: transparent; border: none; z-index: 10;">&times;</button>
          <img id="lightbox-img" src="" alt="Befund-Vergrößerung" style="max-width: 100%; max-height: 80vh; object-fit: contain; border-radius: 8px; box-shadow: 0 8px 32px rgba(0,0,0,0.6);" />
          <div id="lightbox-caption" style="color: #e2e8f0; margin-top: 12px; font-size: 0.95rem; text-align: center; font-weight: 500;"></div>
        </div>
      `;
      document.body.appendChild(lightboxModal);

      const closeLightbox = () => {
        lightboxModal.classList.remove('active');
        if (lightboxCloseTimer) clearTimeout(lightboxCloseTimer);
        lightboxCloseTimer = setTimeout(() => {
          lightboxModal.style.display = 'none';
        }, 250);
      };

      const closeBtn = document.getElementById('lightbox-close');
      if (closeBtn) {
        closeBtn.addEventListener('click', closeLightbox);
      }
      lightboxModal.addEventListener('click', (e) => {
        if (e.target === lightboxModal) closeLightbox();
      });
    }

    document.addEventListener('click', (e) => {
      if (e.target && e.target.classList.contains('question-image')) {
        const imgSrc = e.target.getAttribute('src') || '';
        if (!imgSrc) return;
        if (lightboxCloseTimer) {
          clearTimeout(lightboxCloseTimer);
          lightboxCloseTimer = null;
        }
        const imgAlt = e.target.alt || 'Klinischer Befund';
        const lightboxImg = document.getElementById('lightbox-img');
        const lightboxCaption = document.getElementById('lightbox-caption');

        if (lightboxImg) lightboxImg.src = imgSrc;
        if (lightboxCaption) lightboxCaption.textContent = imgAlt;
        lightboxModal.style.display = 'flex';
        setTimeout(() => lightboxModal.classList.add('active'), 10);
      }
    });
  }

  // --- Clean Overall Turkish Translation HUD (Box-Level Only, No Sentence Popups) ---
  function initHoverTranslationHUD() {
    // Touch tap support: tap on any translatable box to toggle inline translation preview
    document.addEventListener('click', (e) => {
      const box = e.target.closest('.translatable-box');
      if (box && !e.target.closest('button, input, select, textarea, kbd, a')) {
        const preview = box.querySelector('.hover-tr-preview');
        if (preview) {
          preview.classList.toggle('force-visible');
        }
      }
    });
  }

  // --- Senior UI/UX Progressive Disclosure & Modern Interaction Engine ---
  function updateActivePathSummary() {
    const elSummary = document.getElementById('active-path-summary');
    if (!elSummary) return;
    let stageLabel = 'Stufe 1: Top-50';
    if (state.filterMode === 'stage_2') stageLabel = 'Stufe 2: Vertiefung';
    else if (state.filterMode === 'stage_1') stageLabel = 'Stufe 1: Top-50';
    else if (state.filterMode === 'dus_examiners') stageLabel = '🏛️ ÄKNO Düsseldorf';
    else if (state.filterMode === 'sm2_due') stageLabel = '🧠 Spaced Repetition';
    else if (state.filterMode === 'smart_session') stageLabel = '🎯 Smart Session';
    else if (state.categoryFilter && state.categoryFilter !== 'all') stageLabel = state.categoryFilter;

    let modeLabel = 'Fallbasiert';
    if (state.studyMode === 'flashcard') modeLabel = 'Blitz-Karteikarten';
    else if (state.studyMode === 'guideline') modeLabel = 'Leitlinien-Modus';
    else if (state.studyMode === 'simulation') modeLabel = 'Prüfer-Simulation';

    elSummary.textContent = `📚 ${stageLabel}`;
  }

  function switchRubricTab(tabName) {
    const tabs = [
      { name: 'solution', btnId: 'rubric-tab-btn-solution', paneId: 'rubric-pane-solution' },
      { name: 'pitfalls', btnId: 'rubric-tab-btn-pitfalls', paneId: 'rubric-pane-pitfalls' },
      { name: 'framework', btnId: 'rubric-tab-btn-framework', paneId: 'rubric-pane-framework' }
    ];
    tabs.forEach(t => {
      const btn = document.getElementById(t.btnId);
      const pane = document.getElementById(t.paneId);
      const isActive = (t.name === tabName);
      if (btn) {
        btn.classList.toggle('active', isActive);
        btn.setAttribute('aria-selected', isActive ? 'true' : 'false');
      }
      if (pane) {
        pane.style.display = isActive ? 'block' : 'none';
        pane.classList.toggle('active', isActive);
      }
    });
  }

  function updateThumbBarNextLabel() {
    const tbNext = document.getElementById('tb-next');
    if (!tbNext) return;
    const iconSpan = tbNext.querySelector('span');
    const labelSmall = tbNext.querySelector('small');
    if (!labelSmall) return;

    const isVisible = (el) => !!(el && el.style.display !== 'none' && (el.offsetParent !== null || el.style.display === 'flex' || el.style.display === 'block' || el.style.display === 'inline-flex'));
    const rubric = document.getElementById('high-impact-rubric');
    const btnMcqReveal = document.getElementById('btn-reveal-mcq-options');
    const optContainer = document.getElementById('options-container');
    const btnCheck = document.getElementById('btn-check');
    const curQ = filteredQuestions && filteredQuestions[state.currentIndex];
    const isSubmitted = !!(curQ && state.answers[curQ.id] && state.answers[curQ.id].submitted);

    if (isVisible(rubric)) {
      if (iconSpan) iconSpan.textContent = '⏭️';
      labelSmall.textContent = 'Nächste →';
      return;
    }
    if (isVisible(btnMcqReveal)) {
      if (iconSpan) iconSpan.textContent = '💡';
      labelSmall.textContent = 'Aussagen zeigen';
      return;
    }
    if (isVisible(optContainer) && isVisible(btnCheck) && !isSubmitted) {
      if (iconSpan) iconSpan.textContent = '✅';
      labelSmall.textContent = 'Auswerten';
      return;
    }
    const adv2 = document.getElementById('btn-advance-to-step2');
    const bar1 = document.getElementById('step1-transition-bar');
    if (adv2 && isVisible(bar1)) {
      if (iconSpan) iconSpan.textContent = '📊';
      labelSmall.textContent = 'Schritt 2 →';
      return;
    }
    const adv3 = document.getElementById('btn-advance-to-step3');
    const bar2 = document.getElementById('step2-transition-bar');
    if (adv3 && isVisible(bar2)) {
      if (iconSpan) iconSpan.textContent = '👨‍⚕️';
      labelSmall.textContent = 'Schritt 3 →';
      return;
    }
    const adv4 = document.getElementById('btn-advance-to-step4');
    const bar3 = document.getElementById('step3-transition-bar');
    if (adv4 && isVisible(bar3)) {
      if (iconSpan) iconSpan.textContent = '💡';
      labelSmall.textContent = 'Lösung zeigen';
      return;
    }
    if (iconSpan) iconSpan.textContent = '💡';
    labelSmall.textContent = 'Lösung / Weiter →';
  }

  function initSeniorUXEnhancements() {
    // 1. Hero Onboarding & Focus Bar
    const elBtnHeroStart = document.getElementById('btn-hero-start-session');
    const elBtnToggleOnboarding = document.getElementById('btn-toggle-onboarding-guide');
    const elBtnDismissOnboarding = document.getElementById('btn-dismiss-onboarding');
    const elOnboardingGuide = document.getElementById('onboarding-guide-strip');
    const elHeroCard = document.getElementById('hero-focus-card');

    if (elOnboardingGuide) {
      elOnboardingGuide.style.display = '';
      if (localStorage.getItem('facharzt_onboarding_dismissed') === 'true') {
        elOnboardingGuide.open = false;
      }
    }

    if (elBtnHeroStart) {
      elBtnHeroStart.addEventListener('click', () => {
        const hasProgress = Object.keys(state.answers || {}).length > 0;
        if (!hasProgress && elBtnSmartSession && (!state.filterMode || state.filterMode === 'all')) {
          elBtnSmartSession.click();
        }
        if (elOnboardingGuide) elOnboardingGuide.open = false;
        const elCard = document.getElementById('main-quiz-card');
        if (elCard) {
          elCard.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      });
    }

    const elOnboardingModal = document.getElementById('onboarding-modal');
    const elBtnCloseOnboardingModal = document.getElementById('btn-close-onboarding-modal');
    const elBtnOnboardingGotIt = document.getElementById('btn-onboarding-modal-got-it');

    if (elBtnToggleOnboarding) {
      elBtnToggleOnboarding.addEventListener('click', () => {
        if (elOnboardingModal) {
          elOnboardingModal.classList.add('active');
        } else if (elOnboardingGuide) {
          if (elHeroCard) elHeroCard.classList.remove('compact-mode');
          elOnboardingGuide.style.display = '';
          if (elOnboardingGuide.tagName && elOnboardingGuide.tagName.toLowerCase() === 'details') {
            elOnboardingGuide.open = !elOnboardingGuide.open;
          }
        }
      });
    }

    if (elBtnCloseOnboardingModal && elOnboardingModal) {
      elBtnCloseOnboardingModal.addEventListener('click', () => {
        elOnboardingModal.classList.remove('active');
      });
    }

    if (elBtnOnboardingGotIt && elOnboardingModal) {
      elBtnOnboardingGotIt.addEventListener('click', () => {
        elOnboardingModal.classList.remove('active');
      });
    }

    if (elOnboardingModal) {
      elOnboardingModal.addEventListener('click', (e) => {
        if (e.target === elOnboardingModal) {
          elOnboardingModal.classList.remove('active');
        }
      });
    }

    if (elBtnDismissOnboarding && elOnboardingGuide) {
      elBtnDismissOnboarding.addEventListener('click', (e) => {
        if (e && e.stopPropagation) e.stopPropagation();
        if (elOnboardingGuide.tagName && elOnboardingGuide.tagName.toLowerCase() === 'details') {
          elOnboardingGuide.open = false;
        }
        elOnboardingGuide.style.display = '';
        localStorage.setItem('facharzt_onboarding_dismissed', 'true');
      });
    }

    // Mobile Thumb Bar (iPhone ergonomics)
    const clickIfExists = (id) => { const b = document.getElementById(id); if (b) b.click(); return b; };
    const tbListen = document.getElementById('tb-listen');
    const tbHint = document.getElementById('tb-hint');
    const tbMic = document.getElementById('tb-mic');
    const tbNext = document.getElementById('tb-next');
    if (tbListen) tbListen.addEventListener('click', () => {
      const stopBtn = document.getElementById('btn-audio-stop');
      if (stopBtn && stopBtn.offsetParent !== null) stopBtn.click(); else clickIfExists('btn-audio-speak');
    });
    if (tbHint) tbHint.addEventListener('click', () => {
      clickIfExists('btn-toggle-spickzettel');
      const spickzettelBox = document.getElementById('vorab-spickzettel-box');
      if (spickzettelBox) {
        spickzettelBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    });
    if (tbMic) tbMic.addEventListener('click', () => {
      stopMedicalSpeech();
      if ('speechSynthesis' in window && window.speechSynthesis.speaking) {
        window.speechSynthesis.cancel();
      }
      clickIfExists('btn-toggle-mic');
    });
    if (tbNext) tbNext.addEventListener('click', () => {
      // 1. If rubric is already revealed, advance to next question
      const rubric = document.getElementById('high-impact-rubric');
      if (rubric && rubric.offsetParent !== null) {
        clickIfExists('btn-next');
        return;
      }

      // 2. If MCQ options are collapsed behind Prüfer-Zwischenfrage, reveal them first
      const btnMcqReveal = document.getElementById('btn-reveal-mcq-options');
      if (btnMcqReveal && btnMcqReveal.offsetParent !== null) {
        btnMcqReveal.click();
        return;
      }

      // 3. If MCQ options container is visible and unsubmitted, evaluate MCQ choices
      const optContainer = document.getElementById('options-container');
      const btnCheck = document.getElementById('btn-check');
      const curQ = filteredQuestions && filteredQuestions[state.currentIndex];
      const isSubmitted = !!(curQ && state.answers[curQ.id] && state.answers[curQ.id].submitted);
      if (optContainer && optContainer.offsetParent !== null && btnCheck && btnCheck.offsetParent !== null && !btnCheck.disabled && !isSubmitted) {
        btnCheck.click();
        return;
      }

      // 4. Progressive step advancement (Step 1 -> 2 -> 3 -> 4)
      const adv = ['btn-advance-to-step2', 'btn-advance-to-step3', 'btn-advance-to-step4']
        .map(id => document.getElementById(id)).find(b => b && b.offsetParent !== null);
      if (adv) {
        adv.click();
        return;
      }

      // 5. Reveal rubric if still hidden
      const rev = document.getElementById('btn-reveal');
      if (rev && rev.offsetParent !== null) {
        rev.click();
        return;
      }

      // 6. Fallback: advance to next question
      clickIfExists('btn-next');
    });

    // 2. Filter Drawer & Active Path Summary
    const elBtnToggleFilters = document.getElementById('btn-toggle-filters');
    const elFilterDrawer = document.getElementById('filter-drawer');
    const elToolbarClean = document.getElementById('toolbar-clean');
    const elBtnQuickBga = document.getElementById('btn-quick-bga');

    function toggleFilterDrawer(forceState = null) {
      if (!elBtnToggleFilters) return;
      const targetEl = elToolbarClean || elFilterDrawer;
      if (!targetEl) return;
      const isClosed = (targetEl.style.display === 'none' || !targetEl.style.display);
      const shouldOpen = (forceState !== null) ? forceState : isClosed;
      if (elToolbarClean) elToolbarClean.style.display = shouldOpen ? 'block' : 'none';
      if (elFilterDrawer) elFilterDrawer.style.display = shouldOpen ? 'flex' : 'none';
      elBtnToggleFilters.setAttribute('aria-expanded', shouldOpen ? 'true' : 'false');

      const elText = elBtnToggleFilters.querySelector('.filter-btn-text') || elBtnToggleFilters.querySelector('span:not(.filter-count-badge):not(.filter-chevron)');
      const elChevron = elBtnToggleFilters.querySelector('.filter-chevron');
      if (elText) {
        elText.innerHTML = shouldOpen ? '🔍 Filter &amp; Lernpfad schließen' : '🔍 Filter &amp; Lernpfad anpassen';
      }
      if (elChevron) {
        elChevron.textContent = shouldOpen ? '▴' : '▾';
      }
      elBtnToggleFilters.classList.toggle('is-open', shouldOpen);
    }

    if (elBtnToggleFilters) {
      elBtnToggleFilters.addEventListener('click', (e) => {
        e.preventDefault();
        toggleFilterDrawer();
      });
    }

    if (elBtnQuickBga) {
      elBtnQuickBga.addEventListener('click', (e) => {
        e.preventDefault();
        const elBgaModal = document.getElementById('bga-trainer-modal');
        if (elBgaModal) {
          elBgaModal.classList.add('active');
          const elSelect = document.getElementById('bga-case-select');
          if (typeof renderBGACase === 'function' && elSelect) {
            renderBGACase(elSelect.value);
          }
        }
      });
    }

    // 3. Compact Examiner Profile Trigger & Redefluss Pill
    const elExaminerPillTrigger = document.getElementById('examiner-pill-trigger');
    if (elExaminerPillTrigger) {
      elExaminerPillTrigger.addEventListener('click', () => {
        if (typeof toggleSimExaminerDrawer === 'function') {
          toggleSimExaminerDrawer();
        }
      });
      elExaminerPillTrigger.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          if (typeof toggleSimExaminerDrawer === 'function') {
            toggleSimExaminerDrawer();
          }
        }
      });
    }

    const elBtnToggleRedeflussPill = document.getElementById('btn-toggle-redefluss-pill');
    const elRedeflussBody1 = document.getElementById('redefluss-body-step1');
    const elRedeflussChip1 = document.getElementById('redefluss-chip-step1');
    if (elBtnToggleRedeflussPill) {
      elBtnToggleRedeflussPill.addEventListener('click', () => {
        const target = elRedeflussChip1 || elRedeflussBody1;
        if (!target) return;
        const isHidden = (target.style.display === 'none');
        if (elRedeflussChip1) elRedeflussChip1.style.display = isHidden ? 'block' : 'none';
        if (elRedeflussBody1) elRedeflussBody1.style.display = isHidden ? 'block' : 'none';
        const hdr1 = document.getElementById('btn-toggle-redefluss-step1');
        if (hdr1) {
          hdr1.setAttribute('aria-expanded', isHidden ? 'true' : 'false');
          const caret = hdr1.querySelector('.chip-caret');
          if (caret) caret.textContent = isHidden ? '▴' : '▾';
        }
        elBtnToggleRedeflussPill.classList.toggle('active', isHidden);
      });
    }

    // 4. Progressive Step Advance Buttons (1 -> 2 -> 3 -> 4) & Stepper Node Click Navigation
    const elBtnAdv2 = document.getElementById('btn-advance-to-step2');
    const elBtnAdv3 = document.getElementById('btn-advance-to-step3');
    const elBtnAdv4 = document.getElementById('btn-advance-to-step4');
    const elBar1 = document.getElementById('step1-transition-bar');
    const elBar2 = document.getElementById('step2-transition-bar');
    const elBar3 = document.getElementById('step3-transition-bar');

    if (elBtnAdv2) {
      elBtnAdv2.addEventListener('click', () => {
        toggleStep2(true);
        if (elBar1) elBar1.style.display = 'none';
        if (elBar2) elBar2.style.display = 'flex';
        updateThumbBarNextLabel();
        const elVitals = document.getElementById('step2-container');
        if (elVitals) elVitals.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      });
    }

    if (elBtnAdv3) {
      elBtnAdv3.addEventListener('click', () => {
        toggleStep3(true);
        if (elBar2) elBar2.style.display = 'none';
        if (elBar3) elBar3.style.display = 'flex';
        updateThumbBarNextLabel();
        const elIntervention = document.getElementById('step3-container');
        if (elIntervention) elIntervention.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      });
    }

    if (elBtnAdv4) {
      elBtnAdv4.addEventListener('click', () => {
        if (elBar3) elBar3.style.display = 'none';
        if (typeof revealAnswer === 'function') {
          revealAnswer();
        } else {
          const elRevealBtn = document.getElementById('btn-reveal');
          if (elRevealBtn) elRevealBtn.click();
        }
        switchRubricTab('solution');
        updateThumbBarNextLabel();
        const elRubric = document.getElementById('high-impact-rubric');
        if (elRubric) elRubric.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      });
    }

    // Wire Stepper Nodes (#step-node-1..4) for direct step navigation
    const wireStepNode = (nodeId, actionFn) => {
      const elNode = document.getElementById(nodeId);
      if (!elNode) return;
      elNode.addEventListener('click', actionFn);
      elNode.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          actionFn();
        }
      });
    };

    wireStepNode('step-node-1', () => {
      const elStep1 = document.getElementById('step1-container');
      if (elStep1) elStep1.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });

    wireStepNode('step-node-2', () => {
      toggleStep2(true);
      if (elBar1) elBar1.style.display = 'none';
      const isStep3AlreadyOpen = elPanelExaminer && elPanelExaminer.style.display !== 'none';
      if (elBar2 && !isStep3AlreadyOpen) elBar2.style.display = 'flex';
      updateThumbBarNextLabel();
      const elVitals = document.getElementById('step2-container');
      if (elVitals) elVitals.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });

    wireStepNode('step-node-3', () => {
      const isStep2AlreadyOpen = elPanelVitals && elPanelVitals.style.display !== 'none';
      if (!isStep2AlreadyOpen) toggleStep2(true);
      toggleStep3(true);
      if (elBar1) elBar1.style.display = 'none';
      if (elBar2) elBar2.style.display = 'none';
      const isRubricAlreadyOpen = elHighImpactRubric && elHighImpactRubric.style.display !== 'none';
      if (elBar3 && !isRubricAlreadyOpen) elBar3.style.display = 'flex';
      updateThumbBarNextLabel();
      const elIntervention = document.getElementById('step3-container');
      if (elIntervention) elIntervention.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });

    wireStepNode('step-node-4', () => {
      if (elBar1) elBar1.style.display = 'none';
      if (elBar2) elBar2.style.display = 'none';
      if (elBar3) elBar3.style.display = 'none';
      if (typeof revealAnswer === 'function') {
        revealAnswer();
      } else {
        const elRevealBtn = document.getElementById('btn-reveal');
        if (elRevealBtn) elRevealBtn.click();
      }
      switchRubricTab('solution');
      updateThumbBarNextLabel();
      const elRubric = document.getElementById('high-impact-rubric');
      if (elRubric) elRubric.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });

    // Hide mobile thumb bar during Auth or when any modal backdrop is active (scoped observer)
    function syncThumbBarModalVisibility() {
      const elBar = document.getElementById('mobile-thumb-bar');
      if (!elBar) return;
      const isAuthOpen = elAuthModal && elAuthModal.style.display !== 'none';
      const isAnyModalActive = !!document.querySelector('.modal-backdrop.active');
      elBar.classList.toggle('is-hidden-modal', isAuthOpen || isAnyModalActive);
    }
    const modalObserver = new MutationObserver(syncThumbBarModalVisibility);
    const modalTargets = [elAuthModal, ...document.querySelectorAll('.modal-backdrop')].filter(Boolean);
    modalTargets.forEach(target => {
      modalObserver.observe(target, { attributes: true, attributeFilter: ['class', 'style'] });
    });
    syncThumbBarModalVisibility();
    updateThumbBarNextLabel();

    // 5. Compact Media Bar Handlers
    const elBtnToggleKeyboard = document.getElementById('btn-toggle-keyboard-mode');
    if (elBtnToggleKeyboard && elSpeechTranscriptBox) {
      elBtnToggleKeyboard.addEventListener('click', () => {
        const isHidden = (elSpeechTranscriptBox.style.display === 'none' || !elSpeechTranscriptBox.style.display);
        elSpeechTranscriptBox.style.display = isHidden ? 'block' : 'none';
        if (isHidden && elSpeechTranscriptInput) {
          elSpeechTranscriptInput.focus();
        }
      });
    }

    const elBtnAudioSettings = document.getElementById('btn-audio-settings-icon');
    if (elBtnAudioSettings) {
      elBtnAudioSettings.addEventListener('click', () => {
        if (typeof runMicrophoneDiagnostics === 'function') {
          runMicrophoneDiagnostics();
        }
      });
    }

    // 6. Rubric Tabs Wiring
    const elTabSol = document.getElementById('rubric-tab-btn-solution');
    const elTabPit = document.getElementById('rubric-tab-btn-pitfalls');
    const elTabFra = document.getElementById('rubric-tab-btn-framework');
    if (elTabSol) elTabSol.addEventListener('click', () => switchRubricTab('solution'));
    if (elTabPit) elTabPit.addEventListener('click', () => switchRubricTab('pitfalls'));
    if (elTabFra) elTabFra.addEventListener('click', () => switchRubricTab('framework'));

    updateActivePathSummary();
  }

  // =========================================================================
  // 🎧 Facharztprüfung 20-Minuten Audio-Podcast Hub Controller
  // =========================================================================
  function initPodcastHub() {
    const elModal = document.getElementById('podcast-modal');
    const elClose = document.getElementById('podcast-modal-close');
    const elTriggerDropdown = document.getElementById('podcast-trigger');
    const elTriggerHub = document.getElementById('btn-podcast-hub');

    if (!elModal) return;

    let podcastAudio = null;
    let activeEpisodeIdx = -1;
    let currentSpeed = 1.15;
    let isDraggingSlider = false;
    let pendingSeekSec = null;
    const episodes = (typeof window.PODCAST_MANIFEST !== 'undefined') ? window.PODCAST_MANIFEST : [];
    const questionMap = new Map((typeof EXAM_QUESTIONS !== 'undefined' ? EXAM_QUESTIONS : []).map(q => [q.id, q]));

    const elTabsBar = document.getElementById('podcast-tabs-bar');
    const elTitle = document.getElementById('podcast-ep-title');
    const elDesc = document.getElementById('podcast-ep-desc');
    const elBadge = document.getElementById('podcast-ep-badge');
    const elDur = document.getElementById('podcast-ep-duration');
    const elPlayBtn = document.getElementById('podcast-btn-play-pause');
    const elSkipBack = document.getElementById('podcast-btn-skip-back');
    const elSkipFwd = document.getElementById('podcast-btn-skip-fwd');
    const elSpeedBtn = document.getElementById('podcast-speed-btn');
    const elTimeCur = document.getElementById('podcast-time-cur');
    const elTimeDur = document.getElementById('podcast-time-dur');
    const elSlider = document.getElementById('podcast-scrub-slider');
    const elChaptersList = document.getElementById('podcast-chapters-list');
    const elChaptersCount = document.getElementById('podcast-chapters-count');

    function getCaseDisplayLabel(caseId) {
      const q = questionMap.get(caseId);
      if (!q) return caseId;
      const cat = q.category || '';
      const raw = (q.oral_question_de || q.question_de || q.stem_de || '').replace(/\s+/g, ' ').trim();
      const snippet = raw.length > 58 ? raw.slice(0, 56) + '…' : raw;
      return cat ? `${cat} — ${snippet}` : (snippet || caseId);
    }

    function openPodcastModal(epIdx = 0) {
      elModal.style.display = 'flex';
      elModal.classList.add('active');
      if (activeEpisodeIdx === -1) {
        loadEpisode(epIdx);
      }
    }

    function closePodcastModal() {
      elModal.classList.remove('active');
      elModal.style.display = 'none';
      if (podcastAudio && !podcastAudio.paused) {
        podcastAudio.pause();
        if (elPlayBtn) elPlayBtn.textContent = '▶️';
      }
    }

    if (elTriggerDropdown) elTriggerDropdown.addEventListener('click', () => openPodcastModal(0));
    if (elTriggerHub) elTriggerHub.addEventListener('click', () => openPodcastModal(0));
    if (elClose) elClose.addEventListener('click', closePodcastModal);

    elModal.addEventListener('click', (e) => {
      if (e.target === elModal) closePodcastModal();
    });

    function formatTime(sec) {
      if (!sec || isNaN(sec)) return '0:00';
      const m = Math.floor(sec / 60);
      const s = Math.floor(sec % 60);
      return `${m}:${s.toString().padStart(2, '0')}`;
    }

    function loadEpisode(idx) {
      if (!episodes[idx]) return;
      activeEpisodeIdx = idx;
      const ep = episodes[idx];

      if (elTitle) elTitle.textContent = ep.title;
      if (elDesc) elDesc.textContent = ep.description;
      if (elBadge) elBadge.textContent = ep.category || 'ÄKNO';
      if (elDur) elDur.textContent = ep.durationFormatted;

      if (elTabsBar) {
        elTabsBar.querySelectorAll('.podcast-tab-btn').forEach(btn => {
          btn.classList.toggle('active', parseInt(btn.getAttribute('data-episode-idx'), 10) === idx);
        });
      }

      if (elChaptersList) {
        elChaptersList.innerHTML = '';
        if (elChaptersCount) elChaptersCount.textContent = `${ep.chapters.length} Fälle`;

        ep.chapters.forEach(ch => {
          const item = document.createElement('button');
          item.type = 'button';
          item.className = 'podcast-chapter-item';
          item.setAttribute('data-start-sec', ch.startSec);
          const titleSpan = document.createElement('span');
          titleSpan.className = 'podcast-chapter-title';
          titleSpan.textContent = `Fall ${ch.number}: ${getCaseDisplayLabel(ch.caseId)}`;
          const timeSpan = document.createElement('span');
          timeSpan.className = 'podcast-chapter-time';
          timeSpan.textContent = ch.formattedTime;
          item.appendChild(titleSpan);
          item.appendChild(timeSpan);
          item.addEventListener('click', () => {
            stopMedicalSpeech();
            seekTo(ch.startSec);
            if (podcastAudio && podcastAudio.paused) {
              podcastAudio.play().then(() => {
                podcastAudio.playbackRate = currentSpeed;
                if (elPlayBtn) elPlayBtn.textContent = '⏸️';
              }).catch(() => {
                showToast('⚠️ Podcast-Audiodatei konnte nicht gestartet werden.', 'warning', 3000);
              });
            }
          });
          elChaptersList.appendChild(item);
        });
      }

      if (!podcastAudio) {
        podcastAudio = new Audio();
        podcastAudio.addEventListener('loadedmetadata', () => {
          podcastAudio.playbackRate = currentSpeed;
          if (pendingSeekSec !== null) {
            podcastAudio.currentTime = Math.max(0, Math.min(pendingSeekSec, podcastAudio.duration || 9999));
            pendingSeekSec = null;
          }
        });
        podcastAudio.addEventListener('play', () => {
          podcastAudio.playbackRate = currentSpeed;
        });
        podcastAudio.addEventListener('timeupdate', updateProgress);
        podcastAudio.addEventListener('ended', () => {
          if (elPlayBtn) elPlayBtn.textContent = '▶️';
        });
      }
      pendingSeekSec = null;
      podcastAudio.src = ep.filePath;
      podcastAudio.playbackRate = currentSpeed;
      if (elPlayBtn) elPlayBtn.textContent = '▶️';
      if (elTimeCur) elTimeCur.textContent = '0:00';
      if (elTimeDur) elTimeDur.textContent = formatTime(ep.durationSec || 0);
      if (elSlider) {
        elSlider.value = 0;
        elSlider.max = ep.durationSec || 100;
      }

      if ('mediaSession' in navigator && typeof MediaMetadata !== 'undefined') {
        try {
          navigator.mediaSession.metadata = new MediaMetadata({
            title: ep.title,
            artist: 'Facharztprüfung Anästhesiologie (ÄKNO)',
            album: ep.category || 'Audio-Podcast'
          });
          navigator.mediaSession.setActionHandler('play', () => elPlayBtn && podcastAudio.paused && elPlayBtn.click());
          navigator.mediaSession.setActionHandler('pause', () => elPlayBtn && !podcastAudio.paused && elPlayBtn.click());
          navigator.mediaSession.setActionHandler('seekbackward', () => seekTo((podcastAudio.currentTime || 0) - 15));
          navigator.mediaSession.setActionHandler('seekforward', () => seekTo((podcastAudio.currentTime || 0) + 15));
        } catch (e) {}
      }
    }

    function updateProgress() {
      if (!podcastAudio) return;
      const cur = podcastAudio.currentTime;
      const dur = podcastAudio.duration || (episodes[activeEpisodeIdx]?.durationSec || 1);
      if (elTimeCur) elTimeCur.textContent = formatTime(cur);
      if (elSlider && !isDraggingSlider) {
        elSlider.value = cur;
        elSlider.max = dur;
      }

      if (elChaptersList) {
        const ep = episodes[activeEpisodeIdx];
        if (ep && ep.chapters) {
          let activeChIdx = -1;
          for (let i = 0; i < ep.chapters.length; i++) {
            if (cur >= ep.chapters[i].startSec) activeChIdx = i;
            else break;
          }
          elChaptersList.querySelectorAll('.podcast-chapter-item').forEach((item, i) => {
            item.classList.toggle('active', i === activeChIdx);
          });
        }
      }
    }

    function seekTo(sec) {
      if (!podcastAudio) return;
      if (podcastAudio.readyState >= 1) {
        podcastAudio.currentTime = Math.max(0, Math.min(sec, podcastAudio.duration || 9999));
      } else {
        pendingSeekSec = sec;
      }
    }

    if (elSlider) {
      elSlider.addEventListener('input', (e) => {
        isDraggingSlider = true;
        if (elTimeCur) elTimeCur.textContent = formatTime(parseFloat(e.target.value));
      });
      elSlider.addEventListener('change', (e) => {
        isDraggingSlider = false;
        seekTo(parseFloat(e.target.value));
      });
    }

    if (elPlayBtn) {
      elPlayBtn.addEventListener('click', () => {
        if (!podcastAudio) return;
        if (podcastAudio.paused) {
          stopMedicalSpeech();
          podcastAudio.play().then(() => {
            podcastAudio.playbackRate = currentSpeed;
            elPlayBtn.textContent = '⏸️';
          }).catch(() => {
            showToast('⚠️ Podcast-Wiedergabe fehlgeschlagen.', 'warning', 3000);
          });
        } else {
          podcastAudio.pause();
          elPlayBtn.textContent = '▶️';
        }
      });
    }

    if (elSkipBack) {
      elSkipBack.addEventListener('click', () => {
        if (podcastAudio) seekTo(podcastAudio.currentTime - 15);
      });
    }

    if (elSkipFwd) {
      elSkipFwd.addEventListener('click', () => {
        if (podcastAudio) seekTo(podcastAudio.currentTime + 15);
      });
    }

    if (elSpeedBtn) {
      const speeds = [1.0, 1.15, 1.25, 1.5, 2.0];
      elSpeedBtn.addEventListener('click', () => {
        let idx = speeds.indexOf(currentSpeed);
        idx = (idx + 1) % speeds.length;
        currentSpeed = speeds[idx];
        elSpeedBtn.textContent = `${currentSpeed}x`;
        if (podcastAudio) podcastAudio.playbackRate = currentSpeed;
      });
    }

    if (elTabsBar) {
      const tabTopics = ['Notfall-SOPs', 'Intensiv & Sepsis', 'Hochrisiko'];
      elTabsBar.querySelectorAll('.podcast-tab-btn').forEach(btn => {
        const epIdx = parseInt(btn.getAttribute('data-episode-idx'), 10);
        const ep = episodes[epIdx];
        const subSpan = btn.querySelector('span');
        if (subSpan && ep) {
          const minCount = Math.round((ep.durationSec || 0) / 60);
          const topic = tabTopics[epIdx] || ep.category || '';
          subSpan.textContent = minCount > 0 ? `${topic} · ${minCount} dk` : topic;
        }
        btn.addEventListener('click', () => {
          loadEpisode(epIdx);
        });
      });
    }
  }

  // Initializing App
  if ('speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
  initCategoryDropdown();
  initImageLightbox();
  initHoverTranslationHUD();
  initBgaTrainer();
  initPodcastHub();
  initSeniorUXEnhancements();
  if (state.viewMode) applyViewMode(state.viewMode, false);
  updateAnalytics();
  renderCurrentQuestion();
  refreshAudioDevicesList();
});


