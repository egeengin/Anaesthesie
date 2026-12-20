/**
 * FACHARZTPRÜFUNG ANÄSTHESIOLOGIE & KLINIKALLTAG — KLINIK-HUB DATASETS
 * Tailored for Dr. Melis (St. Antonius-Hospital Eschweiler / ÄKNO Düsseldorf, NRW)
 * 1. PREMED_MEDICATIONS (34 entries: DGAI S1 2024, ESAIC 2024, GLP-1/SGLT2, cardio, neuro)
 * 2. AEKNO_SOZIALMEDIZIN_DATA (Sozialversicherung, GdB/Pflege/AU/EMR, Medizinrecht, 2 Gutachten)
 * 3. KLINIK_REDEMITTEL (30 practical hospital phrases across 6 categories)
 * 4. TR_DE_DRUGS_AND_PERFUSORS (30 TR->DE drug comparisons & 50 ml OR/ICU perfusor standards)
 * 5. MELIS_GEM_CONFIG (Ready-to-use Gemini Gem system prompt & metadata)
 */

(function (global) {
  'use strict';

  const PREMED_MEDICATIONS = [
    // --- DOAK (4) ---
    {
      id: 'apixaban',
      group: 'doak',
      groupLabelDE: 'DOAK',
      groupLabelTR: 'DOAK',
      nameDE: 'Apixaban',
      brandsDE: 'Eliquis',
      trEquiv: 'Eliquis (Apiksaban)',
      classDE: 'Direkter Faktor-Xa-Inhibitor',
      classTR: 'Direkt Faktör Xa İnhibitörü',
      opPauseDE: 'Niedriges Blutungsrisiko: 24 h (2 Dosen) · Hohes Blutungsrisiko: 48 h vor OP pausieren (CrCl beachten).',
      opPauseTR: 'Düşük kanama riski: 24 saat (2 doz) · Yüksek kanama riski: 48 saat önce kesilir (CrCl kontrol et).',
      neuraxialBeforeDE: 'Prophylaxe (2×2,5 mg): 26–30 h · Therapie (2×5 mg): 48–72 h (bei Niereninsuffizienz ggf. Anti-Xa-Spiegel).',
      neuraxialBeforeTR: 'Profilaksi (2×2,5 mg): 26–30 saat · Terapötik (2×5 mg): 48–72 saat (BY varsa Anti-Xa düzeyi bak).',
      neuraxialAfterDE: 'Nach Punktion / Katheterentfernung: 6 h (bei traumatischer Punktion 24 h).',
      neuraxialAfterTR: 'Ponksiyon / kateter çekimi sonrası: 6 saat (travmatikse 24 saat).',
      emergencyDE: 'Kein breit verfügbares Standard-Antidot im Regel-OP (Andexanet alfa nur bei lebensbedrohlicher Blutung/SOP) -> PPSB 25–50 IE/kg i.v. + TXA 1 g i.v.',
      emergencyTR: 'Rutin ameliyathanede yaygın antidot yok (hayati kanamada Andeksanet alfa / SOP) -> PPSB 25–50 IU/kg i.v. + TXA 1 g i.v.',
      koNoteDE: 'Kein Bridging mit NMH bei DOAK! Bei Akut-OP Vollnarkose statt SPA/EDA.',
      koNoteTR: 'DOAK kullananlarda NMH ile köprüleme (bridging) YAPILMAZ! Acil vakada SPA/EDA yerine genel anestezi.',
      guideline: 'DGAI S1-Leitlinie (2024) · AWMF 001-005'
    },
    {
      id: 'rivaroxaban',
      group: 'doak',
      groupLabelDE: 'DOAK',
      groupLabelTR: 'DOAK',
      nameDE: 'Rivaroxaban',
      brandsDE: 'Xarelto',
      trEquiv: 'Xarelto (Rivaroksaban)',
      classDE: 'Direkter Faktor-Xa-Inhibitor',
      classTR: 'Direkt Faktör Xa İnhibitörü',
      opPauseDE: 'Niedriges Risiko: 24 h · Hohes Risiko: 48 h (CrCl 15–30 ml/min: länger pausieren, Anti-Xa prüfen).',
      opPauseTR: 'Düşük risk: 24 saat · Yüksek risk: 48 saat (CrCl 15–30 ml/dk: daha uzun kes, Anti-Xa ölç).',
      neuraxialBeforeDE: 'Prophylaxe (10 mg/d): 22–26 h · Therapie (15–20 mg/d): 48–72 h (bei CrCl 30–50 ml/min länger).',
      neuraxialBeforeTR: 'Profilaksi (10 mg/gün): 22–26 saat · Terapötik (15–20 mg/gün): 48–72 saat (CrCl 30–50 ise daha uzun).',
      neuraxialAfterDE: 'Nach Punktion / Katheterentfernung: 4–6 h (bei Therapie oft 6–24 h nach Blutungsrisiko).',
      neuraxialAfterTR: 'Ponksiyon / kateter çekimi sonrası: 4–6 saat (terapötik dozda kanama riskine göre 6–24 saat).',
      emergencyDE: 'Bei schwerer Blutung: PPSB 25–50 IE/kg i.v. + TXA 1 g i.v. (ggf. Andexanet alfa gemäß Haus-SOP).',
      emergencyTR: 'Ağır kanamada: PPSB 25–50 IU/kg i.v. + TXA 1 g i.v. (gerekirse hastane SOP uyarınca Andeksanet alfa).',
      koNoteDE: 'Standard-INR und aPTT schließen einen relevanten Rivaroxaban-Spiegel NICHT zuverlässig aus.',
      koNoteTR: 'Normal INR ve aPTT değerleri Rivaroksaban etkisini güvenli şekilde dışlamaz.',
      guideline: 'DGAI S1-Leitlinie (2024) · AWMF 001-005'
    },
    {
      id: 'edoxaban',
      group: 'doak',
      groupLabelDE: 'DOAK',
      groupLabelTR: 'DOAK',
      nameDE: 'Edoxaban',
      brandsDE: 'Lixiana',
      trEquiv: 'Lixiana (Edoksaban)',
      classDE: 'Direkter Faktor-Xa-Inhibitor',
      classTR: 'Direkt Faktör Xa İnhibitörü',
      opPauseDE: 'Niedriges Risiko: 24 h · Hohes Risiko: 48 h vor OP pausieren.',
      opPauseTR: 'Düşük risk: 24 saat · Yüksek risk: ameliyattan 48 saat önce kesilir.',
      neuraxialBeforeDE: 'Therapie (30–60 mg/d): 48–72 h vor Punktion/Katheterzug (CrCl beachten; ggf. spezifischer Anti-Xa-Spiegel).',
      neuraxialBeforeTR: 'Terapötik (30–60 mg/gün): ponksiyon/kateter çekimi öncesi 48–72 saat (CrCl ve gerekirse Anti-Xa).',
      neuraxialAfterDE: 'Nach Punktion / Katheterentfernung: 6 h (bei traumatischer Punktion verlängern).',
      neuraxialAfterTR: 'Ponksiyon / kateter çekimi sonrası: 6 saat (travmatik ponksiyonda uzatılır).',
      emergencyDE: 'PPSB 25–50 IE/kg i.v. + TXA 1 g i.v.; Aktivkohle falls letzte Einnahme < 2–4 h.',
      emergencyTR: 'PPSB 25–50 IU/kg i.v. + TXA 1 g i.v.; son alım < 2–4 saat ise aktif kömür düşünülür.',
      koNoteDE: 'Bei liegendem PDK keine therapeutische Edoxaban-Gabe!',
      koNoteTR: 'PDK takılıyken terapötik Edoksaban kesinlikle verilmez!',
      guideline: 'DGAI S1-Leitlinie (2024) · AWMF 001-005'
    },
    {
      id: 'dabigatran',
      group: 'doak',
      groupLabelDE: 'DOAK',
      groupLabelTR: 'DOAK',
      nameDE: 'Dabigatran',
      brandsDE: 'Pradaxa',
      trEquiv: 'Pradaxa (Dabigatran)',
      classDE: 'Direkter Thrombin-Inhibitor (Faktor IIa, ~80% renal)',
      classTR: 'Direkt Trombin İnhibitörü (Faktör IIa, ~%80 böbrek atılımlı)',
      opPauseDE: 'Niedriges Risiko: CrCl ≥ 80: 24 h · 50–79: 36 h · 30–49: 48 h. Hohes Risiko: ≥ 80: 48 h · 50–79: 72 h · 30–49: 96 h.',
      opPauseTR: 'Düşük risk: CrCl ≥ 80: 24 saat · 50–79: 36 saat · 30–49: 48 saat. Yüksek risk: 48 / 72 / 96 saat.',
      neuraxialBeforeDE: 'Therapie: CrCl ≥ 80: 72 h · 50–79: 96 h · CrCl < 50: mind. 120 h / Kontraindikation (Prophylaxe: 48–72 h).',
      neuraxialBeforeTR: 'Terapötik: CrCl ≥ 80: 72 saat · 50–79: 96 saat · CrCl < 50: en az 120 saat / kontrendike (Profilaksi: 48–72 saat).',
      neuraxialAfterDE: 'Nach Punktion / Katheterentfernung: 6 h.',
      neuraxialAfterTR: 'Ponksiyon / kateter çekimi sonrası: 6 saat.',
      emergencyDE: 'Spezifisches Antidot: Idarucizumab (Praxbind) 5 g i.v. (2 × 2,5 g als Bolus/Kurzinfusion)!',
      emergencyTR: 'Spesifik antidot: İdarucizumab (Praxbind) 5 g i.v. (2 × 2,5 g bolus/kısa infüzyon)!',
      koNoteDE: 'Starke Nierenabhängigkeit: Ohne aktuelle Kreatinin-Clearance (CrCl) KEIN rückenmarksnahes Verfahren!',
      koNoteTR: 'Böbrek fonksiyonuna aşırı bağımlı: güncel CrCl görülmeden asla SPA/EDA yapılmaz!',
      guideline: 'DGAI S1-Leitlinie (2024) · AWMF 001-005'
    },

    // --- VKA (2) ---
    {
      id: 'phenprocoumon',
      group: 'vka',
      groupLabelDE: 'VKA',
      groupLabelTR: 'VKA (Kumadin)',
      nameDE: 'Phenprocoumon',
      brandsDE: 'Marcumar, Falithrom',
      trEquiv: 'Türkiye’de nadirdir (Varfarin benzeri ama çok uzun yarı ömürlü ~160 saat!)',
      classDE: 'Vitamin-K-Antagonist (HWZ ~6–7 Tage)',
      classTR: 'Vitamin K Antagonisti (yarı ömür ~6–7 gün)',
      opPauseDE: '7–10 Tage vor elektiver OP absetzen; Bridging mit NMH/UFH nur bei hohem Thromboembolierisiko (mechanische Klappe, frische LAE/TVT).',
      opPauseTR: 'Elektif ameliyattan 7–10 gün önce kesilir; NMH/UFH köprüleme sadece yüksek tromboz riskinde (mekanik kapak, yeni DVT/PE).',
      neuraxialBeforeDE: 'INR zwingend < 1,4 (bei Katheterziehung ebenfalls INR < 1,4!).',
      neuraxialBeforeTR: 'INR mutlaka < 1,4 olmalıdır (kateter çekilirken de INR < 1,4!).',
      neuraxialAfterDE: 'Nach Punktion / Katheterentfernung: sofortige Gabe möglich, solange noch keine relevante INR-Erhöhung; engmaschige Kontrolle.',
      neuraxialAfterTR: 'Ponksiyon / kateter çekimi sonrası başlanabilir; INR yükselene kadar takip edilir.',
      emergencyDE: 'Akut-OP / Blutung: PPSB 20–40 IE/kg i.v. (sofortige Wirkung!) + Vitamin K 10 mg i.v. langsam (Wirkung erst nach 6–24 h).',
      emergencyTR: 'Acil ameliyat / kanama: PPSB 20–40 IU/kg i.v. (anında etki!) + Vitamin K 10 mg i.v. yavaş (etki 6–24 saatte).',
      koNoteDE: 'Achtung TR→DE: Marcumar wirkt viel länger als Coumadin/Warfarin! Nicht nur Vitamin K im Notfall geben.',
      koNoteTR: 'TR→DE dikkat: Marcumar Warfarinden çok daha uzun etkilidir! Acilde tek başına Vitamin K yetmez, PPSB verilir.',
      guideline: 'DGAI S1 (2024) · BÄK Querschnitts-Leitlinien'
    },
    {
      id: 'warfarin',
      group: 'vka',
      groupLabelDE: 'VKA',
      groupLabelTR: 'VKA (Kumadin)',
      nameDE: 'Warfarin',
      brandsDE: 'Coumadin',
      trEquiv: 'Coumadin (Varfarin)',
      classDE: 'Vitamin-K-Antagonist (HWZ ~36–42 h)',
      classTR: 'Vitamin K Antagonisti (yarı ömür ~36–42 saat)',
      opPauseDE: 'Ca. 5 Tage vor elektiver OP absetzen; Ziel-INR < 1,5 (bei hohem Blutungsrisiko/Neurochirurgie strenger).',
      opPauseTR: 'Elektif ameliyattan ~5 gün önce kesilir; hedef INR < 1,5.',
      neuraxialBeforeDE: 'INR zwingend < 1,4 (auch vor Katheterentfernung).',
      neuraxialBeforeTR: 'INR mutlaka < 1,4 (kateter çekiminden önce de!).',
      neuraxialAfterDE: 'Nach Punktion / Katheterentfernung: Gabe möglich nach sicherer Hämostase.',
      neuraxialAfterTR: 'Hemostaz sağlandıktan sonra ponksiyon/kateter çekimi ardından başlanabilir.',
      emergencyDE: 'PPSB 20–40 IE/kg i.v. + Vitamin K 5–10 mg i.v. langsam.',
      emergencyTR: 'PPSB 20–40 IU/kg i.v. + Vitamin K 5–10 mg i.v. yavaş.',
      koNoteDE: 'Aktuellen INR am OP-Tag dokumentieren; bei liegendem PDK keine therapeutische Re-Aufsättigung.',
      koNoteTR: 'Ameliyat günü güncel INR belgelenmeli; PDK varken terapötik yükleme yapılmaz.',
      guideline: 'DGAI S1-Leitlinie (2024) · AWMF 001-005'
    },

    // --- Heparine & Fondaparinux (5) ---
    {
      id: 'nmh_proph',
      group: 'heparin',
      groupLabelDE: 'Heparin',
      groupLabelTR: 'Heparin',
      nameDE: 'NMH prophylaktisch',
      brandsDE: 'Clexane 40 mg, Innohep, Fragmin',
      trEquiv: 'Clexane / Oksapar 40 mg (Düşük Molekül Ağırlıklı Heparin)',
      classDE: 'Niedermolekulares Heparin (Prophylaxedosis)',
      classTR: 'DMAH (Profilaksi dozu)',
      opPauseDE: 'Am Vorabend (12 h vor OP) letzte Dosis; bei normaler Nierenfunktion für die meisten Eingriffe ausreichend.',
      opPauseTR: 'Ameliyattan bir önceki akşam (12 saat önce) son doz.',
      neuraxialBeforeDE: 'Mind. 12 h vor Punktion oder Katheterentfernung (bei CrCl < 30 ml/min: 24 h!).',
      neuraxialBeforeTR: 'Ponksiyon veya kateter çekimi öncesi en az 12 saat (CrCl < 30 ml/dk ise 24 saat!).',
      neuraxialAfterDE: '4 h nach Punktion oder Katheterentfernung.',
      neuraxialAfterTR: 'Ponksiyon veya kateter çekimi sonrası 4 saat.',
      emergencyDE: 'Protamin neutralisiert Anti-Xa von NMH nur partiell (~60 %); bei schwerer Blutung Protamin + ggf. supportive Therapie.',
      emergencyTR: 'Protamin DMAH’ın Anti-Xa etkisini sadece kısmen (~%60) nötralize eder.',
      koNoteDE: 'Klassiker in der Prüfung: Enoxaparin 40 mg -> 12 h vorher / 4 h nachher (auch beim Katheterzug!).',
      koNoteTR: 'Sınav klasiği: Enoksaparin 40 mg -> 12 saat önce / 4 saat sonra (kateter çekerken de geçerli!).',
      guideline: 'DGAI S1-Leitlinie (2024) · AWMF 001-005'
    },
    {
      id: 'nmh_ther',
      group: 'heparin',
      groupLabelDE: 'Heparin',
      groupLabelTR: 'Heparin',
      nameDE: 'NMH therapeutisch',
      brandsDE: 'Clexane 1 mg/kg (2×/d), Innohep 175 IE/kg',
      trEquiv: 'Clexane terapötik doz (1 mg/kg 2×1)',
      classDE: 'Niedermolekulares Heparin (Vollantikoagulation)',
      classTR: 'DMAH (Terapötik antikoagülasyon)',
      opPauseDE: 'Letzte Gabe mind. 24 h vor elektiver OP (bei hoher Einmaldosis / CrCl < 30 ml/min ggf. Umstellung auf UFH).',
      opPauseTR: 'Elektif ameliyattan en az 24 saat önce son doz (CrCl < 30 ise UFH’ye geç).',
      neuraxialBeforeDE: 'Mind. 24 h vor Punktion/Katheterentfernung (bei Niereninsuffizienz ggf. Anti-Xa messen).',
      neuraxialBeforeTR: 'Ponksiyon/kateter çekimi öncesi en az 24 saat (BY varsa Anti-Xa kontrolü).',
      neuraxialAfterDE: '4–6 h nach Punktion / Katheterentfernung (bei traumatischer Punktion 24 h).',
      neuraxialAfterTR: 'Ponksiyon/kateter çekimi sonrası 4–6 saat (travmatikse 24 saat).',
      emergencyDE: 'Protamin (1 mg je 1 mg Enoxaparin wenn < 8 h, nur Teilwirkung ~60 %).',
      emergencyTR: 'Protamin (son doz < 8 saat ise 1 mg Enoksaparin başına 1 mg, kısmi etki ~%60).',
      koNoteDE: 'Bei liegendem PDK KEINE therapeutische NMH-Dosis fortführen!',
      koNoteTR: 'PDK takılıyken terapötik doz DMAH devam ettirilmez!',
      guideline: 'DGAI S1-Leitlinie (2024) · AWMF 001-005'
    },
    {
      id: 'ufh_proph',
      group: 'heparin',
      groupLabelDE: 'Heparin',
      groupLabelTR: 'Heparin',
      nameDE: 'UFH prophylaktisch',
      brandsDE: 'Heparin-Natrium ≤ 15.000 IE/d s.c.',
      trEquiv: 'Standart Heparin (düşük doz s.c. ≤ 15.000 IU/gün)',
      classDE: 'Unfraktioniertes Heparin (Prophylaxe)',
      classTR: 'Fraksiyone Olmayan Heparin (Profilaksi)',
      opPauseDE: '4 h Pause vor Eingriff in der Regel ausreichend; HIT-II-Screening beachten (> 5 Tage Therapie: Thrombozyten kontrollieren!).',
      opPauseTR: 'İşlem öncesi genelde 4 saat ara yeterli; > 5 günde HIT-II için trombosit takibi!',
      neuraxialBeforeDE: '4 h vor Punktion / Katheterentfernung.',
      neuraxialBeforeTR: 'Ponksiyon / kateter çekimi öncesi 4 saat.',
      neuraxialAfterDE: '1 h nach Punktion / Katheterentfernung.',
      neuraxialAfterTR: 'Ponksiyon / kateter çekimi sonrası 1 saat.',
      emergencyDE: 'Protamin 1.000 IE je 1.000 IE wirksames Heparin (vollständige Antagonisierung).',
      emergencyTR: 'Protamin (tam antagonizasyon: 1.000 IU Heparine 1.000 IU Protamin).',
      koNoteDE: 'Bei Thrombozytenabfall > 50 % ab Tag 5–10 immer an HIT II denken (sofort stoppen, Argatroban/Danaparoid).',
      koNoteTR: '5–10. günlerde trombosit > %50 düşerse HIT II düşün (hemen kes, Argatroban/Danaparoid).',
      guideline: 'DGAI S1-Leitlinie (2024) · AWMF 001-005'
    },
    {
      id: 'ufh_ther',
      group: 'heparin',
      groupLabelDE: 'Heparin',
      groupLabelTR: 'Heparin',
      nameDE: 'UFH therapeutisch (Perfusor)',
      brandsDE: 'Heparin i.v. (Ziel-aPTT 50–70 s)',
      trEquiv: 'Standart Heparin i.v. infüzyon',
      classDE: 'Unfraktioniertes Heparin (therapeutisch i.v.)',
      classTR: 'Fraksiyone Olmayan Heparin (terapötik i.v.)',
      opPauseDE: 'Perfusor 4–6 h vor OP stoppen und aPTT/ACT normalisiert dokumentieren.',
      opPauseTR: 'Ameliyattan 4–6 saat önce perfüzörü durdur; aPTT/ACT normalleşmesini belgele.',
      neuraxialBeforeDE: '4–6 h vor Punktion / Katheterzug + normale aPTT/Thrombozyten!',
      neuraxialBeforeTR: 'Ponksiyon / kateter çekimi öncesi 4–6 saat + normal aPTT/trombosit!',
      neuraxialAfterDE: '1 h nach Punktion / Katheterzug (bei blutiger Punktion mind. 4–6 h bzw. nach Klinik-SOP).',
      neuraxialAfterTR: 'Ponksiyon / kateter çekimi sonrası 1 saat (kanamalıysa 4–6 saat / SOP).',
      emergencyDE: 'Protamin i.v. (je nach Zeit seit Stopp: 1 mg/100 IE, langsam spritzen wg. Hypotonie/Anaphylaxie).',
      emergencyTR: 'Protamin i.v. (durdurma süresine göre 1 mg/100 IU, yavaş uygula — hipotansiyon/anafilaksi riski!).',
      koNoteDE: 'Standard-Bridging bei schwerer Niereninsuffizienz (CrCl < 30 ml/min) oder ECMO/HLM.',
      koNoteTR: 'Ağır böbrek yetmezliğinde (CrCl < 30) veya ECMO/KPB’de standart seçim.',
      guideline: 'DGAI S1-Leitlinie (2024) · AWMF 001-005'
    },
    {
      id: 'fondaparinux',
      group: 'heparin',
      groupLabelDE: 'Heparin',
      groupLabelTR: 'Heparin / Xa',
      nameDE: 'Fondaparinux',
      brandsDE: 'Arixtra 2,5 mg s.c.',
      trEquiv: 'Arixtra (Fondaparinuks)',
      classDE: 'Selektiver indirekter Faktor-Xa-Inhibitor (lange HWZ 17–21 h)',
      classTR: 'Selektif indirekt Faktör Xa İnhibitörü (uzun yarı ömür 17–21 saat)',
      opPauseDE: 'Prophylaxe 2,5 mg: 36–42 h vor OP pausieren (CrCl < 50 ml/min stark verlängert!).',
      opPauseTR: '2,5 mg profilakside 36–42 saat önce kes (CrCl < 50 ml/dk’da çok uzar!).',
      neuraxialBeforeDE: '36–42 h vor Punktion / Katheterentfernung (bei CrCl < 50 ml/min bzw. therapeutischer Dosis: Kontraindikation / stark vermeiden).',
      neuraxialBeforeTR: 'Ponksiyon / kateter çekimi öncesi 36–42 saat (CrCl < 50 veya terapötik dozda kontrendike/kaçın).',
      neuraxialAfterDE: '6–12 h nach Punktion / Katheterentfernung.',
      neuraxialAfterTR: 'Ponksiyon / kateter çekimi sonrası 6–12 saat.',
      emergencyDE: 'Kein Protamin-Effekt! Bei schwerer Blutung rFVIIa als Ultima Ratio (Rücksprache Hämostaseologie).',
      emergencyTR: 'Protamin ETKİSİZDİR! Ağır kanamada son çare rFVIIa (hematoloji konsültasyonu).',
      koNoteDE: 'Gute Alternative bei HIT II, aber extrem lange Pause vor SPA/EDA nötig.',
      koNoteTR: 'HIT II’de iyi bir alternatif, ancak SPA/EDA öncesi çok uzun bekleme süresi gerekir.',
      guideline: 'DGAI S1-Leitlinie (2024) · AWMF 001-005'
    },

    // --- Thrombozytenaggregationshemmer (4) ---
    {
      id: 'ass',
      group: 'antiplatelet',
      groupLabelDE: 'TAH / Antiagregan',
      groupLabelTR: 'Antiagregan',
      nameDE: 'ASS (Acetylsalicylsäure)',
      brandsDE: 'Aspirin 100, Godamed',
      trEquiv: 'Coraspin / Ecopirin 100 mg (ASA)',
      classDE: 'Irreversibler COX-1-Inhibitor',
      classTR: 'İrreversibl COX-1 İnhibitörü',
      opPauseDE: 'Sekundärprophylaxe (Stent, KHK, Apoplex): WEITERGEBEN! Pause (5–7 d) nur bei Primärprophylaxe oder geschlossenem Kompartiment (Neurochirurgie, Hinterkammer Auge).',
      opPauseTR: 'Sekonder profilakside (stent, KAH, inme): DEVAM! Sadece primer profilaksi veya beyin/arka göz cerrahisinde kesilir (5–7 gün).',
      neuraxialBeforeDE: '0 h (Monotherapie ≤ 100 mg/d ist KEINE Kontraindikation für SPA/EDA!).',
      neuraxialBeforeTR: '0 saat (≤ 100 mg/gün monoterapi SPA/EDA için kontrendikasyon DEĞİLDİR!).',
      neuraxialAfterDE: 'Keine Einschränkung bei Monotherapie; Kombination mit NMH/DOAK erhöht Blutungsrisiko!',
      neuraxialAfterTR: 'Monoterapide kısıtlama yok; NMH/DOAK ile kombineyken kanama riski artar!',
      emergencyDE: 'Bei vitaler Blutung/Neurochirurgie: Desmopressin (DDAVP 0,3 µg/kg i.v.) + ggf. Thrombozytenkonzentrat.',
      emergencyTR: 'Hayati kanamada/beyin cerrahisinde: Desmopressin (DDAVP 0,3 µg/kg i.v.) + gerekirse trombosit süspansiyonu.',
      koNoteDE: 'Absetzen von ASS bei frischem Koronarstent ist ein tödlicher K.O.-Fehler (Stentthrombose!).',
      koNoteTR: 'Yeni koroner stentte ASA’yı kesmek ölümcül K.O. hatadır (stent trombozu!).',
      guideline: 'DGAI S1 (2024) · ESC Non-Cardiac Surgery 2022'
    },
    {
      id: 'clopidogrel',
      group: 'antiplatelet',
      groupLabelDE: 'TAH / Antiagregan',
      groupLabelTR: 'Antiagregan',
      nameDE: 'Clopidogrel',
      brandsDE: 'Plavix, Iscover',
      trEquiv: 'Plavix / Karum (Klopidogrel)',
      classDE: 'P2Y12-Inhibitor (irreversibel)',
      classTR: 'P2Y12 İnhibitörü (irreversibl)',
      opPauseDE: 'Elektive OP (sofern kardiologisch erlaubt!): 5–7 Tage vorher pausieren. Bei dualer TAH (DAPT) immer Kardiologie einbeziehen!',
      opPauseTR: 'Elektif (kardiyoloji onaylarsa!): 5–7 gün önce kes. İkili antiagregan (DAPT) varsa mutlaka kardiyolojiye sor!',
      neuraxialBeforeDE: '7 Tage vor Punktion / Katheterentfernung.',
      neuraxialBeforeTR: 'Ponksiyon / kateter çekimi öncesi 7 gün.',
      neuraxialAfterDE: 'Nach Punktion/Katheterentfernung: ohne Loading-Dose sofort möglich (SOP prüfen).',
      neuraxialAfterTR: 'Ponksiyon/kateter çekimi sonrası: yükleme dozu olmadan başlanabilir (SOP kontrol).',
      emergencyDE: 'Bei vitaler OP/Blutung unter Clopidogrel: Vollnarkose, TXA 1 g i.v., ggf. Thrombozytenkonzentrat.',
      emergencyTR: 'Acil operasyonda: genel anestezi, TXA 1 g i.v., gerekirse trombosit süspansiyonu.',
      koNoteDE: 'Frischer DES-Stent: Elektive OP verschieben! Niemals eigenmächtig DAPT stoppen.',
      koNoteTR: 'Yeni DES stentte elektif vakayı ertele! Tek başına DAPT kesme.',
      guideline: 'DGAI S1 (2024) · ESC Non-Cardiac Surgery 2022'
    },
    {
      id: 'prasugrel',
      group: 'antiplatelet',
      groupLabelDE: 'TAH / Antiagregan',
      groupLabelTR: 'Antiagregan',
      nameDE: 'Prasugrel',
      brandsDE: 'Efient',
      trEquiv: 'Effient (Prasugrel)',
      classDE: 'Potenter irreversibler P2Y12-Inhibitor',
      classTR: 'Güçlü irreversibl P2Y12 İnhibitörü',
      opPauseDE: 'Elektive OP: 7 Tage vorher pausieren (nach Rücksprache Kardiologie!).',
      opPauseTR: 'Elektif ameliyattan 7 gün önce kes (kardiyoloji onayı ile!).',
      neuraxialBeforeDE: '7–10 Tage vor Punktion / Katheterentfernung.',
      neuraxialBeforeTR: 'Ponksiyon / kateter çekimi öncesi 7–10 gün.',
      neuraxialAfterDE: '6 h nach Punktion / Katheterentfernung.',
      neuraxialAfterTR: 'Ponksiyon / kateter çekimi sonrası 6 saat.',
      emergencyDE: 'Stark erhöhtes Blutungsrisiko: Vollnarkose, TXA, ggf. 2 Thrombozytenkonzentrate.',
      emergencyTR: 'Yüksek kanama riski: genel anestezi, TXA, gerekirse 2 ünite trombosit süspansiyonu.',
      koNoteDE: 'Längste Pause aller P2Y12-Blocker vor rückenmarksnahen Verfahren (7–10 Tage)!',
      koNoteTR: 'SPA/EDA öncesi en uzun bekleme süresi olan P2Y12 blokeri (7–10 gün)!',
      guideline: 'DGAI S1-Leitlinie (2024) · AWMF 001-005'
    },
    {
      id: 'ticagrelor',
      group: 'antiplatelet',
      groupLabelDE: 'TAH / Antiagregan',
      groupLabelTR: 'Antiagregan',
      nameDE: 'Ticagrelor',
      brandsDE: 'Brilique',
      trEquiv: 'Brilinta (Tikagrelor)',
      classDE: 'Reversibler direkter P2Y12-Inhibitor',
      classTR: 'Reversibl direkt P2Y12 İnhibitörü',
      opPauseDE: 'Elektive OP: 3–5 Tage vorher pausieren (ESC: 3–5 d, Rücksprache Kardiologie!).',
      opPauseTR: 'Elektif ameliyattan 3–5 gün önce kes (kardiyoloji ile!).',
      neuraxialBeforeDE: '5–7 Tage vor Punktion / Katheterentfernung.',
      neuraxialBeforeTR: 'Ponksiyon / kateter çekimi öncesi 5–7 gün.',
      neuraxialAfterDE: '6 h nach Punktion / Katheterentfernung.',
      neuraxialAfterTR: 'Ponksiyon / kateter çekimi sonrası 6 saat.',
      emergencyDE: 'Achtung: Transfundierte Thrombozyten werden vom freien Wirkstoff ebenfalls gehemmt! TXA + Hämostaseologie.',
      emergencyTR: 'Dikkat: Transfüze edilen trombositler de serbest ilaç tarafından inhibe edilir! TXA + hematoloji.',
      koNoteDE: 'Wird oft nach ACS eingesetzt — Blutungsrisiko trotz kürzerer HWZ hoch.',
      koNoteTR: 'AKS sonrası sık kullanılır — kısa yarı ömre rağmen kanama riski yüksektir.',
      guideline: 'DGAI S1 (2024) · ESC 2022'
    },

    // --- Stoffwechsel / Diabetes / GLP-1 / SGLT2 (6) ---
    {
      id: 'semaglutid',
      group: 'metabolic',
      groupLabelDE: 'Metabolik / GLP-1',
      groupLabelTR: 'Metabolik / GLP-1',
      nameDE: 'Semaglutid (wöchentlich)',
      brandsDE: 'Ozempic, Wegovy (oral: Rybelsus täglich)',
      trEquiv: 'Ozempic / Wegovy (Semaglutid)',
      classDE: 'GLP-1-Rezeptoragonist (Gastroparese!)',
      classTR: 'GLP-1 Reseptör Agonisti (gastroparezi riski!)',
      opPauseDE: 'Wöchentlich s.c.: 1 Dosis auslassen (7 Tage vor OP). Oral täglich (Rybelsus): am OP-Tag pausieren.',
      opPauseTR: 'Haftalık s.c.: 1 doz atlanır (7 gün önce). Günlük oral: ameliyat günü kesilir.',
      neuraxialBeforeDE: 'Kein Blutungsrisiko — aber Achtung Aspirationsrisiko bei evtl. Konversion zur ITN!',
      neuraxialBeforeTR: 'Kanama riski yok — ancak genel anesteziye dönüş ihtimaline karşı aspirasyon riski!',
      neuraxialAfterDE: 'Keine Einschränkung.',
      neuraxialAfterTR: 'Kısıtlama yok.',
      emergencyDE: 'Fehlende Pause / GI-Symptome: Magen-POCUS (Perlas 0–2) + konsequente RSI ohne Zwischenbeatmung!',
      emergencyTR: 'Yetersiz ara / GIS semptomu: Mide USG (POCUS) + ara ventilasyonsuz kesin RSI!',
      koNoteDE: '6 h Nüchternheit reichen unter Ozempic/Wegovy NICHT sicher aus (stille Aspiration)!',
      koNoteTR: 'Ozempic/Wegovy altında 6 saat açlık dolu mideyi DIŞLAMAZ (aspirasyon riski)!',
      guideline: 'ESAIC / DGAI Consensus GLP-1 (2024)'
    },
    {
      id: 'tirzepatid',
      group: 'metabolic',
      groupLabelDE: 'Metabolik / GLP-1',
      groupLabelTR: 'Metabolik / GLP-1',
      nameDE: 'Tirzepatid (wöchentlich)',
      brandsDE: 'Mounjaro',
      trEquiv: 'Mounjaro (Tirzepatid)',
      classDE: 'Dualer GIP-/GLP-1-Rezeptoragonist',
      classTR: 'İkili GIP/GLP-1 Reseptör Agonisti',
      opPauseDE: '7 Tage vor elektiver OP pausieren (bei GI-Beschwerden ggf. länger / klare Flüssigkeiten 24 h vorher).',
      opPauseTR: 'Elektif ameliyattan 7 gün önce kesilir (GIS şikayeti varsa 24 saat berrak sıvı diyeti).',
      neuraxialBeforeDE: 'Kein Blutungsrisiko; Regionalanästhesie sogar vorteilhaft zur Aspirationsvermeidung.',
      neuraxialBeforeTR: 'Kanama riski yok; aspirasyondan kaçınmak için rejyonal anestezi avantajlıdır.',
      neuraxialAfterDE: 'Keine Einschränkung.',
      neuraxialAfterTR: 'Kısıtlama yok.',
      emergencyDE: 'Magen-POCUS + RSI mit Videolaryngoskop + Magensonde nach Intubation.',
      emergencyTR: 'Mide POCUS + videolaringoskopla RSI + entübasyon sonrası NG sonda.',
      koNoteDE: 'Immer gezielt nach "Abnehmspritze" in der Prämedikation fragen!',
      koNoteTR: 'Premedikasyonda mutlaka "zayıflama iğnesi" kullanıp kullanmadığını sor!',
      guideline: 'ESAIC / ASA GLP-1 Guidance (2024)'
    },
    {
      id: 'liraglutid',
      group: 'metabolic',
      groupLabelDE: 'Metabolik / GLP-1',
      groupLabelTR: 'Metabolik / GLP-1',
      nameDE: 'Liraglutid (täglich)',
      brandsDE: 'Victoza, Saxenda',
      trEquiv: 'Victoza / Saxenda (Liraglutid)',
      classDE: 'GLP-1-Rezeptoragonist (täglich s.c.)',
      classTR: 'GLP-1 Reseptör Agonisti (günlük s.c.)',
      opPauseDE: 'Am OP-Tag pausieren (bei starker Übelkeit/Völlegefühl bereits am Vortag / POCUS).',
      opPauseTR: 'Ameliyat günü kesilir (bulantı/dolgunluk varsa bir gün önceden / POCUS).',
      neuraxialBeforeDE: 'Kein Blutungsrisiko.',
      neuraxialBeforeTR: 'Kanama riski yok.',
      neuraxialAfterDE: 'Keine Einschränkung.',
      neuraxialAfterTR: 'Kısıtlama yok.',
      emergencyDE: 'Bei Völlegefühl/Erbrechen: Magen-POCUS + RSI.',
      emergencyTR: 'Dolgunluk/kusma varsa: mide POCUS + RSI.',
      koNoteDE: 'BZ-Monitoring perioperativ fortführen.',
      koNoteTR: 'Perioperatif kan şekeri takibi sürdürülür.',
      guideline: 'ESAIC / DGAI GLP-1 (2024)'
    },
    {
      id: 'sglt2',
      group: 'metabolic',
      groupLabelDE: 'Metabolik / GLP-1',
      groupLabelTR: 'Metabolik / GLP-1',
      nameDE: 'SGLT2-Inhibitoren',
      brandsDE: 'Jardiance (Empagliflozin), Forxiga (Dapagliflozin)',
      trEquiv: 'Jardiance / Forxiga (Empagliflozin / Dapagliflozin)',
      classDE: 'Renale Glukoseausscheider (euDKA-Gefahr!)',
      classTR: 'SGLT2 İnhibitörleri (öglisemik ketoasidoz riski!)',
      opPauseDE: 'Mindestens 72 h (3 Tage) vor elektiver OP pausieren (Ertugliflozin: 4 Tage!).',
      opPauseTR: 'Elektif ameliyattan en az 72 saat (3 gün) önce kesilir (Ertugliflozin: 4 gün!).',
      neuraxialBeforeDE: 'Kein Blutungsrisiko.',
      neuraxialBeforeTR: 'Kanama riski yok.',
      neuraxialAfterDE: 'Erst wieder ansetzen bei sicherer oraler Nahrungsaufnahme & Hydratation.',
      neuraxialAfterTR: 'Yalnızca oral alım ve hidrasyon normale dönünce tekrar başlanır.',
      emergencyDE: 'Notfall-OP ohne Pause: BGA (Anionenlücke!) + Serum-Ketonkörper (Beta-Hydroxybutyrat) überwachen; bei euDKA Glukose 10 % + Insulin-Perfusor!',
      emergencyTR: 'Acil vakada: Kan gazı (anyon açığı!) + kanda keton takibi; euDKA’da %10 glukoz + insülin perfüzörü!',
      koNoteDE: 'Lebensgefährliche Falle: Normale Glukose (< 200 mg/dl) schließt eine Ketoazidose unter SGLT2i NICHT aus!',
      koNoteTR: 'Ölümcül tuzak: Normal kan şekeri (< 200 mg/dl) SGLT2i’ye bağlı ketoasidozu DIŞLAMAZ!',
      guideline: 'DGAI / ESAIC / EMA / FDA Safety Warning'
    },
    {
      id: 'metformin',
      group: 'metabolic',
      groupLabelDE: 'Metabolik / GLP-1',
      groupLabelTR: 'Metabolik / GLP-1',
      nameDE: 'Metformin',
      brandsDE: 'Glucophage, Siofor',
      trEquiv: 'Glucophage / Matofin (Metformin)',
      classDE: 'Biguanid (Laktatazidose-Risiko bei AKI)',
      classTR: 'Biguanid (ABY’de laktik asidoz riski)',
      opPauseDE: 'Bei großen OPs, Sepsis, Schock oder Kontrastmittel/AKI-Risiko: am OP-Tag (bzw. 24–48 h vorher) pausieren. Bei kleinen Eingriffen mit normaler GFR oft am OP-Tag weiter oder morgens auslassen (Haus-SOP).',
      opPauseTR: 'Büyük cerrahi, sepsis veya kontrast/ABY riskinde: ameliyat günü (veya 24–48 saat önce) kes. Normal GFR’li küçük vakada SOP’ye bak.',
      neuraxialBeforeDE: 'Kein Blutungsrisiko.',
      neuraxialBeforeTR: 'Kanama riski yok.',
      neuraxialAfterDE: 'Re-Start erst bei stabiler Nierenfunktion (eGFR ≥ 30–45) und normaler Ernährung.',
      neuraxialAfterTR: 'Böbrek fonksiyonu stabil ve oral alım başlayınca tekrar başlanır.',
      emergencyDE: 'Laktat + BGA kontrollieren; bei Nierenversagen sofort pausieren.',
      emergencyTR: 'Laktat ve kan gazı takip et; böbrek yetmezliğinde hemen kes.',
      koNoteDE: 'Kombipräparate beachten (z. B. Synjardy = Metformin + Empagliflozin = 72 h Pause!).',
      koNoteTR: 'Kombinasyonlara dikkat (örn. Synjardy = Metformin + Empagliflozin = 72 saat kes!).',
      guideline: 'DGAI / DDG Perioperatives Diabetes-Management'
    },
    {
      id: 'insulin',
      group: 'metabolic',
      groupLabelDE: 'Metabolik / GLP-1',
      groupLabelTR: 'Metabolik / GLP-1',
      nameDE: 'Insulin (Basal & Bolus)',
      brandsDE: 'Lantus, Tresiba, Actrapid, NovoRapid',
      trEquiv: 'İnsülin (Bazal & Kısa Etkili)',
      classDE: 'Antidiabetikum',
      classTR: 'Antidiyabetik',
      opPauseDE: 'Basalinsulin: Typ 1 NIEMALS komplett absetzen (ca. 75–80 % der Dosis geben)! Kurzzeit-/Mahlzeiteninsulin morgens bei Nüchternheit pausieren; Ziel-BZ 140–180 mg/dl.',
      opPauseTR: 'Bazal insülin: Tip 1’de ASLA tamamen kesilmez (%75–80 doz verilir)! Hızlı etkili insülin açken atlanır; hedef KŞ 140–180 mg/dl.',
      neuraxialBeforeDE: 'Kein Blutungsrisiko.',
      neuraxialBeforeTR: 'Kanama riski yok.',
      neuraxialAfterDE: 'Keine Einschränkung.',
      neuraxialAfterTR: 'Kısıtlama yok.',
      emergencyDE: 'Engmaschige BZ-Kontrolle (q1h) + Kalium überwachen; Glukose 5 %/10 % + Insulin-Perfusor bereithalten.',
      emergencyTR: 'Saatlik KŞ + potasyum takibi; %5–10 glukoz + insülin perfüzörü hazır tut.',
      koNoteDE: 'Intraoperative Hypoglykämie ist in Narkose maskiert — immer Zielbereich 140–180 mg/dl anstreben!',
      koNoteTR: 'Anestezi altında hipoglisemi maskelenir — daima 140–180 mg/dl hedefle!',
      guideline: 'DGAI / DDG Empfehlung Perioperativer BZ'
    },

    // --- Kardiovaskulär (7) ---
    {
      id: 'acei',
      group: 'cardio',
      groupLabelDE: 'Kardiyo',
      groupLabelTR: 'Kardiyo',
      nameDE: 'ACE-Hemmer',
      brandsDE: 'Ramipril, Enalapril, Lisinopril',
      trEquiv: 'Delix / Enapril (ACE İnhibitörü)',
      classDE: 'RAAS-Blocker',
      classTR: 'RAAS Blokeri',
      opPauseDE: 'Bei Hypertonie-Indikation am OP-Tag morgens pausieren (starkes Risiko für therapierefraktäre Narkose-Hypotonie). Bei schwerer Herzinsuffizienz (HFrEF): Rücksprache / ggf. fortführen.',
      opPauseTR: 'Hipertansiyon içinse ameliyat sabahı kes (dirençli indüksiyon hipotansiyonu!). Ağır kalp yetmezliğinde (HFrEF): danış / devam edilebilir.',
      neuraxialBeforeDE: 'Kein Blutungsrisiko.',
      neuraxialBeforeTR: 'Kanama riski yok.',
      neuraxialAfterDE: 'Wiederbeginn sobald normovoläm & normotensiv (AKI-Risiko!).',
      neuraxialAfterTR: 'Normovolemik ve normotansif olunca tekrar başlanır (ABY riski!).',
      emergencyDE: 'Bei refraktärer Hypotonie: Noradrenalin, ggf. Vasopressin (0,01–0,03 IE/min) oder Akrinor.',
      emergencyTR: 'Dirençli hipotansiyonda: Noradrenalin, gerekirse Vazopressin veya Akrinor.',
      koNoteDE: 'Sartane und ACE-Hemmer am OP-Tag meist absetzen, Beta-Blocker weiter!',
      koNoteTR: 'Genel kural: ACEi/AT1 sabah kesilir, Beta-bloker DEVAM edilir!',
      guideline: 'ESC Non-Cardiac Surgery (2022) · DGAI'
    },
    {
      id: 'arb',
      group: 'cardio',
      groupLabelDE: 'Kardiyo',
      groupLabelTR: 'Kardiyo',
      nameDE: 'AT1-Blocker (Sartane)',
      brandsDE: 'Candesartan, Valsartan, Losartan',
      trEquiv: 'Atacand / Diovan / Cozaar (ARB)',
      classDE: 'Angiotensin-II-Rezeptorblocker',
      classTR: 'Anjiyotensin II Reseptör Blokeri',
      opPauseDE: 'Am OP-Tag morgens pausieren (außer ggf. chronische Herzinsuffizienz nach Abwägung).',
      opPauseTR: 'Ameliyat sabahı kes (ağır kalp yetmezliği hariç).',
      neuraxialBeforeDE: 'Kein Blutungsrisiko.',
      neuraxialBeforeTR: 'Kanama riski yok.',
      neuraxialAfterDE: 'Re-Start postoperativ bei stabiler Hämodynamik und Nierenfunktion.',
      neuraxialAfterTR: 'Hemodinami ve böbrek fonksiyonu stabil olunca yeniden başlanır.',
      emergencyDE: 'Refraktäre Vasoplegie mit Noradrenalin / Vasopressin behandeln.',
      emergencyTR: 'Dirençli vazoplejiyi Noradrenalin / Vazopressin ile tedavi et.',
      koNoteDE: 'Kombinationstabletten beachten (z. B. Candesartan/HCT)!',
      koNoteTR: 'Kombinasyon haplarına dikkat (örn. Kandesartan/HCT)!',
      guideline: 'ESC (2022) · DGAI'
    },
    {
      id: 'betablocker',
      group: 'cardio',
      groupLabelDE: 'Kardiyo',
      groupLabelTR: 'Kardiyo',
      nameDE: 'Beta-Blocker',
      brandsDE: 'Metoprolol, Bisoprolol, Nebivolol',
      trEquiv: 'Beloc / Concor (Beta-Bloker)',
      classDE: 'β1-Adrenozeptorblocker',
      classTR: 'β1-Adrenoseptör Blokeri',
      opPauseDE: 'NIEMALS pausieren! Am OP-Tag mit kleinem Schluck Wasser weitergeben.',
      opPauseTR: 'ASLA kesilmez! Ameliyat sabahı bir yudum suyla devam edilir.',
      neuraxialBeforeDE: 'Kein Blutungsrisiko.',
      neuraxialBeforeTR: 'Kanama riski yok.',
      neuraxialAfterDE: 'Durchgehend fortführen.',
      neuraxialAfterTR: 'Kesintisiz devam.',
      emergencyDE: 'Bei schwerer Bradykardie: Atropin 0,5 mg i.v., ggf. Adrenalin/Pacing.',
      emergencyTR: 'Ağır bradikardide: Atropin 0,5 mg i.v., gerekirse Adrenalin/pacing.',
      koNoteDE: 'Abruptes Absetzen löst Rebound-Tachykardie, Hypertonie und Myokardischämie aus!',
      koNoteTR: 'Ani kesilme rebound taşikardi, hipertansiyon ve miyokard iskemisi yapar!',
      guideline: 'ESC Non-Cardiac Surgery (2022)'
    },
    {
      id: 'statine',
      group: 'cardio',
      groupLabelDE: 'Kardiyo',
      groupLabelTR: 'Kardiyo',
      nameDE: 'Statine',
      brandsDE: 'Atorvastatin, Simvastatin, Rosuvastatin',
      trEquiv: 'Lipitor / Crestor (Statin)',
      classDE: 'HMG-CoA-Reduktase-Hemmer (Plaquestabilisierung)',
      classTR: 'HMG-CoA Redüktaz İnhibitörü (plak stabilizasyonu)',
      opPauseDE: 'WEITERGEBEN (auch am OP-Tag)!',
      opPauseTR: 'DEVAM EDİLİR (ameliyat sabahı dahil)!',
      neuraxialBeforeDE: 'Kein Blutungsrisiko.',
      neuraxialBeforeTR: 'Kanama riski yok.',
      neuraxialAfterDE: 'Fortführen.',
      neuraxialAfterTR: 'Devam.',
      emergencyDE: 'Keine Notfallbesonderheit; postop früh wieder aufnehmen.',
      emergencyTR: 'Acilde özel kısıtlama yok; postop erken devam.',
      koNoteDE: 'Absetzen erhöht perioperative kardiovaskuläre Ereignisse (Pleiotrope Wirkung).',
      koNoteTR: 'Kesilmesi perioperatif kardiyovasküler olay riskini artırır.',
      guideline: 'ESC Non-Cardiac Surgery (2022)'
    },
    {
      id: 'diuretika',
      group: 'cardio',
      groupLabelDE: 'Kardiyo',
      groupLabelTR: 'Kardiyo',
      nameDE: 'Diuretika',
      brandsDE: 'Furosemid (Lasix), Torasemid, HCT',
      trEquiv: 'Lasix / Desal / Torem (Diüretik)',
      classDE: 'Schleifen- / Thiaziddiuretikum',
      classTR: 'Loop / Tiyazid Diüretik',
      opPauseDE: 'Bei Hypertonie am OP-Tag pausieren (Hypovolämie + Hypokaliämie!). Bei dekompensierter Herzinsuffizienz / Ödemen individuell fortführen.',
      opPauseTR: 'Hipertansiyonda ameliyat sabahı kes (hipovolemi + hipokalemi!). Dekompanse kalp yetmezliğinde bireysel karar.',
      neuraxialBeforeDE: 'Kein Blutungsrisiko.',
      neuraxialBeforeTR: 'Kanama riski yok.',
      neuraxialAfterDE: 'Nach Volumenstatus wieder ansetzen.',
      neuraxialAfterTR: 'Volüm durumuna göre yeniden başlanır.',
      emergencyDE: 'Aktuelles Kalium (BGA!) prüfen — Arrhythmierisiko bei Hypokaliämie!',
      emergencyTR: 'Güncel potasyum (kan gazı!) kontrol et — hipokalemide aritmi riski!',
      koNoteDE: 'Cave: Hypokaliämie potenziert Digoxin-Toxizität und Kammerarrhythmien.',
      koNoteTR: 'Dikkat: hipokalemi digoksin toksisitesi ve ventriküler aritmi riskini artırır.',
      guideline: 'DGAI / ESC (2022)'
    },
    {
      id: 'amiodaron',
      group: 'cardio',
      groupLabelDE: 'Kardiyo',
      groupLabelTR: 'Kardiyo',
      nameDE: 'Amiodaron',
      brandsDE: 'Cordarex',
      trEquiv: 'Cordarone (Amiodaron)',
      classDE: 'Klasse-III-Antiarrhythmikum',
      classTR: 'Sınıf III Antiaritmik',
      opPauseDE: 'WEITERGEBEN! Lange HWZ (Wochen), niemals eigenmächtig absetzen.',
      opPauseTR: 'DEVAM! Uzun yarı ömür (haftalar), kendi kendine kesilmez.',
      neuraxialBeforeDE: 'Kein Blutungsrisiko.',
      neuraxialBeforeTR: 'Kanama riski yok.',
      neuraxialAfterDE: 'Fortführen.',
      neuraxialAfterTR: 'Devam.',
      emergencyDE: 'Atropin-resistente Bradykardie / Vasoplegie möglich; Pacing/Vasopressoren bereithalten.',
      emergencyTR: 'Atropine dirençli bradikardi / vazopleji olabilir; pacing ve vazopresör hazır tut.',
      koNoteDE: 'Cave: Lungenfibrose, Schilddrüsenfunktionsstörungen & QTc-Verlängerung präop prüfen.',
      koNoteTR: 'Dikkat: akciğer fibrozu, tiroid bozukluğu ve QTc uzamasını preop kontrol et.',
      guideline: 'DGAI / ESC Arrhythmie-Leitlinien'
    },
    {
      id: 'ccb',
      group: 'cardio',
      groupLabelDE: 'Kardiyo',
      groupLabelTR: 'Kardiyo',
      nameDE: 'Kalziumantagonisten',
      brandsDE: 'Amlodipin, Lercanidipin, Verapamil',
      trEquiv: 'Norvasc / Lercadip / Isoptin (KKB)',
      classDE: 'Kalziumkanalblocker',
      classTR: 'Kalsiyum Kanal Blokeri',
      opPauseDE: 'In der Regel WEITERGEBEN (insb. bei KHK/Hypertonie; bei ausgeprägtem Hypotonierisiko ggf. individuell abstimmen).',
      opPauseTR: 'Genellikle DEVAM (özellikle KAH/hipertansiyonda; ciddi hipotansiyon riskinde bireysel değerlendir).',
      neuraxialBeforeDE: 'Kein Blutungsrisiko.',
      neuraxialBeforeTR: 'Kanama riski yok.',
      neuraxialAfterDE: 'Fortführen.',
      neuraxialAfterTR: 'Devam.',
      emergencyDE: 'Dihydropyridine: Noradrenalin. Verapamil/Diltiazem: ggf. Calcium i.v. bei Überdosierung.',
      emergencyTR: 'Dihidropiridin: Noradrenalin. Verapamil/Diltiazem: aşırı dozda Ca i.v.',
      koNoteDE: 'K.O.-Regel: Verapamil/Diltiazem bei Maligner Hyperthermie + Dantrolen STRENG KONTRAINDIZIERT!',
      koNoteTR: 'K.O. kuralı: Malign hipertermide Dantrolen ile Verapamil/Diltiazem KESİNLİKLE KONTRENDİKE!',
      guideline: 'DGAI / ESC (2022)'
    },

    // --- Neuro, Schmerz, Psychiatrie & Sonstige (7) ---
    {
      id: 'ldopa',
      group: 'neuro_other',
      groupLabelDE: 'Nöro / Diğer',
      groupLabelTR: 'Nöro / Diğer',
      nameDE: 'L-Dopa / Dopaminagonisten',
      brandsDE: 'Madopar, Levodopa, Sinemet',
      trEquiv: 'Madopar / Sinemet (Levodopa)',
      classDE: 'Antiparkinsonmittel',
      classTR: 'Antiparkinson İlacı',
      opPauseDE: 'NIEMALS pausieren! Exakt nach gewohntem Zeitplan bis kurz vor Einleitung geben und postop sofort fortführen (ggf. Magensonde / transdermales Rotigotin).',
      opPauseTR: 'ASLA kesilmez! Tam saatinde indüksiyona kadar verilir ve postop hemen devam edilir (gerekirse NG veya Rotigotin patch).',
      neuraxialBeforeDE: 'Kein Blutungsrisiko.',
      neuraxialBeforeTR: 'Kanama riski yok.',
      neuraxialAfterDE: 'Sofort fortführen.',
      neuraxialAfterTR: 'Hemen devam.',
      emergencyDE: 'Bei Schluckstörung/NPO: Neurologie-Konsil für Rotigotin-Pflaster oder Amantadin i.v.',
      emergencyTR: 'Oral alamazsa: Rotigotin transdermal veya Amantadin i.v. için nöroloji konsültasyonu.',
      koNoteDE: 'Dopamin-Antagonisten (MCP, Droperidol, Haloperidol) strikt vermeiden! PONV -> Ondansetron/Dexamethason.',
      koNoteTR: 'Dopamin antagonistlerinden (MCP/Metpamid, Droperidol, Haloperidol) KAÇIN! PONV için Ondansetron/Deksametazon.',
      guideline: 'DGN S2k Parkinson · DGAI'
    },
    {
      id: 'kortikoide',
      group: 'neuro_other',
      groupLabelDE: 'Nöro / Diğer',
      groupLabelTR: 'Nöro / Diğer',
      nameDE: 'Systemische Kortikoide',
      brandsDE: 'Prednisolon, Dexamethason, Hydrocortison',
      trEquiv: 'Prednol / Deltacortril (Kortikosteroid)',
      classDE: 'Glukokortikoid (HPA-Achse)',
      classTR: 'Glukokortikoid (HPA ekseni)',
      opPauseDE: 'NIEMALS absetzen! Ab ≥ 5–10 mg Prednisolon-Äquivalent/d über > 3–4 Wochen -> Stressprophylaxe mit Hydrocortison (z. B. große OP: 100 mg i.v. bei Einleitung, dann 200 mg/24 h Perfusor).',
      opPauseTR: 'ASLA kesilmez! > 3–4 hafta ≥ 5–10 mg Prednizolon eşdeğerinde -> Hidrokortizon stres profilaksisi (büyük cerrahi: 100 mg i.v. + 200 mg/24 saat perfüzör).',
      neuraxialBeforeDE: 'Kein Blutungsrisiko.',
      neuraxialBeforeTR: 'Kanama riski yok.',
      neuraxialAfterDE: 'Fortführen bzw. Stressdosis ausschleichen.',
      neuraxialAfterTR: 'Devam veya stres dozundan kademeli düş.',
      emergencyDE: 'Bei unerklärlicher Hypotonie unter Dauersteroid immer an Nebennierenrindeninsuffizienz denken (Hydrocortison 100 mg i.v.!).',
      emergencyTR: 'Açıklanamayan hipotansiyonda adrenal yetmezliği düşün (Hidrokortizon 100 mg i.v.!).',
      koNoteDE: 'BZ-Anstieg & Wundheilungsstörung im Blick behalten.',
      koNoteTR: 'Kan şekeri artışı ve yara iyileşmesi gecikmesini göz önünde bulundur.',
      guideline: 'DGAI / Endocrine Society Perioperative Steroids'
    },
    {
      id: 'lithium',
      group: 'neuro_other',
      groupLabelDE: 'Nöro / Diğer',
      groupLabelTR: 'Nöro / Diğer',
      nameDE: 'Lithium',
      brandsDE: 'Quilonum, Hypnorex',
      trEquiv: 'Lithuril (Lityum)',
      classDE: 'Phasenprophylaktikum (sehr enge therapeutische Breite!)',
      classTR: 'Duygudurum Düzenleyici (çok dar terapötik aralık!)',
      opPauseDE: 'Bei großen OPs/Flüssigkeitsverschiebungen häufig 24–72 h vor OP pausieren (Rücksprache Psychiatrie!) + aktuellen Lithiumspiegel & Elektrolyte bestimmen.',
      opPauseTR: 'Büyük cerrahi/sıvı kaybında genelde 24–72 saat önce kes (psikiyatriye danış!) + güncel Lityum düzeyi ve elektrolitler.',
      neuraxialBeforeDE: 'Kein Blutungsrisiko.',
      neuraxialBeforeTR: 'Kanama riski yok.',
      neuraxialAfterDE: 'Re-Start bei stabiler Nierenfunktion und Hydratation.',
      neuraxialAfterTR: 'Böbrek fonksiyonu ve hidrasyon stabil olunca devam.',
      emergencyDE: 'Keine NSAR (erhöhen Lithiumspiegel toxisch!), verstärkte Relaxation durch NMBA beachten (TOF-Monitoring!).',
      emergencyTR: 'NSAID VERME (Lityum düzeyini toksik artırır!), kas gevşetici etkisi uzar (TOF izle!).',
      koNoteDE: 'Kann nephrogenen Diabetes insipidus und verlängerte Muskelrelaxation verursachen.',
      koNoteTR: 'Nefrojenik diabetes insipidus ve uzamış nöromüsküler blok yapabilir.',
      guideline: 'DGAI / Fachinformation'
    },
    {
      id: 'maoi',
      group: 'neuro_other',
      groupLabelDE: 'Nöro / Diğer',
      groupLabelTR: 'Nöro / Diğer',
      nameDE: 'MAO-Hemmer',
      brandsDE: 'Tranylcypromin (Jatrosom), Moclobemid',
      trEquiv: 'MAO İnhibitörleri',
      classDE: 'Monoaminooxidase-Inhibitor',
      classTR: 'Monoamin Oksidaz İnhibitörü',
      opPauseDE: 'Absetzen nur nach Psychiatrie-Rücksprache (Rebound-Depression/Suizidalität!). Häufig Weiterführung mit angepasster Narkoseführung.',
      opPauseTR: 'Yalnızca psikiyatri onayıyla kesilir (rebound depresyon riski!). Genellikle uygun anestezi planıyla devam edilir.',
      neuraxialBeforeDE: 'Kein Blutungsrisiko.',
      neuraxialBeforeTR: 'Kanama riski yok.',
      neuraxialAfterDE: 'Fortführen.',
      neuraxialAfterTR: 'Devam.',
      emergencyDE: 'STRIKT VERMEIDEN: Pethidin (Dolantin), Tramadol, indirekte Sympathomimetika (Ephedrin!) -> Serotonin-Syndrom / hypertensive Krise!',
      emergencyTR: 'KESİNLİKLE KAÇIN: Petidin (Aldolan), Tramadol, indirekt sempatomimetikler (Efedrin!) -> Serotonin sendromu / hipertansif kriz!',
      koNoteDE: 'Sichere Alternativen: Morphin/Fentanyl/Sufentanil vorsichtig titriert + direkt wirkendes Noradrenalin.',
      koNoteTR: 'Güvenli alternatif: Morfin/Fentanil/Sufentanil titre + direkt etkili Noradrenalin.',
      guideline: 'DGAI Pharmakologie-Standards'
    },
    {
      id: 'nsar',
      group: 'neuro_other',
      groupLabelDE: 'Nöro / Diğer',
      groupLabelTR: 'Nöro / Diğer',
      nameDE: 'NSAR (nicht-selektiv)',
      brandsDE: 'Ibuprofen, Diclofenac, Naproxen',
      trEquiv: 'Arveles / Majezik / Dikloron / Brufen (NSAID)',
      classDE: 'COX-1/COX-2-Inhibitor (reversibel)',
      classTR: 'Reversibl COX-1/2 İnhibitörü',
      opPauseDE: 'Bei hohem Blutungsrisiko/Niereninsuffizienz 24 h pausieren (Naproxen länger). Bei normaler GFR für multimodale Analgesie häufig eingesetzt.',
      opPauseTR: 'Yüksek kanama riski/Böbrek yetmezliğinde 24 saat kes. Normal GFR’de multimodal analjezide sık kullanılır.',
      neuraxialBeforeDE: 'Monotherapie: 0 h (keine Kontraindikation für SPA/EDA laut DGAI).',
      neuraxialBeforeTR: 'Monoterapi: 0 saat (DGAI’ye göre SPA/EDA için kontrendike değil).',
      neuraxialAfterDE: 'Cave Kombination mit Antikoagulanzien.',
      neuraxialAfterTR: 'Antikoagülanlarla kombinasyona dikkat.',
      emergencyDE: 'Bei AKI, Hypovolämie, GI-Blutung, Asthma-Intoleranz oder schwerer Herzinsuffizienz absetzen!',
      emergencyTR: 'ABY, hipovolemi, GİS kanama, astım veya ağır kalp yetmezliğinde verme!',
      koNoteDE: 'In Deutschland wird häufig Metamizol (Novalgin) als Alternative mit geringerem GI-/Nierenrisiko genutzt (Agranulozytose beachten!).',
      koNoteTR: 'Almanya’da GİS/böbrek riski daha düşük alternatif olarak Metamizol (Novalgin) sık kullanılır (agranülositoz uyarısı!).',
      guideline: 'DGAI S1 (2024) · S3 Schmerz'
    },
    {
      id: 'johanniskraut',
      group: 'neuro_other',
      groupLabelDE: 'Nöro / Diğer',
      groupLabelTR: 'Nöro / Diğer',
      nameDE: 'Johanniskraut',
      brandsDE: 'Laif 900, Jarsin',
      trEquiv: 'Sarı Kantaron (St. John’s Wort)',
      classDE: 'Pflanzliches Antidepressivum (starker CYP3A4-/P-gp-Induktor!)',
      classTR: 'Bitkisel Antidepresan (güçlü CYP3A4 indüktörü!)',
      opPauseDE: 'Empfehlung: 5–7 Tage vor elektiver OP absetzen (starke Arzneimittelinteraktionen!).',
      opPauseTR: 'Öneri: Elektif ameliyattan 5–7 gün önce kesilir (ciddi ilaç etkileşimi!).',
      neuraxialBeforeDE: 'Kein relevantes Blutungsrisiko.',
      neuraxialBeforeTR: 'Anlamlı kanama riski yok.',
      neuraxialAfterDE: 'Rücksprache wegen Interaktionen (Immunsuppressiva, DOAK, Midazolam).',
      neuraxialAfterTR: 'Etkileşimler nedeniyle danış (immünsupresan, DOAK, midazolam).',
      emergencyDE: 'Beschleunigter Abbau von Midazolam, Fentanyl, Cyclosporin, Tacrolimus; Risiko Serotonin-Syndrom.',
      emergencyTR: 'Midazolam, Fentanil, Siklosporin, Takrolimus düzeyini düşürür; serotonin sendromu riski.',
      koNoteDE: 'Im Prämedikationsgespräch gezielt nach pflanzlichen Präparaten und Nahrungsergänzungsmitteln fragen!',
      koNoteTR: 'Premedikasyonda bitkisel ürünleri ve takviyeleri mutlaka ayrıca sor!',
      guideline: 'DGAI / Arzneimittelinteraktions-Standard'
    },
    {
      id: 'schilddruese',
      group: 'neuro_other',
      groupLabelDE: 'Nöro / Diğer',
      groupLabelTR: 'Nöro / Diğer',
      nameDE: 'L-Thyroxin & Thyreostatika',
      brandsDE: 'L-Thyroxin Henning, Thiamazol',
      trEquiv: 'Euthyrox / Levotiron / Thyromazol',
      classDE: 'Schilddrüsenmedikation',
      classTR: 'Tiroid İlaçları',
      opPauseDE: 'WEITERGEBEN! Auch am OP-Tag mit kleinem Schluck Wasser einnehmen.',
      opPauseTR: 'DEVAM! Ameliyat sabahı bir yudum suyla alınır.',
      neuraxialBeforeDE: 'Kein Blutungsrisiko.',
      neuraxialBeforeTR: 'Kanama riski yok.',
      neuraxialAfterDE: 'Unverändert fortführen.',
      neuraxialAfterTR: 'Aynen devam.',
      emergencyDE: 'Manifeste Hyperthyreose: Elektive OP verschieben (thyreotoxische Krise!). Notfall: Beta-Blocker + Thiamazol + Hydrocortison.',
      emergencyTR: 'Aşikar hipertiroidide elektif vakayı ertele (tirotoksik kriz!). Acilde: beta-bloker + tiyamazol + hidrokortizon.',
      koNoteDE: 'Bei schwerer Hypothyreose stark erhöhtes Risiko für Hypotonie, Hypothermie und verzögertes Erwachen.',
      koNoteTR: 'Ağır hipotiroidide hipotansiyon, hipotermi ve geç uyanma riski çok yüksektir.',
      guideline: 'DGAI / Endokrine Standards'
    }
  ];

  const AEKNO_SOZIALMEDIZIN_DATA = {
    sozialversicherung: [
      {
        titleDE: '1. Säule: Gesetzliche Krankenversicherung (GKV · SGB V)',
        titleTR: '1. Sütun: Yasal Sağlık Sigortası (GKV · SGB V)',
        bodyDE: 'Pflichtversicherung für die Mehrheit der Bevölkerung (~90 %). Finanziert Akutbehandlung, Krankenhaus (DRG), Reha, Heil-/Hilfsmittel, häusliche Krankenpflege und Krankengeld (ab Woche 7, 70 % Brutto / max. 90 % Netto, bis 78 Wochen). Wirtschaftlichkeitsgebot (§ 12 SGB V: ausreichend, zweckmäßig, wirtschaftlich).',
        bodyTR: 'Nüfusun ~%90’ını kapsar. Hastane (DRG), rehabilitasyon, tıbbi cihaz ve 7. haftadan itibaren hastalık parası (Krankengeld, en fazla 78 hafta) öder.',
        examTipDE: 'Schnittstelle Anästhesie: Medizinische Indikation, Entlassmanagement (§ 39 Abs. 1a SGB V), DRG-relevante Kodierung (z. B. Beatmungsstunden, Delir, Sepsis).',
        examTipTR: 'Anestezi kesişimi: Taburculuk yönetimi (§ 39 Abs. 1a SGB V) ve DRG kodlaması (ventilasyon saatleri, deliryum, sepsis).'
      },
      {
        titleDE: '2. Säule: Soziale Pflegeversicherung (SPV · SGB XI)',
        titleTR: '2. Sütun: Bakım Sigortası (SPV · SGB XI)',
        bodyDE: '„Pflege folgt Krankenversicherung“. Bewertet Selbstständigkeit in 6 Modulen über das NBA (Neues Begutachtungsassessment) durch den Medizinischen Dienst (MD) -> Pflegegrade 1 bis 5. Leistungen: Pflegegeld, Pflegesachleistung, Kurzzeitpflege, stationäre Pflege.',
        bodyTR: '6 modüllü NBA değerlendirmesiyle (MD tarafından) Pflegegrad 1–5 belirlenir. Evde bakım parası, profesyonel bakım ve bakım evi desteği sağlar.',
        examTipDE: 'Nach Intensiv-Langzeitbeatmung / PICS frühzeitig Sozialdienst & MD-Eilbegutachtung anstoßen!',
        examTipTR: 'Yoğun bakımda uzun ventilasyon / PICS sonrası erken Sozialdienst ve acil MD başvurusu başlat!'
      },
      {
        titleDE: '3. Säule: Gesetzliche Rentenversicherung (DRV · SGB VI)',
        titleTR: '3. Sütun: Emeklilik Sigortası (DRV · SGB VI)',
        bodyDE: 'Grundsatz „Reha vor Rente“! Kostenträger für medizinische Rehabilitation / Anschlussheilbehandlung (AHB) bei Erwerbsfähigen sowie für die Erwerbsminderungsrente (teilweise: 3–6 h/d arbeitsfähig; voll: < 3 h/d).',
        bodyTR: '„Emeklilikten önce rehabilitasyon“ ilkesi geçerlidir! Çalışabilenlerde AHB/Reha ve iş göremezlik emekliliğini (3–6 saat kısmi, <3 saat tam) öder.',
        examTipDE: 'Abgrenzung: Ist der Patient noch erwerbsfähig -> meist DRV; Rentner -> meist GKV.',
        examTipTR: 'Ayrım: Çalışabilir yaşta genelde DRV; emekliyse genelde GKV öder.'
      },
      {
        titleDE: '4. Säule: Gesetzliche Unfallversicherung (GUV / BG · SGB VII)',
        titleTR: '4. Sütun: İş Kazası Sigortası (GUV / BG · SGB VII)',
        bodyDE: 'Arbeits-, Wegeunfälle und Berufskrankheiten (z. B. Nadelstichverletzung im OP!). Arbeitgeberfinanziert. Behandlung über Durchgangsarzt (D-Arzt), Verletztengeld (80 % Brutto) und ggf. Unfallrente (MdE ab 20 %).',
        bodyTR: 'İş kazaları, işe gidiş-geliş kazaları ve meslek hastalıkları (örn. ameliyathanede iğne batması!). D-Arzt (Durchgangsarzt) üzerinden yönetilir.',
        examTipDE: 'Klinik-Alltag: Eigene Nadelstichverletzung -> SOFORT D-Arzt-Bericht + BG-Meldung (nicht über Hausarzt!).',
        examTipTR: 'Hastane pratiği: İğne batmasında HEMEN D-Arzt raporu ve BG bildirimi (ev doktoru değil!).'
      },
      {
        titleDE: '5. Säule: Arbeitslosenversicherung (ALV · SGB III)',
        titleTR: '5. Sütun: İşsizlik Sigortası (ALV · SGB III)',
        bodyDE: 'Bundesagentur für Arbeit: Arbeitslosengeld I (ALG I), berufliche Rehabilitation und Teilhabe am Arbeitsleben. Nahtlosigkeitsregelung (§ 145 SGB III) nach Aussteuerung aus dem Krankengeld (78 Wochen).',
        bodyTR: 'İşsizlik maaşı (ALG I) ve mesleki rehabilitasyon sağlar; 78 haftalık Krankengeld bitiminde devreye girer (§ 145 SGB III).',
        examTipDE: 'Gutachten-Kontext: Leistungsfähigkeit auf dem „allgemeinen Arbeitsmarkt“ entscheidet über SGB III vs. SGB VI.',
        examTipTR: 'Bilirkişi/rapor bağlamı: genel iş piyasasında çalışma kapasitesi SGB III vs. SGB VI ayrımını belirler.'
      },
      {
        titleDE: 'PKV, Beihilfe & Medizinischer Dienst (MD)',
        titleTR: 'Özel Sigorta (PKV), Beihilfe & MD Denetimi',
        bodyDE: 'PKV (~10 %): Äquivalenzprinzip statt Solidarprinzip, Abrechnung nach GOÄ (nicht EBM/DRG-Wahlleistungen). MD (ehem. MDK): prüft stationäre Verweildauer, primäre/sekundäre Fehlbelegung, Kodierung (z. B. OPS Beatmungsstunden, Komplexbehandlung) sowie Pflegegrade und AU.',
        bodyTR: 'PKV’de GOÄ tarifesi kullanılır. MD (eski MDK) yatış süresini, DRG/ventilasyon saati kodlamalarını, bakım derecelerini ve raporları denetler.',
        examTipDE: 'Präzise Narkose-/ITS-Dokumentation (z. B. Beginn/Ende Beatmung, Spontanatmungsversuche, Glasgow/RASS/CAM-ICU) schützt vor MD-Kürzungen!',
        examTipTR: 'Titiz yoğun bakım dokümantasyonu (ventilasyon başlangıç/bitiş, CAM-ICU, RASS) MD kesintilerini önler!'
      }
    ],
    leistungsfaehigkeit: [
      {
        titleDE: 'AU vs. Berufsunfähigkeit (BU) vs. Erwerbsminderung (EMR)',
        titleTR: 'İş Göremezlik (AU) vs. Meslek Kaybı (BU) vs. EMR',
        bodyDE: '• AU (Arbeitsunfähigkeit · § 2 AU-RL): Vorübergehend nicht fähig, die AKTUELLE Tätigkeit auszuüben.\n• BU (Berufsunfähigkeit): Dauerhafte Einschränkung für den zuletzt ausgeübten Beruf (v. a. privat/Versorgungswerk).\n• EMR (Erwerbsminderung · § 43 SGB VI): Bezogen auf JEDE Tätigkeit auf dem allgemeinen Arbeitsmarkt (≥ 6 h = keine EMR · 3–6 h = teilweise · < 3 h = volle EMR).',
        bodyTR: '• AU: Mevcut işini geçici olarak yapamama.\n• BU: Son mesleğini kalıcı olarak yapamama (örn. hekimler Versorgungswerk).\n• EMR: Genel iş piyasasında HERHANGİ bir işi yapabilme süresi (<3 saat tam, 3–6 saat kısmi, ≥6 saat yok).',
        examTipDE: 'Lieblingsfrage ÄKNO: „Was ist der Unterschied zwischen AU und Erwerbsminderung?“ — Konkrete Stundengrenzen (< 3 / 3–6 / ≥ 6 h) nennen!',
        examTipTR: 'ÄKNO favori sorusu: AU ve EMR farkı — saat sınırlarını (<3 / 3–6 / ≥6 saat) net söyle!'
      },
      {
        titleDE: 'GdB & Schwerbehinderung (SGB IX)',
        titleTR: 'Engellilik Derecesi (GdB) & SGB IX',
        bodyDE: 'Grad der Behinderung (GdB): Skala 20–100 in 10er-Schritten (funktionsbezogen, NICHT nur Diagnose!). Ab GdB 50 = Schwerbehinderung (Schwerbehindertenausweis, Kündigungsschutz, Zusatzurlaub, Steuervorteile). GdB 30–40: Gleichstellung möglich. Zuständig in NRW: Versorgungsamt / Landschaftsverband.',
        bodyTR: 'GdB: 20–100 arası 10’arlık ölçek (sadece tanıya değil, fonksiyonel kayba göre!). ≥50 = Ağır engellilik (işten çıkarma koruması, ek izin). 30–40 = eşitleme (Gleichstellung).',
        examTipDE: 'Im Schmerzgutachten nicht „Patient hat CRPS“ allein beschreiben, sondern konkrete Alltagsteilhabe-Einschränkungen!',
        examTipTR: 'Ağrı raporunda sadece tanıyı değil, günlük yaşam ve işlevsellik kısıtlamalarını yaz!'
      },
      {
        titleDE: 'Pflegegrade 1 bis 5 (NBA-Module · SGB XI)',
        titleTR: 'Bakım Dereceleri 1–5 (NBA Modülleri · SGB XI)',
        bodyDE: '6 gewichtete Module: 1. Mobilität (10 %), 2. Kognitive/kommunikative Fähigkeiten ODER 3. Verhaltensweisen/psychische Problemlagen (15 % — höherer Wert zählt), 4. Selbstversorgung (40 %), 5. Bewältigung krankheits-/therapiebedingter Anforderungen (20 %), 6. Gestaltung des Alltagslebens (15 %).\nPG 1 (12,5–<27 Pkt) · PG 2 (27–<47,5) · PG 3 (47,5–<70) · PG 4 (70–<90) · PG 5 (90–100 Pkt).',
        bodyTR: 'En yüksek ağırlık Özbakım (%40) ve Tedavi/hastalık gereksinimlerindedir (%20). Puan aralıkları: PG1 12,5–27 · PG2 27–47,5 · PG3 47,5–70 · PG4 70–90 · PG5 90–100.',
        examTipDE: 'Häufige Prüfungsfalle: Selbstversorgung zählt am stärksten (40 %); Schmerz/Beatmung/Tracheostoma zählen in Modul 5!',
        examTipTR: 'Sık tuzak: en yüksek ağırlık özbakım (%40); trakeostomi/ventilatör/ağrı yönetimi Modül 5’te sayılır!'
      },
      {
        titleDE: 'AHB, Frühreha Phase B/C & Sozialdienst',
        titleTR: 'AHB, Erken Rehabilitasyon (Faz B/C) & Sozialdienst',
        bodyDE: '• Frühreha Phase B: noch überwachungs-/beatmungspflichtig, schwerstbetroffen (z. B. nach SHT/Reanimation).\n• Phase C: weitgehend stabil, kooperativ, therapiefähig.\n• AHB (Anschlussheilbehandlung): i.d.R. innerhalb von 14 Tagen nach Krankenhausentlassung.\n• Entlassmanagement (§ 39 Abs. 1a SGB V): Klinikarzt darf AU/Rezepte für bis zu 7 Tage ausstellen.',
        bodyTR: '• Faz B: hâlâ monitörize/ventilatör bağımlı erken reha.\n• Faz C: stabil, koopere hasta.\n• AHB: taburculuk sonrası genelde 14 gün içinde.\n• Taburculuk yönetimi: hekim 7 güne kadar rapor/reçete yazabilir.',
        examTipDE: 'In der ITS-Übergabe immer prüfen: Patientenaustritt -> Sozialdienst + Reha-Antrag + Angehörigenberatung (Vollmacht/Betreuung).',
        examTipTR: 'Yoğun bakımda taburculuk planında: Sozialdienst + Reha başvurusu + vekaletname/vesayet kontrolü.'
      },
      {
        titleDE: 'Perioperative Belastbarkeit (MET · ASA · RCRI · Frailty)',
        titleTR: 'Perioperatif Kapasite Değerlendirmesi (MET · ASA · RCRI · Frailty)',
        bodyDE: '• MET ≥ 4 (z. B. 2 Stockwerke Treppensteigen ohne Dyspnoe/AP) = ausreichende kardiopulmonale Reserve.\n• ASA-PS I–VI: präoperatives Gesamtrisiko.\n• RCRI (Lee-Index, 6 Punkte): Hochrisiko-OP, KHK, Herzinsuffizienz, zerebrovaskulär, Insulin-DM, Krea > 2 mg/dl.\n• Clinical Frailty Scale (CFS 1–9): insbesondere bei > 65–70 J. prognostisch entscheidend für Delir, Pflegebedarf und Reha.',
        bodyTR: '• MET ≥ 4 (2 kat merdiveni nefessiz çıkma) = yeterli kardiyopulmoner rezerv.\n• RCRI (Lee İndeksi): 6 risk faktörü.\n• Frailty (CFS 1–9): yaşlı hastada deliryum ve bakım ihtiyacı için belirleyici.',
        examTipDE: 'Prämedikation nicht isoliert „Op-tauglich“, sondern konkrete Funktion, Optimierungspotenzial und postop Versorgungsstufe (AWR vs. IMC vs. ITS) nennen!',
        examTipTR: 'Premedikasyonda sadece „ameliyata uygun“ değil, somut fonksiyon ve postop bakım düzeyi (AWR/IMC/ITS) belirt!'
      }
    ],
    medizinrecht: [
      {
        titleDE: 'Patientenrechtegesetz (§§ 630a–h BGB)',
        titleTR: 'Hasta Hakları Yasası (§§ 630a–h BGB)',
        bodyDE: '• § 630d Einwilligung (ohne wirksame Einwilligung = rechtswidrige Körperverletzung § 223 StGB).\n• § 630e Aufklärung: mündlich, rechtzeitig (elektive OP mind. Vortag!), verständlich (Laiensprache!), Alternativen & typische Risiken.\n• § 630f Dokumentation (Änderungen nur nachvollziehbar mit Zeit/Signatur!).\n• § 630g Einsichtsrecht · § 630h Beweislastumkehr bei grobem Behandlungsfehler.',
        bodyTR: '• § 630d Onam · § 630e Sözlü, zamanında (elektifte en az 1 gün önce!), anlaşılır aydınlatma · § 630f Değişikliği izlenebilir dokümantasyon · § 630h Ağır hatada ispat yükü ters döner.',
        examTipDE: 'Aufklärung durch Arzt (NICHT Pflege/MFA!). Aufklärungsbogen allein ersetzt NIEMALS das persönliche Gespräch!',
        examTipTR: 'Aydınlatmayı mutlaka hekim yapar (hemşire değil!). İmza formu tek başına sözlü görüşmenin yerini tutmaz!'
      },
      {
        titleDE: 'BtMG & BtMVV (Anästhesie-Alltag)',
        titleTR: 'Narkotik Yasası (BtMG / BtMVV — Anestezi Pratiği)',
        bodyDE: 'Fentanyl, Sufentanil, Remifentanil, Morphin, Piritramid, Hydromorphon, Oxycodon unterliegen dem BtMG/BtMVV. Lückenlose Dokumentation von Zugang, Verabreichung (patientenbezogen!), Restmenge und Vernichtung unter 4-Augen-Prinzip (Zeuge). Aufbewahrung im verschlossenen BtM-Safe.',
        bodyTR: 'Fentanil, Sufentanil, Remifentanil, Morfin, Piritramid gibi ajanlar BtMG’ye tabidir. Giriş, hasta bazlı kullanım ve imha 2 kişi (4 göz ilkesi) imzasıyla kilitli kasada kayıt altına alınır.',
        examTipDE: 'Nie „halbverbrauchte Ampulle“ ungesichert liegen lassen; Restmenge immer sofort mit Zeugen verwerfen und im BtM-Buch abzeichnen.',
        examTipTR: 'Yarım ampulü asla ortada bırakma; kalan miktarı hemen tanıkla imha edip BtM defterine imzalat.'
      },
      {
        titleDE: 'Transfusionsgesetz (TFG) & Bedside-Test',
        titleTR: 'Transfüzyon Yasası (TFG) & Yatak Başı Testi',
        bodyDE: 'Pflicht: Identitätssicherung + ABO-Bedside-Test unmittelbar vor JEDEM EK (auch bei Notfall-0-negativ nachholen!) am Patientenbett durch den transfundierenden Arzt (nicht delegierbar!). Überwachung 15 min engmaschig, Chargennummer & Dokumentationspflicht **30 Jahre** (§ 14 TFG)!',
        bodyTR: 'Her eritrosit süspansiyonu öncesi yatak başında kimlik + ABO Bedside testi (hekim tarafından, devredilemez!). 15 dk yakın izlem ve seri no kaydı **30 yıl** saklanır!',
        examTipDE: 'K.O.-Fehler: Bei FFP kein zwingender Bedside-Test nach RiliBÄK (aber Identität + ABO-kompatibel), bei EK ausnahmslos Pflicht!',
        examTipTR: 'K.O. hata: EK’da yatak başı test istisnasız zorunludur; TDP’de (FFP) RiliBÄK’a göre Bedside zorunlu değil ama uyumluluk + kimlik şart!'
      },
      {
        titleDE: 'Hygiene (KRINKO), IfSG & Arbeitsschutz (ArbZG)',
        titleTR: 'Hijyen (KRINKO), IfSG & Çalışma Süresi (ArbZG)',
        bodyDE: '• KRINKO/IfSG: 5 Momente der Händedesinfektion, aseptische ZVK-/PDK-Anlage (maximal barrier precautions!), MRE-Screening (MRSA/MRGN/VRE). Meldepflichtige Erkrankungen nach § 6/§ 7 IfSG.\n• ArbZG: Max. 8 h (verlängerbar bis 10 h / mit Bereitschaftsdienst nach Tarif), mind. 11 h Ruhezeit (Ausnahme Kliniken: 10 h mit Ausgleich). Bei Gefährdung: Überlastungsanzeige + CIRS (anonymes Lernen!).',
        bodyTR: '• ZVK/PDK’da maksimum bariyer önlemleri, 5 el hijyeni momenti, IfSG bildirimleri.\n• ArbZG: en az 11 saat dinlenme; hasta güvenliği riski varsa Überlastungsanzeige ve anonim CIRS bildirimi.',
        examTipDE: 'CIRS ist nicht-strafend (Fehlerkultur); grobe Pflichtverletzung oder Patientenschaden -> offene Kommunikation & OA informieren.',
        examTipTR: 'CIRS anonim öğrenme sistemidir; ciddi zararda hemen OA bilgilendirme ve şeffaf iletişim gerekir.'
      },
      {
        titleDE: 'Vorsorgevollmacht, Patientenverfügung & Fixierung (§§ 1827, 1831 BGB)',
        titleTR: 'Vekaletname, Hasta Vasiyeti & Tespit (§§ 1827, 1831 BGB)',
        bodyDE: 'Seit Betreuungsrechtsreform 2023 gelten § 1827 BGB (Patientenverfügung, ehem. § 1901a), § 1828 BGB (Gespräch Arzt–Betreuer) und § 1831 BGB (freiheitsentziehende Maßnahmen/Fixierung, ehem. § 1906) + PsychKG NRW. Mechanische Fixierung > 30 min = richterlicher Beschluss erforderlich!',
        bodyTR: '2023 reformu sonrası § 1827 BGB (eski 1901a) hasta vasiyeti, § 1831 BGB (eski 1906) fiziksel tespit. > 30 dk bağlama için hakim kararı şarttır!',
        examTipDE: 'In der Prüfung immer die aktuellen Paragrafen (§ 1827 / § 1831 BGB) nennen — das zeigt echtes NRW-Aktualitätsniveau.',
        examTipTR: 'Sınavda güncel madde numaralarını (§ 1827 / § 1831 BGB) söylemek ekstra puan kazandırır!'
      },
      {
        titleDE: 'Strahlenschutz & Mutterschutz (MuSchG)',
        titleTR: 'Radyasyon Güvenliği & Gebelik Koruması (MuSchG)',
        bodyDE: 'Strahlenschutz im OP (C-Bogen, Angio, Schockraum): Abstand (Abstandsquadratgesetz!), Abschirmung (Bleischürze, Schilddrüsenschutz), Zeit minimieren, Dosimeter tragen. Bei Schwangerschaft (MuSchG): Gefährdungsbeurteilung, kein Umgang mit ionisierender Strahlung im Kontrollbereich, keine gefährlichen Narkosegase/Infektionsrisiken, keine Nacht-/Sonntagsarbeit ohne Einwilligung.',
        bodyTR: 'Ameliyathanede mesafe, koruyucu kurşun önlük/tiroid kalkanı, kısa süre ve dozimetre. Gebelikte (MuSchG) radyasyon, anestezik gaz ve gece nöbeti kısıtlamaları uygulanır.',
        examTipDE: 'Strahlenschutz-Fachkunde / Aktualisierung alle 5 Jahre Pflicht.',
        examTipTR: 'Radyasyon güvenliği güncelleme sertifikası 5 yılda bir zorunludur.'
      }
    ],
    gutachten: {
      introDE: 'Im Rahmen des ÄKNO-Anpassungsbescheids sind am Prüfungstag 2 Gutachten dem Prüfungsausschuss vorzulegen! Ein medizinisches Gutachten ist unparteiisch, streng faktentrennungsorientiert (Fremdangaben im Konjunktiv I, eigene Befunde im Indikativ) und beantwortet präzise die Beweisfragen.',
      introTR: 'ÄKNO denklik kararınız gereği sınav gününde jüriye 2 adet Gutachten (bilirkişi/uzmanlık raporu) sunmanız gerekiyor! Rapor tarafsız olmalı, hasta/dosya beyanlarını Konjunktiv I ile, kendi muayene bulgularınızı Indikativ ile net ayırmalı ve soruları doğrudan yanıtlamalıdır.',
      structure: [
        { step: '1. Deckblatt & Fragestellung', de: 'Auftraggeber, Datum, anonymisierte Patientendaten, wörtliche Wiedergabe der Beweisfragen.', tr: 'Görevlendiren kurum, tarih, anonimleştirilmiş hasta bilgisi ve yanıtlanacak soruların birebir listesi.' },
        { step: '2. Aktenlage & Unterlagen', de: 'Chronologische Liste aller eingesehenen Befunde (Arztbriefe, OP-/Narkoseprotokolle, Labor, Bildgebung).', tr: 'İncelenen tüm belgelerin kronolojik listesi (epikriz, ameliyat/anestezi protokolü, tetkikler).' },
        { step: '3. Anamnese (Konjunktiv I!)', de: 'Eigen-, Sozial-, Berufs- und Schmerz-/Narkoseanamnese — konsequent im Konjunktiv I („der Proband gab an / berichtete, er habe…“).', tr: 'Özgeçmiş, sosyal, mesleki ve ağrı/anestezi öyküsü — Konjunktiv I kullanarak.' },
        { step: '4. Eigene Untersuchungsbefunde (Indikativ)', de: 'Objektiver körperlicher/neurologischer/psychischer Befund, Vitalparameter, Scores (NRS, CFS, MRC, ASA), Konsistenzprüfung!', tr: 'Kendi objektif muayene bulgularınız, skorlar ve tutarlılık kontrolü (Indikativ).' },
        { step: '5. Diagnosen (mit ICD-10)', de: 'Saubere Trennung: a) gesicherte Diagnosen des Fachgebiets, b) fachfremde / Vorerkrankungen.', tr: 'ICD-10 kodlu tanı listesi: a) alanınıza giren kesin tanılar, b) ek hastalıklar.' },
        { step: '6. Medizinische Beurteilung & Kausalität', de: 'Abwägung nach Vollbeweis (Haftungsbegründende Kausalität) bzw. hinreichender Wahrscheinlichkeit; Funktionseinschränkungen im Alltag.', tr: 'Tıbbi değerlendirme, nedensellik bağı ve günlük yaşam/işlevsellik kısıtlamalarının tartışılması.' },
        { step: '7. Beantwortung der Beweisfragen', de: 'Nummerierte, kurze, laienverständliche Antworten ohne medizinischen Fachjargon (z. B. GdB-Vorschlag, Pflegebedarf, Leistungsfähigkeit, Behandlungsfehler ja/nein).', tr: 'Numaralı, net ve hukukçunun/kurumun anlayacağı sade dille kesin yanıtlar.' }
      ],
      templates: [
        {
          id: 'gut_crps',
          titleDE: 'Modell 1: Chronischer Schmerz / CRPS (GdB · Leistungsfähigkeit)',
          titleTR: 'Model 1: Kronik Ağrı / CRPS (GdB · Çalışma Kapasitesi)',
          focusDE: 'Budapest-Kriterien, Schmerztagebuch, bisherige multimodale Therapie, objektive Trophik/Allodynie, Alltags- und Berufseinschränkung.',
          focusTR: 'Budapest kriterleri, ağrı günlüğü, multimodal tedavi geçmişi, objektif trofik değişiklik/allodini ve işlev kaybı.'
        },
        {
          id: 'gut_complication',
          titleDE: 'Modell 2: Perioperativer Zwischenfall / Nervenläsion nach Regionalanästhesie',
          titleTR: 'Model 2: Perioperatif Komplikasyon / Rejyonal Anestezi Sonrası Sinir Hasarı',
          focusDE: 'Aufklärung (§ 630e BGB), Lagerung/Anlagetechnik, zeitlicher Zusammenhang, Leitlinienkonformität (DGAI), Abgrenzung schicksalhafte Komplikation vs. Behandlungsfehler.',
          focusTR: 'Aydınlatma (§ 630e BGB), pozisyon/teknik, zaman ilişkisi, DGAI uyumu, kaçınılmaz komplikasyon vs. malpraktis ayrımı.'
        },
        {
          id: 'gut_pics',
          titleDE: 'Modell 3: PICS / Langzeitbeatmung (Pflegegrad · AHB · Reha)',
          titleTR: 'Model 3: PICS / Uzun Ventilasyon (Pflegegrad · AHB · Reha)',
          focusDE: 'ICU-Acquired Weakness (MRC-Sum-Score), Delir/Kognition (MoCA/CAM-ICU), Dysphagie, NBA-Module 1–6 (bes. Selbstversorgung & Modul 5), Reha-Fähigkeit.',
          focusTR: 'YBÜ kaynaklı güçsüzlük (MRC), deliryum/kognisyon, disfaji, NBA Modül 1–6 ve rehabilitasyon uygunluğu.'
        },
        {
          id: 'gut_fitness',
          titleDE: 'Modell 4: Präoperative Belastbarkeit & Narkosefähigkeit',
          titleTR: 'Model 4: Preoperatif Kapasite & Anestezi Uygunluğu',
          focusDE: 'MET, ASA-PS, RCRI, ECHO/Lufu/BGA, Risiko-Nutzen-Abwägung, Empfehlung zu Optimierung (PBM, Kardiologie) & postop ITS/IMC-Planung.',
          focusTR: 'MET, ASA, RCRI, EKO/SFT/kan gazı, risk-fayda dengesi ve postop IMC/ITS planlaması.'
        }
      ],
      phrases: [
        {
          de: 'Der Proband berichtet, er habe seit dem Eingriff anhaltende brennende Schmerzen im Versorgungsgebiet des N. medianus.',
          tr: 'Kişi, girişimden bu yana median sinir alanında süregelen yanıcı ağrısı olduğunu ifade etmiştir (Konjunktiv I).',
          tag: 'Anamnese (Konjunktiv I)'
        },
        {
          de: 'Im Rahmen der eigenen klinisch-neurologischen Untersuchung zeigt sich eine allodyniepositive Hautareale bei intakter Grobkraft (MRC 5/5).',
          tr: 'Kendi klinik-nörolojik muayenemde kaba motor güç korunmuş (MRC 5/5) olup allodini pozitif alan izlenmiştir (Indikativ).',
          tag: 'Befund (Indikativ)'
        },
        {
          de: 'Nach Aktenlage und eigener Befunderhebung ist ein Verstoß gegen den zum Behandlungszeitpunkt geltenden fachärztlichen Standard (DGAI-Leitlinie) nicht mit der erforderlichen Wahrscheinlichkeit abzuleiten.',
          tr: 'Dosya kapsamı ve kendi bulgularım ışığında, tedavi tarihindeki uzmanlık standardına (DGAI) aykırılık gerekli olasılıkla ortaya konulamamıştır.',
          tag: 'Kausalität'
        },
        {
          de: 'Die erhobenen subjektiven Angaben lassen sich in der Zusammenschau mit den objektiven Untersuchungsbefunden und dem Bewegungsverhalten konsistent nachvollziehen.',
          tr: 'Aktarılan öznel şikayetler, objektif muayene bulguları ve gözlemlenen hareket paternleriyle tutarlılık göstermektedir.',
          tag: 'Konsistenzprüfung'
        },
        {
          de: 'Für leichte körperliche Tätigkeiten ohne Heben von Lasten > 5 kg besteht auf dem allgemeinen Arbeitsmarkt weiterhin ein Leistungsvermögen von 6 Stunden und mehr täglich.',
          tr: '5 kg üzeri yük kaldırmayan hafif fiziksel işlerde genel iş piyasasında günde 6 saat ve üzeri çalışma kapasitesi devam etmektedir.',
          tag: 'Leistungsfähigkeit'
        },
        {
          de: 'Die Aufklärung erfolgte ausweislich des unterzeichneten Bogens sowie der handschriftlichen Notiz rechtzeitig am Vortag des elektiven Eingriffs (§ 630e Abs. 2 BGB).',
          tr: 'İmzalı form ve el yazısı nota göre aydınlatma, elektif işlemden bir gün önce zamanında yapılmıştır (§ 630e BGB).',
          tag: 'Aufklärung'
        },
        {
          de: 'Bei persistierender Dyspnoe und MRC-Sum-Score < 48 Punkten besteht medizinisch die Indikation für eine stationäre Rehabilitation / AHB sowie eine Überprüfung des Pflegegrades.',
          tr: 'Devam eden dispne ve MRC < 48 skoru nedeniyle yatılı rehabilitasyon/AHB ve Pflegegrad değerlendirmesi tıbben endikedir.',
          tag: 'Reha / Pflegegrad'
        },
        {
          de: 'Ich versichere, das Gutachten unparteiisch und nach bestem Wissen und Gewissen unter Beachtung des Datenschutzes erstellt zu haben.',
          tr: 'Raporu tarafsız, en iyi bilgi ve vicdanım doğrultusunda ve veri gizliliğine uyarak hazırladığımı beyan ederim.',
          tag: 'Schlussformel'
        }
      ],
      defenseQuestions: [
        {
          qDE: 'Warum haben Sie im Anamneseteil den Konjunktiv I verwendet?',
          aDE: 'Um die subjektiven Angaben des Probanden strikt von meinen eigenen, objektiv erhobenen Untersuchungsbefunden (Indikativ) abzugrenzen — das ist Ausdruck gutachtlicher Neutralität.',
          aTR: 'Hastanın öznel beyanlarını kendi objektif muayene bulgularımdan (Indikativ) net ayırmak ve bilirkişi tarafsızlığını korumak için.'
        },
        {
          qDE: 'Wie unterscheiden sich Kausalität im Zivilrecht vs. Sozialrecht?',
          aDE: 'Zivilrecht (Arzthaftung): Adäquanztheorie + Vollbeweis (Haftungsbegründung) bzw. überwiegende Wahrscheinlichkeit; Beweislastumkehr bei grobem Behandlungsfehler (§ 630h BGB). Sozialrecht (BG/GUV): Theorie der wesentlichen Bedingung + hinreichende Wahrscheinlichkeit.',
          aTR: 'Özel hukukta (malpraktis) tam ispat ve ağır hatada ispat yükü tersine döner (§ 630h BGB). Sosyal hukukta (BG/GUV) temel neden teorisi ve yeterli olasılık esas alınır.'
        },
        {
          qDE: 'Welche Rechtsgrundlage regelt den Datenschutz bei Ihren vorgelegten Gutachten?',
          aDE: 'Ärztliche Schweigepflicht (§ 203 StGB) und DSGVO: Gutachten für den Prüfungsausschuss müssen vollständig anonymisiert werden (kein Name, kein Geburtsdatum, keine Fallnummer)!',
          aTR: '§ 203 StGB ve DSGVO gereği jüriye sunulan raporlar tamamen anonimleştirilmelidir (isim, doğum tarihi, protokol no yok!).'
        },
        {
          qDE: 'Was prüfen Sie bei der sogenannten Konsistenzprüfung?',
          aDE: 'Ob geklagte Beschwerden zu den objektiven Befunden, der Medikamenteneinnahme, der Aktenlage und dem unbewussten Bewegungsverhalten (z. B. An-/Auskleiden) passen — ohne den Patienten pauschal zu verdächtigen.',
          aTR: 'Şikayetlerin objektif bulgular, ilaç kullanımı, dosya ve doğal hareket paternleriyle uyumlu olup olmadığını tarafsızca değerlendiririm.'
        },
        {
          qDE: 'Warum zählt die bloße Diagnose „chronischer Schmerz“ noch nicht für einen hohen GdB?',
          aDE: 'Maßgeblich für den GdB nach VersMedV/SGB IX ist nicht die Diagnose an sich, sondern die daraus resultierende funktionelle Beeinträchtigung und Teilhabestörung im Alltag (mind. 6 Monate bestehend).',
          aTR: 'GdB için tek başına tanı değil, en az 6 ay süren günlük yaşam ve işlevsellik kısıtlaması esastır.'
        },
        {
          qDE: 'Wie grenzen Sie eine schicksalhafte Komplikation von einem Behandlungsfehler ab?',
          aDE: 'Entscheidend ist die Einhaltung des damaligen fachärztlichen Standards (ex-ante-Sicht!), die Indikation, korrekte Durchführung und vollständige Dokumentation inkl. rechtzeitiger Aufklärung (§ 630e BGB).',
          aTR: 'O tarihteki uzmanlık standardına uyum (ex-ante bakış), doğru endikasyon/teknik ve eksiksiz aydınlatma + dokümantasyon belirleyicidir.'
        }
      ]
    },
    elogbuch: [
      {
        titleDE: 'Weiterbildungsgespräch — Einarbeitung & Übergang (Vorlage)',
        titleTR: 'Weiterbildungsgespräch — Alışma ve Uyum Özeti (Şablon)',
        bodyDE: '„Im Gespräch am [Datum] wurden der bisherige Einarbeitungsverlauf, die Integration in die OP-, Prämedikations- und AWR-Abläufe sowie die selbstständige Durchführung von Allgemein- und Regionalanästhesien reflektiert. Die bereits erworbenen fachärztlichen Kompetenzen wurden bestätigt; als nächste Ziele wurden die gezielte Vorbereitung auf die Facharztprüfung sowie der Ausgleich der sozial- und medizinrechtlichen Inhalte im Rahmen des Anpassungslehrgangs vereinbart.“',
        bodyTR: 'Gayriresmi „alışma / nasılsın“ görüşmesini ÄKNO standartlarına uygun resmi Weiterbildungsgespräch metnine çevirmek için kısa şablon.',
        examTipDE: 'Datum, Teilnehmer (Weiterbildungsbefugte/r + ÄiW), konkrete Stärken und 1–2 nächste Ziele immer kurz festhalten.',
        examTipTR: 'Tarih, katılımcılar, güçlü yönler ve 1–2 sonraki hedefi mutlaka kısaca ekle.'
      },
      {
        titleDE: 'eLogbuch-Freigabe & Richtzahlen prüfen',
        titleTR: 'eLogbuch Onayı ve Zorunlu Vaka Kontrolü',
        bodyDE: '• Vor der Anmeldung zur Facharztprüfung müssen alle Richtzahlen und Handlungskompetenzen im elektronischen Logbuch (ÄKNO eLogbuch) eingetragen UND durch den Weiterbildungsbefugten bestätigt sein.\n• Typische Prüfpunkte: Allgemeinanästhesien (davon Thorax/Neuro/Kinder/Geburtshilfe), Regionalanästhesien (rückenmarksnah + peripher), ZVK/Arterie, schwieriges Atemwegsmanagement, Intensivmedizin/Beatmung sowie Notfallmedizin.',
        bodyTR: 'Sınav başvurusu öncesi tüm zorunlu vaka sayıları eLogbuch’a işlenmeli ve Weiterbildungsbefugter tarafından onaylanmalıdır.',
        examTipDE: 'Nicht erst 1 Woche vor Frist anfragen: Bestätigung mind. 4–6 Wochen vorher per kurzer E-Mail erbitten.',
        examTipTR: 'Son haftaya bırakma; onay mailini başvurudan en az 4–6 hafta önce gönder.'
      },
      {
        titleDE: 'Prüfungstimeline & Strategie (Repetitorium → Facharztprüfung)',
        titleTR: 'Sınav Takvimi ve Strateji (Repetitorium → Sınav)',
        bodyDE: '• 1. Repetitorium (z. B. Münster) als strukturierte Gesamtwiederholung & Lückencheck nutzen.\n• 2. Direkt im Anschluss entscheiden: früher Termin (z. B. März) vs. Puffer-Termin (z. B. Mai) — Kriterium: Sind eLogbuch, Weiterbildungszeugnis und beide Gutachten vollständig?\n• 3. Die letzten 4–6 Wochen: konsequent mündliches Lautsprechen (20–30 Min./Tag), DGAI-Dosierungen & K.O.-Fallen.',
        bodyTR: 'Repetitorium sonrası karar kriteri: eLogbuch, şef referansı ve 2 Gutachten hazırsa erken tarih; belge/enerji baskısı varsa 6–8 hafta tampon tarih.',
        examTipDE: 'Chefarzt-Frage: „Ich plane nach dem Repetitorium anzutreten — halten Sie aus Ihrer Sicht [Monat A] oder [Monat B] für sinnvoller?“',
        examTipTR: 'Şefe sorarken pasif değil planlı sor: „Repetitorium sonrası [Ay A] mı [Ay B] mi daha uygun görürsünüz?“'
      },
      {
        titleDE: 'Checkliste: Unterlagen für den Prüfungstag (NRW / ÄKNO)',
        titleTR: 'Sınav Dosyası Kontrol Listesi (NRW / ÄKNO)',
        bodyDE: '• Bestätigtes eLogbuch (Ausdruck/Freigabe)\n• Ausführliches Weiterbildungszeugnis (Anpassungslehrgang gemäß BQFG NRW)\n• Nachweis über Weiterbildungsgespräche\n• 2 vollständig anonymisierte Gutachten (kein Patientenname, kein Geburtsdatum, keine Fallnummer!)\n• Einladung zur Facharztprüfung + Ausweis',
        bodyTR: 'Onaylı eLogbuch, şef referansı (Weiterbildungszeugnis), Weiterbildungsgespräch kanıtı, tamamen anonim 2 Gutachten ve sınav davetiyesi.',
        examTipDE: 'Mind. 2 Kopien der beiden anonymisierten Gutachten (digital + gedruckt) für die eigene schnelle Vorbereitung vor dem Prüfungstag bereitlegen.',
        examTipTR: 'Sınav öncesi hızlı tekrar için 2 Gutachten’in özetini çıkar (jüri Konjunktiv I, Kausalität ve DSGVO sorabilir).'
      }
    ]
  };

  const KLINIK_REDEMITTEL = [
    // --- Prämedikation (5) ---
    {
      id: 'rm_pre_1',
      category: 'premed',
      categoryDE: 'Prämedikation',
      categoryTR: 'Premedikasyon',
      titleDE: 'Einstieg & Ziel der Aufklärung',
      titleTR: 'Giriş ve Aydınlatma Amacı',
      german: 'Guten Tag, ich bin Ihre Anästhesistin für die bevorstehende Operation. Ich bespreche jetzt mit Ihnen die passende Narkose für Ihre Operation, kläre Sie über Risiken auf und beantworte gerne alle Ihre Fragen.',
      turkish: 'Merhaba, yaklaşan ameliyatınız için anestezi doktorunuzum. Şimdi ameliyatınız için en uygun anestezi yöntemini konuşacağız, riskleri anlatacağım ve tüm sorularınızı memnuniyetle yanıtlayacağım.',
      tipDE: 'Ruhig, Blickkontakt, Fachbegriffe sofort übersetzen (§ 630e BGB!).',
      tipTR: 'Sakin, göz teması kurarak; tıbbi terimleri hemen sadeleştir (§ 630e BGB).'
    },
    {
      id: 'rm_pre_2',
      category: 'premed',
      categoryDE: 'Prämedikation',
      categoryTR: 'Premedikasyon',
      titleDE: 'Nüchternheitsregel verständlich',
      titleTR: 'Açlık Kuralı (Sade Dil)',
      german: 'Bitte essen Sie ab 6 Stunden vor der Operation nichts mehr und rauchen Sie nicht. Klare Flüssigkeiten wie Wasser oder ungesüßten Tee dürfen Sie bis 2 Stunden vorher noch trinken.',
      turkish: 'Lütfen ameliyattan 6 saat öncesinden itibaren yemek yemeyin ve sigara içmeyin. Su veya şekersiz çay gibi berrak sıvıları 2 saat öncesine kadar içebilirsiniz.',
      tipDE: 'Bei GLP-1-Agonisten ausdrücklich nach letzter Spritze fragen!',
      tipTR: 'GLP-1 kullananlarda son enjeksiyon tarihini mutlaka ayrıca sor!'
    },
    {
      id: 'rm_pre_3',
      category: 'premed',
      categoryDE: 'Prämedikation',
      categoryTR: 'Premedikasyon',
      titleDE: 'Risiken der Vollnarkose (Laiensprache)',
      titleTR: 'Genel Anestezi Riskleri (Hasta Dili)',
      german: 'Häufiger und meist harmlos sind Halsschmerzen, Heiserkeit oder Übelkeit nach dem Aufwachen. Seltenere, aber ernste Risiken sind Zahnschäden, allergische Reaktionen oder Atem- und Kreislaufprobleme — wir überwachen Sie durchgehend.',
      turkish: 'En sık ve genelde hafif olanlar boğaz ağrısı, ses kısıklığı veya bulantıdır. Daha nadir ama ciddi riskler diş hasarı, alerjik reaksiyon veya solunum-dolaşım sorunlarıdır — sizi kesintisiz izleyeceğiz.',
      tipDE: 'Aufklärung zu typischen Risiken + Zahnersatz/lockere Zähne gezielt dokumentieren.',
      tipTR: 'Tipik riskleri ve sallanan diş / protez durumunu özellikle dokümante et.'
    },
    {
      id: 'rm_pre_4',
      category: 'premed',
      categoryDE: 'Prämedikation',
      categoryTR: 'Premedikasyon',
      titleDE: 'Regionalanästhesie & Blutverdünner',
      titleTR: 'Rejyonal Anestezi & Kan Sulandırıcı',
      german: 'Damit wir eine rückenmarksnahe Betäubung sicher durchführen können, muss Ihr Blutverdünner rechtzeitig pausiert sein. Wann haben Sie die letzte Tablette beziehungsweise Spritze genau genommen?',
      turkish: 'Belden uyuşturmayı güvenle yapabilmemiz için kan sulandırıcınızın zamanında kesilmiş olması gerekiyor. Son tablet veya iğneyi tam olarak ne zaman aldınız?',
      tipDE: 'Exakte Uhrzeit der letzten Dosis im Narkoseprotokoll notieren!',
      tipTR: 'Son dozun tam saatini anestezi protokolüne yaz!'
    },
    {
      id: 'rm_pre_5',
      category: 'premed',
      categoryDE: 'Prämedikation',
      categoryTR: 'Premedikasyon',
      titleDE: 'Medikamente am OP-Tag',
      titleTR: 'Ameliyat Günü İlaçları',
      german: 'Ihren Betablocker nehmen Sie morgen früh bitte wie gewohnt mit einem kleinen Schluck Wasser ein. Ihr Ramipril und Ihr Zuckermedikament lassen Sie bitte weg.',
      turkish: 'Beta-blokerinizi yarın sabah her zamanki gibi küçük bir yudum suyla alın. Ramipril ve şeker ilacınızı ise lütfen almayın.',
      tipDE: 'Konkret auf dem Bogen ankreuzen (JA/NEIN), Missverständnisse vermeiden.',
      tipTR: 'Form üzerinde EVET/HAYIR şeklinde net işaretle, karışıklığı önle.'
    },

    // --- Handover / SBAR (5) ---
    {
      id: 'rm_ho_1',
      category: 'handover',
      categoryDE: 'SBAR / Devir',
      categoryTR: 'SBAR / Devir',
      titleDE: 'Kompakte SBAR-Übergabe AWR',
      titleTR: 'AWR Kısa SBAR Devri',
      german: 'Ich übergebe Herrn X, 64 Jahre, ASA III, nach laparoskopischer Cholezystektomie in ITN. Verlauf unauffällig, extubiert, SpO₂ 97 % unter 2 l O₂, RR 125/75, HF 72, NRS 2. Analgesie: Piritramid 6 mg i.v. und Metamizol 1 g. Bitte Engmaschig auf PONV achten.',
      turkish: '64 yaş, ASA III Bay X’i laparoskopik kolesistektomi sonrası devrediyorum. Sorunsuz ekstübe, 2 l O₂ ile SpO₂ %97, TA 125/75, Nabız 72, NRS 2. Analjezi: 6 mg Piritramid + 1 g Metamizol. PONV açısından yakın takip rica ederim.',
      tipDE: 'Immer Reihenfolge: Wer + OP -> Besonderheiten -> Aktuelle Vitalwerte/Schmerz -> Offene Aufgaben.',
      tipTR: 'Hep aynı sıra: Kim/OP -> Olaylar -> Güncel vitaller/ağrı -> Açık görevler.'
    },
    {
      id: 'rm_ho_2',
      category: 'handover',
      categoryDE: 'SBAR / Devir',
      categoryTR: 'SBAR / Devir',
      titleDE: 'Übergabe auf ITS (kritisch)',
      titleTR: 'Yoğun Bakıma Kritik Devir',
      german: 'Situation: Intubierter, katecholaminpflichtiger Patient nach Not-Laparotomie bei septischem Schock. Background: Bekannte KHK, CrCl 35. Assessment: Aktuell MAP 68 unter Noradrenalin 0,18 µg/kg/min, Laktat fallend auf 3,1. Recommendation: Fortführung Lungenprotektion, nächste BGA in 2 h, Antibiotika-Zeitplan prüfen.',
      turkish: 'Durum: Septik şokta acil laparotomi sonrası entübe ve katekolamin bağımlı hasta. Öykü: KAH, CrCl 35. Değerlendirme: Noradrenalin 0,18 µg/kg/dk ile MAP 68, laktat 3,1’e geriliyor. Öneri: akciğer koruyucu ventilasyon, 2 saat sonra kan gazı ve antibiyotik zamanlaması kontrolü.',
      tipDE: 'Immer genaue Perfusor-Laufrate UND µg/kg/min nennen!',
      tipTR: 'Her zaman hem ml/saat hem µg/kg/dk dozunu birlikte söyle!'
    },
    {
      id: 'rm_ho_3',
      category: 'handover',
      categoryDE: 'SBAR / Devir',
      categoryTR: 'SBAR / Devir',
      titleDE: 'Frühbesprechung (30 Sekunden)',
      titleTR: 'Sabah Toplantısı (30 Saniye)',
      german: 'Kurzer Nachtbericht aus dem OP: Um 02:15 Uhr führten wir eine Kategorie-1-Notsectio bei fetaler Bradykardie durch. EEZ lag bei 11 Minuten, RSI mit Rocuronium, problemlose Intubation, Kind mit APGAR 7/9/10 übergeben, Mutter stabil im AWR.',
      turkish: 'Gece ameliyathane özeti: 02:15’te fetal bradikardi nedeniyle Kategori-1 acil sezaryen yaptık. EEZ 11 dk, Roküronyumla RSI, sorunsuz entübasyon, bebek APGAR 7/9/10 devredildi, anne AWR’de stabil.',
      tipDE: 'Knapp, sachlich, Kennzahlen zuerst (EEZ, APGAR, Blutverlust).',
      tipTR: 'Kısa, nesnel, önce kritik sayılar (EEZ, APGAR, kan kaybı).'
    },
    {
      id: 'rm_ho_4',
      category: 'handover',
      categoryDE: 'SBAR / Devir',
      categoryTR: 'SBAR / Devir',
      titleDE: 'Oberarzt telefonisch rufen (Eskalation)',
      titleTR: 'Oberarzt’ı Telefonla Çağırmak',
      german: 'Hallo, hier ist Melis aus Saal 3. Ich brauche dich jetzt bitte direkt zur Unterstützung: Unerwartet schwieriger Atemweg nach Einleitung, zwei frustrane Videolaryngoskopie-Versuche, Patientin über LMA suffizient oxygenierbar (SpO₂ 94 %). Bitte bring das Fiberoptik-Set mit.',
      turkish: 'Merhaba, ben Salon 3’ten Melis. Şu an doğrudan desteğine ihtiyacım var: indüksiyon sonrası beklenmedik zor havayolu, 2 başarısız videolaringoskopi denemesi, hasta LMA ile yeterince oksijenleniyor (SpO₂ %94). Lütfen fiberoptik seti getir.',
      tipDE: 'Direkt sagen, OB Notfall sofortige Präsenz erfordert und WAS mitgebracht werden soll.',
      tipTR: 'Aciliyet seviyesini ve ne getirilmesi gerektiğini ilk 2 cümlede net söyle.'
    },
    {
      id: 'rm_ho_5',
      category: 'handover',
      categoryDE: 'SBAR / Devir',
      categoryTR: 'SBAR / Devir',
      titleDE: 'Blutungs-/Gerinnungs-Übergabe',
      titleTR: 'Kanama / Koagülasyon Devri',
      german: 'Geschätzter Blutverlust 1.600 ml. Bisher substituiert: 2 EK, 2 g Fibrinogen, 1 g Tranexamsäure, 2.000 ml Kristalloid. Letzte BGA: Hb 8,4 g/dl, Ca²⁺ 1,14 mmol/l, Temperatur 36,1 °C. Bitte Kontrolle Hb/ROTEM in 2 Stunden.',
      turkish: 'Tahmini kan kaybı 1.600 ml. Şu ana kadar 2 EK, 2 g Fibrinojen, 1 g TXA, 2.000 ml kristalloid verildi. Son kan gazı: Hb 8,4, Ca²⁺ 1,14, ısı 36,1 °C. 2 saat sonra Hb/ROTEM kontrolü rica ederim.',
      tipDE: 'Immer den tödlichen Trias-Status nennen: pH, Temp, Ca²⁺.',
      tipTR: 'Ölümcül üçlü durumunu mutlaka söyle: pH, ısı, iyonize Ca²⁺.'
    },

    // --- Negotiation / Chirurg & OA (5) ---
    {
      id: 'rm_neg_1',
      category: 'negotiation',
      categoryDE: 'Cerrah Müzakere',
      categoryTR: 'Cerrahla Müzakere',
      titleDE: 'Elektive OP verschieben (GLP-1 / Nüchternheit)',
      titleTR: 'Elektif Vakayı Ertelemek (Dolu Mide / GLP-1)',
      german: 'Ich verstehe, dass der Plan eng ist. Der Patient hat gestern Abend noch Semaglutid gespritzt und berichtet über Völlegefühl. Für mich steht die Patientensicherheit an erster Stelle — ich schlage vor, wir verschieben diesen elektiven Eingriff oder führen erst eine Magen-Sonographie durch.',
      turkish: 'Programın sıkışık olduğunu anlıyorum. Hasta dün akşam Semaglutid vurulmuş ve dolgunluk tarifliyor. Hasta güvenliği önceliğim — bu elektif vakayı ertelemeyi veya önce mide USG yapmayı öneriyorum.',
      tipDE: 'Sachlich, kooperativ, aber in der Sache unmissverständlich („Ich schlage vor…“ + Sicherheitsargument).',
      tipTR: 'Suçlayıcı değil, yapıcı ama güvenlikten tavizsiz ton.'
    },
    {
      id: 'rm_neg_2',
      category: 'negotiation',
      categoryDE: 'Cerrah Müzakere',
      categoryTR: 'Cerrahla Müzakere',
      titleDE: 'Kardiale Abklärung einfordern',
      titleTR: 'Kardiyolojik Değerlendirme İstemek',
      german: 'Bei einer Belastbarkeit unter 4 MET und einem neu aufgetretenen lauten Systolikum möchte ich vor einem elektiven Gelenkersatz eine Echokardiographie abwarten. Eine nicht erkannte schwere Aortenstenose birgt ein inakzeptables Narkoserisiko.',
      turkish: 'Efor kapasitesi < 4 MET ve yeni duyulan sistolik üfürüm nedeniyle elektif protez öncesi EKO beklemek istiyorum. Tanınmamış ağır aort stenozu kabul edilemez anestezi riski taşır.',
      tipDE: 'Konkretes Kriterium + Lösung nennen (Echo heute/Konsil Kardiologie).',
      tipTR: 'Somut bilimsel gerekçeyle beraber çözüm adımını (konsültasyon/EKO) öner.'
    },
    {
      id: 'rm_neg_3',
      category: 'negotiation',
      categoryDE: 'Cerrah Müzakere',
      categoryTR: 'Cerrahla Müzakere',
      titleDE: 'Hypoxämie unter OLV — OP pausieren',
      titleTR: 'OLV Hipoksemisi — Cerrahı Durdurmak',
      german: 'Bitte stoppen Sie kurz und geben Sie mir Platz für die Kontrolle: Die Sättigung fällt unter FiO₂ 1,0 auf 86 %. Ich prüfe den DLT fiberoptisch; falls das nicht sofort ausreicht, müssen wir kurz auf Zwei-Lungen-Ventilation zurückkehren.',
      turkish: 'Lütfen kısa bir an durun: FiO₂ 1,0’a rağmen satürasyon %86’ya düşüyor. DLT’yi fiberoptikle kontrol edeceğim; hemen toparlamazsa kısa süreli çift akciğer ventilasyonuna dönmemiz gerekecek.',
      tipDE: 'CRM-Kommunikation: Klare Ansage mit Namen/Blickkontakt + „Read-back“ abwarten.',
      tipTR: 'CRM iletişimi: net anons, göz teması ve cerrahtan onay (read-back) al.'
    },
    {
      id: 'rm_neg_4',
      category: 'negotiation',
      categoryDE: 'Cerrah Müzakere',
      categoryTR: 'Cerrahla Müzakere',
      titleDE: 'Spinalanästhesie höflich ablehnen',
      titleTR: 'Spinal Anesteziyi Nazikçe Reddetmek',
      german: 'Ich weiß, dass Sie gerne eine Spinalanästhesie hätten. Aufgrund der vor 14 Stunden gegebenen therapeutischen Enoxaparin-Dosis ist eine rückenmarksnahe Punktion laut DGAI-Leitlinie aktuell kontraindiziert. Wir bieten stattdessen eine sichere balancierte Allgemeinanästhesie an.',
      turkish: 'Spinal anestezi tercih ettiğinizi biliyorum. Ancak 14 saat önce verilen terapötik Enoksaparin nedeniyle DGAI kılavuzuna göre SPA şu an kontrendike. Yerine güvenli dengeli genel anestezi uygulayacağız.',
      tipDE: 'Immer „Nein wegen Leitlinie X + sichere Alternative Y“ formulieren.',
      tipTR: 'Daima „Kılavuz X nedeniyle hayır + güvenli alternatif Y“ kalıbını kullan.'
    },
    {
      id: 'rm_neg_5',
      category: 'negotiation',
      categoryDE: 'Cerrah Müzakere',
      categoryTR: 'Cerrahla Müzakere',
      titleDE: 'Intraoperative Blutdruck-Steuerung',
      titleTR: 'İntraoperatif Tansiyon İsteğine Yanıt',
      german: 'Ich sehe, dass es im OP-Gebiet etwas mehr blutet. Wegen der hochgradigen Karotisstenose kann ich den MAP jedoch nicht unter 75 mmHg senken. Lassen Sie uns gemeinsam auf lokale Blutstillung und ggf. Tranexamsäure setzen.',
      turkish: 'Sahanın biraz fazla kanadığını görüyorum. Ancak ciddi karotis stenozu nedeniyle MAP’ı 75 mmHg altına düşüremem. Gelin birlikte lokal hemostaza ve gerekirse Traneksamik asite odaklanalım.',
      tipDE: 'Perfusion des Zielorgans (Gehirn/Niere/Koronar) vor chirurgischem Wunsch priorisieren.',
      tipTR: 'Hedef organ perfüzyonunu (beyin/böbrek/koroner) cerrahi görüş isteğinin önüne koy.'
    },

    // --- Angehörige / SPIKES (5) ---
    {
      id: 'rm_fam_1',
      category: 'family',
      categoryDE: 'Hasta Yakını',
      categoryTR: 'Hasta Yakını',
      titleDE: 'Schwieriges Gespräch einleiten (SPIKES)',
      titleTR: 'Zor Görüşmeye Başlamak (SPIKES)',
      german: 'Vielen Dank, dass Sie sich Zeit genommen haben. Setzen wir uns bitte in Ruhe zusammen. Darf ich zunächst fragen, wie Sie den bisherigen Verlauf verstanden haben?',
      turkish: 'Zaman ayırdığınız için teşekkür ederim. Lütfen sakince oturalım. Öncelikle şu ana kadarki süreci nasıl anladığınızı sorabilir miyim?',
      tipDE: 'Nie im Flur, immer im ruhigen Raum, Telefon stummschalten, erst Zuhören (Perception!).',
      tipTR: 'Asla koridorda konuşma; sakin oda, telefon sessizde, önce dinle!'
    },
    {
      id: 'rm_fam_2',
      category: 'family',
      categoryDE: 'Hasta Yakını',
      categoryTR: 'Hasta Yakını',
      titleDE: 'Kritischen Zustand ehrlich vermitteln',
      titleTR: 'Kritik Durumu Dürüstçe Anlatmak',
      german: 'Ich habe leider keine guten Nachrichten für Sie. Trotz aller unserer intensivmedizinischen Maßnahmen hat sich der Zustand Ihres Vaters heute deutlich verschlechtert, und er ist weiterhin in akuter Lebensgefahr.',
      turkish: 'Maalesef size iyi haberlerim yok. Tüm yoğun bakım çabalarımıza rağmen babanızın durumu bugün belirgin şekilde ağırlaştı ve hayati tehlikesi sürüyor.',
      tipDE: 'Vorwarnung („Warning Shot“), dann kurze Pause — Gefühle der Familie aushalten!',
      tipTR: 'Ön uyarı ver, sonra kısa bir sessizlik bırak — ailenin duygusunu karşıla!'
    },
    {
      id: 'rm_fam_3',
      category: 'family',
      categoryDE: 'Hasta Yakını',
      categoryTR: 'Hasta Yakını',
      titleDE: 'Therapiezieländerung (Palliativ)',
      titleTR: 'Tedavi Hedefi Değişikliği (Palyatif)',
      german: 'Uns ist wichtig, nicht das Leiden zu verlängern, sondern im Sinne des Willens Ihres Mannes zu handeln. Wir sprechen jetzt über ein Umdenken: keine schmerzhaften Eingriffe mehr, aber konsequente Linderung von Schmerz und Luftnot.',
      turkish: 'Amacımız acıyı uzatmak değil, eşinizin iradesine uygun davranmak. Artık tedavi hedefini değiştirmeyi konuşuyoruz: ağrılı girişim yok, ancak ağrı ve nefes darlığının kesintisiz giderilmesi.',
      tipDE: 'Wichtig: Niemals sagen „Wir stellen alles ein“ — stattdessen „Wir wechseln auf Komfort und Würde“!',
      tipTR: 'Asla „her şeyi kapatıyoruz“ deme — „konfor ve ağrısızlık odaklı bakıma geçiyoruz“ de!'
    },
    {
      id: 'rm_fam_4',
      category: 'family',
      categoryDE: 'Hasta Yakını',
      categoryTR: 'Hasta Yakını',
      titleDE: 'Schweigepflicht am Telefon (§ 203 StGB)',
      titleTR: 'Telefonda Sır Saklama (§ 203 StGB)',
      german: 'Ich verstehe Ihre Sorge sehr gut. Aus Gründen der ärztlichen Schweigepflicht darf ich am Telefon leider keine Auskunft über den Gesundheitszustand geben. Bitte kommen Sie mit Ausweis oder Vollmacht persönlich vorbei.',
      turkish: 'Endişenizi çok iyi anlıyorum. Ancak hekim sır saklama yükümlülüğü gereği telefonda sağlık durumu hakkında bilgi veremiyorum. Lütfen kimliğiniz veya vekaletnamenizle şahsen gelin.',
      tipDE: 'Auch gegenüber Polizei oder weitläufigen Verwandten strikt § 203 StGB einhalten!',
      tipTR: 'Polis veya uzak akrabalara karşı da § 203 StGB’yi eksiksiz uygula!'
    },
    {
      id: 'rm_fam_5',
      category: 'family',
      categoryDE: 'Hasta Yakını',
      categoryTR: 'Hasta Yakını',
      titleDE: 'Postoperatives Delir erklären',
      titleTR: 'Postop Deliryumu Açıklamak',
      german: 'Es kann nach einer großen Operation vorübergehend zu Verwirrtheit oder Unruhe kommen — das nennt man Delir. Ihre vertraute Stimme, die Brille und das Hörgerät helfen ihm gerade sehr, sich wieder zurechtzufinden.',
      turkish: 'Büyük bir ameliyat sonrası geçici kafa karışıklığı veya huzursuzluk olabilir — buna deliryum denir. Sizin tanıdık sesiniz, gözlüğü ve işitme cihazı şu an yönelimine çok yardımcı olur.',
      tipDE: 'Angehörige aktiv als Therapiepartner einbinden (Orientierung statt Benzodiazepine!).',
      tipTR: 'Yakınları aktif tedavi ortağı yap (benzodiazepin yerine yönelim desteği!).'
    },

    // --- Dokumentation / Protokoll / Arztbrief (5) ---
    {
      id: 'rm_doc_1',
      category: 'documentation',
      categoryDE: 'Dokümantasyon',
      categoryTR: 'Dokümantasyon',
      titleDE: 'Schwieriger Atemweg im Ausweis/Protokoll',
      titleTR: 'Zor Havayolu Kaydı / Kartı',
      german: 'Unerwartet schwierige Intubation: Direkte Laryngoskopie CL IIIb, Maskenbeatmung mit Guedel möglich. Intubation im 1. Versuch mittels Videolaryngoskop (McGrath MAC 4) und Bougie erfolgreich. Anästhesie-Ausweis ausgehändigt und Patienten aufgeklärt.',
      turkish: 'Beklenmedik zor entübasyon: Direkt laringoskopi CL IIIb, Guedel ile maske ventilasyon mümkün. Videolaringoskop (McGrath MAC 4) ve buji ile 1. denemede entübe edildi. Anestezi kimlik kartı verildi ve hasta bilgilendirildi.',
      tipDE: 'IMMER CL-Grad, Maskenbeatmung, verwendetes Hilfsmittel UND Ausweis-Aushändigung festhalten.',
      tipTR: 'Daima CL evresi, maske ventilasyon, araç ve kart teslimini kaydet.'
    },
    {
      id: 'rm_doc_2',
      category: 'documentation',
      categoryDE: 'Dokümantasyon',
      categoryTR: 'Dokümantasyon',
      titleDE: 'Ablehnung von Blutprodukten dokumentieren',
      titleTR: 'Kan Reddi Dokümantasyonu',
      german: 'Der einwilligungsfähige Patient lehnt nach ausführlicher ärztlicher Aufklärung über das vitale Risiko (Tod, hypoxischer Hirnschaden) die Gabe allogener Blutprodukte ausdrücklich schriftlich ab. Eigenblut/Cell-Saver und TXA wurden besprochen und genehmigt.',
      turkish: 'Karar verme ehliyeti olan hasta, hayati riskler (ölüm, hipoksik hasar) ayrıntılı anlatıldıktan sonra allojenik kan ürünlerini açıkça yazılı reddetmiştir. Cell-Saver ve TXA görüşülüp onaylanmıştır.',
      tipDE: 'Differenziert abfragen: Welche Fraktionen (Albumin, PPSB, Fibrinogen, Cell-Saver) erlaubt?',
      tipTR: 'Tek tek sor: hangi ürünler (Albümin, PPSB, Fibrinojen, Cell-Saver) kabul ediliyor?'
    },
    {
      id: 'rm_doc_3',
      category: 'documentation',
      categoryDE: 'Dokümantasyon',
      categoryTR: 'Dokümantasyon',
      titleDE: 'Notfallindikation ohne volle Aufklärung',
      titleTR: 'Acilde Aydınlatmasız Girişim Notu',
      german: 'Aufgrund akuter vitaler Gefährdung bestand keine Möglichkeit zur vorherigen ausführlichen Aufklärung; Behandlung erfolgte gemäß § 630d Abs. 1 BGB im mutmaßlichen Patientenwillen. Angehörige und Patient werden unverzüglich postoperativ informiert.',
      turkish: 'Akut hayati tehlike nedeniyle önceden ayrıntılı aydınlatma mümkün olmamış; işlem § 630d Abs. 1 BGB uyarınca muhtemel hasta iradesine göre yapılmıştır. Hasta ve yakınlar postop derhal bilgilendirilecektir.',
      tipDE: 'Uhrzeit + Grund der Eile genau eintragen.',
      tipTR: 'Saat ve aciliyet gerekçesini kesin yaz.'
    },
    {
      id: 'rm_doc_4',
      category: 'documentation',
      categoryDE: 'Dokümantasyon',
      categoryTR: 'Dokümantasyon',
      titleDE: 'Konsilantwort Schmerzdienst / Prämed',
      titleTR: 'Konsültasyon Yanıtı (Ağrı / Premed)',
      german: 'Konsilarische Beurteilung: Empfehlung zur präoperativen Anämieoptimierung (Ferritin/TSAT, ggf. i.v. Eisen) sowie Fortführung der Beta-Blocker. Aktuell besteht bei stabiler Klinik Narkosefähigkeit für den geplanten Eingriff mit postoperativer Überwachung auf IMC.',
      turkish: 'Konsültasyon değerlendirmesi: preoperatif anemi optimizasyonu (ferritin/TSAT, gerekirse i.v. demir) ve beta-bloker devamı önerilir. Stabil klinikle planlı işlem için IMC postop takibiyle anesteziye uygundur.',
      tipDE: 'Klare Empfehlungen als Bulletpoints — Chirurgen schätzen kurze, sofort umsetzbare Sätze.',
      tipTR: 'Net öneriler madde madde — cerrahlar kısa ve uygulanabilir cevap ister.'
    },
    {
      id: 'rm_doc_5',
      category: 'documentation',
      categoryDE: 'Dokümantasyon',
      categoryTR: 'Dokümantasyon',
      titleDE: 'Kürzungssichere ITS-Beatmungsnotiz',
      titleTR: 'MD Uyumlu Yoğun Bakım Ventilasyon Notu',
      german: 'Patient unter kontrollierter/assistierter Beatmung bei respiratorischer Insuffizienz (PaO₂/FiO₂ 165 mmHg). Tägliches Spontanatmungs-Screening (SBT) nicht erfolgreich wegen Agitation und Tachypnoe (AF 34/min); Weiterführung lungenprotektiver Beatmung (Vt 6 ml/kg PBW).',
      turkish: 'Solunum yetmezliği (P/F 165) nedeniyle mekanik ventilasyonda. Günlük SBT denemesi ajitasyon ve taşipne (34/dk) nedeniyle başarısız; akciğer koruyucu ventilasyona devam (Vt 6 ml/kg PBW).',
      tipDE: 'Verhindert MD-Beanstandungen bei Langzeitbeatmungen und DRG-Prüfungen.',
      tipTR: 'Uzun ventilasyonlarda MD kesintilerini ve DRG sorunlarını önler.'
    },

    // --- Dienst & Team (5) ---
    {
      id: 'rm_shf_1',
      category: 'shift',
      categoryDE: 'Nöbet & Ekip',
      categoryTR: 'Nöbet & Ekip',
      titleDE: 'Kollegiale Ablösung / Pause erbitten',
      titleTR: 'Mola / Devir İstemek',
      german: 'Kannst du mich für 20 Minuten im Saal 2 ablösen? Der Patient ist hämodynamisch stabil unter Propofol/Remifentanil, Antibiotika ist durch, nächste BGA ist in einer Stunde fällig.',
      turkish: 'Salon 2’de beni 20 dakikalığına devralabilir misin? Hasta Propofol/Remifentanil altında stabil, antibiyotik verildi, sonraki kan gazı 1 saat sonra.',
      tipDE: 'Kurze Sicherheitsübergabe auch bei kurzer Kaffeepause (Closed-Loop!).',
      tipTR: 'Kısa molada bile 15 saniyelik net güvenlik devri yap.'
    },
    {
      id: 'rm_shf_2',
      category: 'shift',
      categoryDE: 'Nöbet & Ekip',
      categoryTR: 'Nöbet & Ekip',
      titleDE: 'Rückmeldung nach kritischem Ereignis',
      titleTR: 'Kriz Sonrası Ekip Debriefingi',
      german: 'Danke an das ganze Team für die schnelle Reaktion eben. Wollen wir kurz 2 Minuten zusammenhalten: Was lief gut, und was können wir beim nächsten Mal noch schneller vorbereiten?',
      turkish: 'Az önceki hızlı müdahale için tüm ekibe teşekkürler. 2 dakika duralım: ne iyi gitti, bir dahaki sefere neyi daha hızlı hazırlayabiliriz?',
      tipDE: 'Psychologische Sicherheit + CIRS-Lernkultur im OP stärken.',
      tipTR: 'Ameliyathanede suçlamasız öğrenme ve psikolojik güvenliği güçlendirir.'
    },
    {
      id: 'rm_shf_3',
      category: 'shift',
      categoryDE: 'Nöbet & Ekip',
      categoryTR: 'Nöbet & Ekip',
      titleDE: 'Unklare Anordnung höflich rückbestätigen',
      titleTR: 'Belirsiz Talimatı Nazikçe Doğrulamak',
      german: 'Nur zur Sicherheit ein kurzes Read-back: Sie möchten 50 Mikrogramm Adrenalin i.v. und nicht 50 Milligramm, richtig? Ich ziehe es frisch auf und sage Bescheid, wenn ich spritze.',
      turkish: 'Güvenlik için kısa teyit: 50 miligram değil 50 mikrogram Adrenalin i.v. istiyorsunuz, doğru mu? Taze hazırlayıp yaparken haber vereceğim.',
      tipDE: 'Read-back rettet Leben (insb. bei µg vs. mg Verwechslung!).',
      tipTR: 'Read-back hayat kurtarır (özellikle µg vs. mg karışımında!).'
    },
    {
      id: 'rm_shf_4',
      category: 'shift',
      categoryDE: 'Nöbet & Ekip',
      categoryTR: 'Nöbet & Ekip',
      titleDE: 'Überlastung sachlich melden',
      titleTR: 'Aşırı İş Yükünü Nesnel Bildirmek',
      german: 'Ich möchte offen ansprechen, dass ich aktuell zwei laufende Säle und die Schockraum-Bereitschaft allein nicht sicher abdecken kann. Bitte unterstützen Sie mich bei der Priorisierung.',
      turkish: 'Şu an 2 aktif salon ve şok odası nöbetini tek başıma güvenle yönetemeyeceğimi açıkça belirtmek istiyorum. Lütfen önceliklendirme konusunda destek verin.',
      tipDE: 'Remonstrations-/Organisationspflicht bei Patientengefährdung ruhig & dokumentiert melden.',
      tipTR: 'Hasta güvenliği riski varsa sakin, suçlamadan ve gerekirse yazılı bildir.'
    },
    {
      id: 'rm_shf_5',
      category: 'shift',
      categoryDE: 'Nöbet & Ekip',
      categoryTR: 'Nöbet & Ekip',
      titleDE: 'Fortbildung / eLogbuch besprechen',
      titleTR: 'eLogbuch / Eğitim Görüşmesi',
      german: 'Darf ich einen kurzen Termin vereinbaren, um meine aktuellen Zahlen im eLogbuch sowie die beiden Gutachten für die ÄKNO-Anmeldung gemeinsam durchzugehen?',
      turkish: 'eLogbuch sayılarımı ve ÄKNO başvurusu için hazırladığım 2 Gutachten’i birlikte gözden geçirmek için kısa bir randevu alabilir miyim?',
      tipDE: 'Konkrete Liste und fertigen Entwurf direkt zum Gespräch mitbringen.',
      tipTR: 'Görüşmeye somut liste ve hazır taslakla git.'
    },

    // --- E-posta, Chefarzt & Kriz / Gedächtnisprotokoll (6) ---
    {
      id: 'rm_cr_1',
      category: 'email_crisis',
      categoryDE: 'E-posta & Kriz',
      categoryTR: 'E-posta & Kriz',
      titleDE: 'Chefarzt-Gespräch: 30-Sekunden-Einstieg',
      titleTR: 'Chefarzt Görüşmesi: Odaya Girince 30 sn Açılış',
      german: 'Vielen Dank für Ihre Zeit. Ich möchte kurz drei Punkte ansprechen: Erstens eine kurze Rückmeldung zu meiner Einarbeitung, zweitens die Planung für das eLogbuch beziehungsweise Weiterbildungsgespräch und drittens die Frage, ob Sie als Prüfungszeitpunkt eher [Monat A] oder [Monat B] für sinnvoll halten.',
      turkish: 'Zaman ayırdığınız için teşekkür ederim. Kısaca üç konuyu konuşmak istiyorum: uyum sürecim hakkında geri bildirim, eLogbuch/görüşme planlaması ve sınav için [Ay A] mı [Ay B] mi daha uygun olur.',
      tipDE: 'Kurz, ruhig, strukturiert — direkt mit der Agenda starten („Erstens… Zweitens… Drittens…“).',
      tipTR: 'Kısa ve net — odaya girince doğrudan gündemi 3 maddede söyle.'
    },
    {
      id: 'rm_cr_2',
      category: 'email_crisis',
      categoryDE: 'E-posta & Kriz',
      categoryTR: 'E-posta & Kriz',
      titleDE: 'Urlaub / Dienstplan — Kurze E-Mail an Oberärztin',
      titleTR: 'Urlaub / Nöbet Listesi — Kısa E-posta (Oberärztin)',
      german: 'Betreff: Rückfrage Urlaubsplanung [Zeitraum]\n\nLiebe/r [Name],\nfür die Dienstplanung möchte ich kurz nachfragen, ob mein Urlaubsantrag für den Zeitraum [TT.MM.–TT.MM.] sowie [TT.MM.–TT.MM.] bereits genehmigt wurde.\nVielen Dank für eine kurze Rückmeldung!\n\nViele Grüße\n[Dein Name]',
      turkish: 'Konu: İzin planlaması teyidi. Nöbet planı için [Tarih–Tarih] izin talebimin onaylanıp onaylanmadığını kısaca teyit edebilir misiniz?',
      tipDE: 'Max. 5–6 Zeilen, konkrete Daten direkt im Betreff und Text.',
      tipTR: 'En fazla 5–6 satır; tarihleri hem konu satırında hem gövdede net yaz.'
    },
    {
      id: 'rm_cr_3',
      category: 'email_crisis',
      categoryDE: 'E-posta & Kriz',
      categoryTR: 'E-posta & Kriz',
      titleDE: 'eLogbuch & Fallzahlen — Kurze E-Mail',
      titleTR: 'eLogbuch / Vaka Sayısı — Kısa Talep E-postası',
      german: 'Betreff: Kurze Rückfrage eLogbuch & Weiterbildungsgespräch\n\nSehr geehrte/r [Name],\nfür meine Anmeldung zur Facharztprüfung (ÄKNO) möchte ich die eingetragenen Richtzahlen im eLogbuch abgleichen. Wann passt Ihnen ein kurzes Gespräch (ca. 10 Min.) zur gemeinsamen Durchsicht und Freigabe?\n\nVielen Dank und herzliche Grüße\n[Dein Name]',
      turkish: 'ÄKNO başvurusu için eLogbuch sayılarını eşitleyip onaylatmak adına yaklaşık 10 dakikalık kısa bir görüşme için uygun zamanınız nedir?',
      tipDE: 'Zeitbedarf klar nennen („ca. 10 Min.“) — erhöht sofort die Antwortquote.',
      tipTR: 'Süreyi belirtmek („ca. 10 Min.“) yanıt almayı ciddi hızlandırır.'
    },
    {
      id: 'rm_cr_4',
      category: 'email_crisis',
      categoryDE: 'E-posta & Kriz',
      categoryTR: 'E-posta & Kriz',
      titleDE: 'Professionelle Grenze im OP setzen',
      titleTR: 'Ameliyathanede Sakin ve Profesyonel Sınır Koyma',
      german: 'Ich möchte die Situation hier ruhig und sachlich halten — die Patientensicherheit hat jetzt Vorrang. Wenn Sie ein Vorgehen ändern möchten, besprechen wir das bitte kurz klar und respektvoll miteinander, oder ziehen bei Bedarf den Oberarzt hinzu.',
      turkish: 'Durumu sakin ve nesnel tutmak istiyorum — şu an hasta güvenliği öncelikli. Yöntem değişikliği istiyorsanız lütfen açık ve saygılı şekilde konuşalım veya gerekirse Oberarzt’ı çağıralım.',
      tipDE: 'Nicht rechtfertigen, nicht laut werden — ruhiger Ton + Fokus Patientensicherheit + Zeugen.',
      tipTR: 'Savunmaya geçme, sesini yükseltme — sakin ton + hasta güvenliği odağı.'
    },
    {
      id: 'rm_cr_5',
      category: 'email_crisis',
      categoryDE: 'E-posta & Kriz',
      categoryTR: 'E-posta & Kriz',
      titleDE: 'Gedächtnisprotokoll — Objektive Vorlage (Kopierbar)',
      titleTR: 'Gedächtnisprotokoll — Objektif Olay Kaydı Şablonu',
      german: 'GEDÄCHTNISPROTOKOLL\n• Datum & Uhrzeit: [TT.MM.JJJJ, HH:MM Uhr]\n• Ort: [z. B. OP-Saal X / Einleitungsraum]\n• Beteiligte Personen (Rollen/Namen): [Name/Funktion]\n• Anwesende Zeugen: [Name/Funktion]\n• Objektiver Ablauf (ohne Bewertung): [Kurze chronologische Fakten]\n• Wörtliche Zitate (so genau wie erinnert): „…“\n• Eigene Reaktion / Auswirkung auf Patientenversorgung: [Sachlich]\n• Nächster Schritt / Meldung an: [z. B. vertrauliches Gespräch mit ...]',
      turkish: 'Hukuki/kurumsal güvence için yorum katmadan tarih, saat, yer, tanıklar, birebir alıntı ve objektif akış kaydı.',
      tipDE: 'Immer zeitnah (noch am selben Tag) privat speichern — keine Patientennamen aufnehmen (§ 203 StGB)!',
      tipTR: 'Aynı gün kendi özel notuna kaydet — asla hasta adı yazma (§ 203 StGB)!'
    },
    {
      id: 'rm_cr_6',
      category: 'email_crisis',
      categoryDE: 'E-posta & Kriz',
      categoryTR: 'E-posta & Kriz',
      titleDE: 'Erfahrung respektvoll betonen (bei Einarbeitung)',
      titleTR: 'Uzmanlık Deneyimini Küçültmeden Uyum İfade Etmek',
      german: 'Ich habe mehrere Jahre als Fachärztin für Anästhesiologie gearbeitet. In den ersten Wochen möchte ich vor allem Ihre hausinternen Abläufe und SOPs genau kennenlernen und dann zügig selbstständig übernehmen.',
      turkish: 'Uzun yıllar anestezi uzmanı olarak çalıştım. İlk haftalarda özellikle buradaki hastane içi işleyişi ve SOP’leri tam olarak gözlemleyip hızla bağımsız devralmak istiyorum.',
      tipDE: 'Selbstbewusst und kollegial — du bist keine Berufsanfängerin!',
      tipTR: 'Yeni mezun gibi değil, deneyimli meslektaş tonunda!'
    },

    // --- Günlük Hastane Almancası & Frühbesprechung (2) ---
    {
      id: 'rm_st_1',
      category: 'shift',
      categoryDE: 'Nöbet & Ekip',
      categoryTR: 'Nöbet & Ekip',
      titleDE: 'Flur / Pausenraum — Natürlicher Small Talk',
      titleTR: 'Mola / Koridor — Doğal Günlük Sohbet',
      german: 'Wie lief dein Dienst gestern — war es ruhig oder viel los? / Wollen wir nachher kurz zusammen einen Kaffee trinken? / Danke fürs Übernehmen, das hilft mir gerade sehr!',
      turkish: 'Dün nöbetin nasıl geçti — sakin miydi yoksa yoğun muydu? / Sonra birlikte kısa bir kahve içelim mi? / Devraldığın için teşekkürler, şu an çok iyi oldu!',
      tipDE: 'Kurze, warme Alltagssätze senken im Team sofort die Distanz.',
      tipTR: 'Kısa ve sıcak günlük cümleler ekip içi mesafeyi hızla kırar.'
    },
    {
      id: 'rm_st_2',
      category: 'shift',
      categoryDE: 'Nöbet & Ekip',
      categoryTR: 'Nöbet & Ekip',
      titleDE: 'Frühbesprechung — Höflich nachfragen',
      titleTR: 'Sabah Toplantısı — Hızlı Konuşmada Nazikçe Sormak',
      german: 'Kurze Rückfrage zur Sicherheit: Welcher Saal beziehungsweise welcher Patient war das gerade genau? Ich möchte nur sicherstellen, dass ich nichts verpasse.',
      turkish: 'Güvenlik için kısa bir soru: Az önce tam olarak hangi salon veya hastadan bahsettiniz? Hiçbir detayı kaçırmadığımdan emin olmak istiyorum.',
      tipDE: 'Nachfragen in der Frühbesprechung gilt als professionell und sicherheitsbewusst — niemals peinlich!',
      tipTR: 'Sabah toplantısında kısa teyit sormak zayıflık değil, güvenlik bilincidir.'
    }
  ];

  const TR_DE_DRUGS_AND_PERFUSORS = [
    // --- TR -> DE Drugs (18) ---
    {
      id: 'td_akrinor',
      kind: 'drug',
      nameDE: 'Akrinor (Cafedrin / Theodrenalin)',
      brandsDE: 'Akrinor (200 mg / 10 mg in 2 ml)',
      trName: 'Türkiye’de yok (en yakın pratik kullanım: Efedrin)',
      category: 'Kreislauf / Vasopressor',
      standardDoseDE: 'Ampulle (2 ml) mit 8 ml NaCl 0,9 % auf 10 ml aufziehen -> Boli à 0,5–1–2 ml i.v. titriert.',
      standardDoseTR: '1 ampul (2 ml) + 8 ml SF = 10 ml hazırla -> 0,5–1–2 ml i.v. titre bolus.',
      perfusorDE: 'Bolus-Präparat (kein Standard-Perfusor).',
      perfusorTR: 'Bolus ilacıdır (rutin perfüzör değil).',
      clinicalPearlDE: 'Typisch deutscher OP-Standard bei Hypotonie nach Einleitung/Spinalanästhesie (β₁- + α₁-Wirkung).',
      clinicalPearlTR: 'Almanya’ya özgü klasik ameliyathane hipotansiyon ilacıdır (β₁ + α₁ etki; Türkiye’de Efedrin alışkanlığının karşılığı!).'
    },
    {
      id: 'td_piritramid',
      kind: 'drug',
      nameDE: 'Piritramid',
      brandsDE: 'Dipidolor (15 mg / 2 ml)',
      trName: 'Türkiye’de yok (Tramadol / Morfin / Petidin alışkanlığının yerine AWR standardı)',
      category: 'Analgesie / Opioid (BtM)',
      standardDoseDE: '15 mg auf 10 ml (= 1,5 mg/ml) oder 15 ml (= 1 mg/ml) verdünnen -> 3–7,5 mg i.v. langsam im AWR titrieren.',
      standardDoseTR: '15 mg’ı 10 ml’ye (1,5 mg/ml) veya 15 ml’ye (1 mg/ml) sulandır -> AWR’de 3–7,5 mg i.v. titre.',
      perfusorDE: 'PCA-Standard (z. B. 1 mg/ml, Bolus 1–2 mg, Lockout 6–10 min).',
      perfusorTR: 'PCA standardı (örn. 1 mg/ml, bolus 1–2 mg, kilit 6–10 dk).',
      clinicalPearlDE: 'Potenz ~0,7× Morphin; kaum Histaminfreisetzung, weniger Übelkeit/Blutdruckabfall — unterliegt BtMG!',
      clinicalPearlTR: 'Potensi Morfinin ~0,7 katı; daha az histamin salınımı ve hipotansiyon — BtMG’ye tabidir!'
    },
    {
      id: 'td_metamizol',
      kind: 'drug',
      nameDE: 'Metamizol',
      brandsDE: 'Novalgin, Novaminsulfon',
      trName: 'Novalgin (Dipiron — TR’de sık kısıtlı, DE’de çok yaygın!)',
      category: 'Analgesie / Nicht-Opioid',
      standardDoseDE: '1–2,5 g als Kurzinfusion (≥ 15–30 min wg. Hypotonierisiko!), Tagesmax. 4–5 g/d (Kinder 10–15 mg/kg).',
      standardDoseTR: '1–2,5 g kısa infüzyon (hipotansiyon riski için ≥ 15–30 dk!), maks 4–5 g/gün.',
      perfusorDE: 'Kurzinfusion (z. B. 1 g in 100 ml NaCl).',
      perfusorTR: 'Kısa infüzyon (örn. 100 ml SF içinde 1 g).',
      clinicalPearlDE: 'Spasmolytisch + antipyretisch + stark analgetisch. Patienten über **Agranulozytose**-Warnzeichen (Fieber, Halsschmerzen, Schleimhautläsionen) aufklären!',
      clinicalPearlTR: 'Spazmolitik + güçlü analjezik. Hastayı **agranülositoz** uyarı belirtileri (ateş, boğaz ağrısı) konusunda bilgilendir!'
    },
    {
      id: 'td_urapidil',
      kind: 'drug',
      nameDE: 'Urapidil',
      brandsDE: 'Ebrantil (25 mg/5 ml, 50 mg/10 ml)',
      trName: 'Türkiye’de yok (en yakın kullanım: Nitrogliserin / Esmolol / Perlinganit yerine DE favorisi)',
      category: 'Antihypertensivum',
      standardDoseDE: '5–12,5–25 mg i.v. langsam titriert (Wirkung in 2–5 min, keine Reflextachykardie!).',
      standardDoseTR: '5–12,5–25 mg i.v. yavaş titre (2–5 dk’da etki, refleks taşikardi yapmaz!).',
      perfusorDE: 'Perfusor: 250 mg / 50 ml (= 5 mg/ml), Start z. B. 9–30 mg/h.',
      perfusorTR: 'Perfüzör: 250 mg / 50 ml (= 5 mg/ml), başlangıç 9–30 mg/saat.',
      clinicalPearlDE: 'Peripherer α₁-Blocker + zentraler 5-HT₁A-Agonist — Standard bei hypertensiver Entgleisung, SHT, Aortendissektion und Phäochromozytom.',
      clinicalPearlTR: 'Periferik α₁ bloker + santral 5-HT₁A agonisti — DE’de hipertansif acil ve feokromositoma ilk tercihidir.'
    },
    {
      id: 'td_esketamin',
      kind: 'drug',
      nameDE: 'Esketamin (S-Ketamin)',
      brandsDE: 'Ketanest S (5 mg/ml & 25 mg/ml)',
      trName: 'Ketalar (Türkiye’de rasemik Ketamin yaygındır — DE’de S-Ketamin 2× daha güçlü!)',
      category: 'Anästhetikum / Analgesie',
      standardDoseDE: 'Induktion: 0,5–1 mg/kg i.v. · Co-Analgesie: 0,15–0,25 mg/kg i.v. (halbierte Dosis vs. Razemat!).',
      standardDoseTR: 'İndüksiyon: 0,5–1 mg/kg i.v. · Ko-analjezi: 0,15–0,25 mg/kg i.v. (rasemik Ketaminin YARI dozu!).',
      perfusorDE: 'Perfusor z. B. 250 mg / 50 ml (5 mg/ml) oder 50 mg / 50 ml (1 mg/ml) — Haus-SOP prüfen!',
      perfusorTR: 'Perfüzör örn. 5 mg/ml veya 1 mg/ml — hastane SOP’sini kontrol et!',
      clinicalPearlDE: 'Verwechslungsgefahr: 2 Ampullenstärken (5 mg/ml vs. 25 mg/ml)! Und doppelt so potent wie TR-Ketamin!',
      clinicalPearlTR: 'K.O. karışım riski: 2 farklı ampul gücü (5 vs. 25 mg/ml) ve TR Ketamininden 2× daha güçlü!'
    },
    {
      id: 'td_sufentanil',
      kind: 'drug',
      nameDE: 'Sufentanil',
      brandsDE: 'Sufenta (5 µg/ml, 50 µg/ml)',
      trName: 'Fentanil’den 5–10× daha potent (DE’de rutin indüksiyon opioidi)',
      category: 'Opioid (BtM)',
      standardDoseDE: 'Induktion: 0,2–0,5 µg/kg i.v. (bei 70 kg ca. 15–35 µg) · Epidural: 5–15 µg als Zusatz zu LA.',
      standardDoseTR: 'İndüksiyon: 0,2–0,5 µg/kg i.v. (~15–35 µg) · Epidural: LA’ya ek 5–15 µg.',
      perfusorDE: 'ITS-Perfusor: 250 µg / 50 ml (= 5 µg/ml) oder 500 µg / 50 ml (10 µg/ml) — SOP prüfen.',
      perfusorTR: 'YBÜ perfüzörü: 250 µg / 50 ml (= 5 µg/ml) — SOP kontrol.',
      clinicalPearlDE: 'Sehr hohe therapeutische Breite & hämodynamische Stabilität; ~5–10× potenter als Fentanyl.',
      clinicalPearlTR: 'Hemodinamik olarak çok stabildir; Fentanilden ~5–10× daha güçlü (doz µg — dikkat!).'
    },
    {
      id: 'td_remifentanil',
      kind: 'drug',
      nameDE: 'Remifentanil',
      brandsDE: 'Ultiva (1, 2, 5 mg Trockensubstanz)',
      trName: 'Ultiva (Remifentanil)',
      category: 'Ultrakurzwirksames Opioid (BtM)',
      standardDoseDE: 'Nur via Perfusor! 0,1–0,5 µg/kg/min (bei Induktion langsam, Thoraxrigidität & Bradykardie!).',
      standardDoseTR: 'Sadece perfüzör! 0,1–0,5 µg/kg/dk (toraks rijiditesi ve bradikardiye dikkat!).',
      perfusorDE: '2 mg / 40 ml oder 5 mg / 50 ml (= 50 bzw. 100 µg/ml — exakt beschriften!).',
      perfusorTR: '2 mg / 40 ml (50 µg/ml) veya 5 mg / 50 ml (100 µg/ml — kesin etiketle!).',
      clinicalPearlDE: 'Organunabhängiger Abbau über unspezifische Esterasen (CSHT ~3–4 min) — postop Überbrückungsanalgesie (Piritramid/Metamizol) rechtzeitig vorher geben!',
      clinicalPearlTR: 'Plazma esterazlarıyla yıkılır (CSHT ~3–4 dk) — kapatmadan önce postop analjeziyi (Piritramid/Metamizol) mutlaka ver!'
    },
    {
      id: 'td_clonidin',
      kind: 'drug',
      nameDE: 'Clonidin',
      brandsDE: 'Catapresan (150 µg / 1 ml)',
      trName: 'Klonidin (TR’de sınırlı erişim; DE’de shivering/delir/sedasyon favorisi)',
      category: 'α₂-Agonist',
      standardDoseDE: 'Shivering / AWR-Sedierung: 30–75–150 µg i.v. sehr langsam (in 10 ml verdünnt; Bradykardie & Hypotonie!).',
      standardDoseTR: 'Titreme / AWR sedasyonu: 30–75–150 µg i.v. çok yavaş (10 ml’de sulandır; bradikardi/hipotansiyon!).',
      perfusorDE: 'ITS-Perfusor: 750 µg (5 Amp.) / 50 ml (= 15 µg/ml) oder 1.500 µg / 50 ml — SOP prüfen.',
      perfusorTR: 'YBÜ perfüzörü: 750 µg / 50 ml (= 15 µg/ml) — SOP kontrol.',
      clinicalPearlDE: 'Wirkt gegen Shivering, Delir, Entzug und senkt Opioidbedarf; bei Regionalanästhesie auch als Adjuvans.',
      clinicalPearlTR: 'Titreme, deliryum ve yoksunlukta çok etkilidir; opioid ihtiyacını azaltır.'
    },
    {
      id: 'td_dexmedetomidin',
      kind: 'drug',
      nameDE: 'Dexmedetomidin',
      brandsDE: 'Dexdor',
      trName: 'Precedex (Deksmedetomidin)',
      category: 'Selektiver α₂-Agonist',
      standardDoseDE: 'ITS/Wachsedierung: 0,2–1,4 µg/kg/h (i.d.R. ohne Bolus wegen Bradykardie/Hypotonie!).',
      standardDoseTR: 'YBÜ/uyanık sedasyon: 0,2–1,4 µg/kg/saat (bradikardi nedeniyle genelde bolussuz!).',
      perfusorDE: '400 µg / 50 ml (= 8 µg/ml) oder 200 µg / 50 ml (= 4 µg/ml) — Haus-SOP prüfen.',
      perfusorTR: '400 µg / 50 ml (8 µg/ml) veya 200 µg / 50 ml (4 µg/ml).',
      clinicalPearlDE: 'Erhält Spontanatmung und weckbare Kooperation (ideal bei Delir-Weaning & wacher FOB).',
      clinicalPearlTR: 'Spontan solunumu korur, hasta uyandırılabilir (deliryum-weaning ve uyanık FOB için ideal).'
    },
    {
      id: 'td_lorazepam',
      kind: 'drug',
      nameDE: 'Lorazepam',
      brandsDE: 'Tavor (1 mg, 2,5 mg Schmelztablette; i.v.)',
      trName: 'Ativan (Lorazepam — TR’de pek bulunmaz; DE’de anksiyoliz/nöbet standardı)',
      category: 'Benzodiazepin',
      standardDoseDE: 'Prämed/Angst: 0,5–1 mg p.o. · Status epilepticus: 2–4 mg i.v. langsam (Kühlkette!).',
      standardDoseTR: 'Anksiyete: 0,5–1 mg p.o. · Status epileptikus: 2–4 mg i.v. yavaş.',
      perfusorDE: 'Bolus-Präparat (Tavor Expidet schmilzt auf der Zunge).',
      perfusorTR: 'Bolus / dil altı tablet (Expidet).',
      clinicalPearlDE: 'K.O.-Regel: KEINE Benzodiazepine bei älteren/delirgefährdeten Patienten als Routine-Prämedikation!',
      clinicalPearlTR: 'K.O. kuralı: yaşlı/deliryum riskli hastalarda rutin premedikasyonda Benzodiazepin VERME!'
    },
    {
      id: 'td_propofol',
      kind: 'drug',
      nameDE: 'Propofol 1 % vs. 2 %',
      brandsDE: 'Disoprivan, Propofol Lipuro',
      trName: 'Propofol %1 / %2',
      category: 'Hypnotikum',
      standardDoseDE: 'Induktion: 1,5–2,5 mg/kg i.v. (ältere/kardiologisch kranke Patienten stark reduzieren!).',
      standardDoseTR: 'İndüksiyon: 1,5–2,5 mg/kg i.v. (yaşlı ve kardiyak hastada dozu ciddi azalt!).',
      perfusorDE: '2 % (20 mg/ml) für TIVA/ITS-Sedierung (max. 4 mg/kg/h langfristig wg. PRIS!).',
      perfusorTR: '%2 (20 mg/ml) TIVA/YBÜ sedasyonu (PRIS riski nedeniyle uzun süreli maks 4 mg/kg/saat!).',
      clinicalPearlDE: 'Cave Verwechslung 1 % (10 mg/ml) vs. 2 % (20 mg/ml) — 2 % ist für Bolus/TIVA doppelt so konzentriert!',
      clinicalPearlTR: '%1 (10 mg/ml) ve %2 (20 mg/ml) karışımına dikkat — %2 iki kat konsantredir!'
    },
    {
      id: 'td_rocu_suga',
      kind: 'drug',
      nameDE: 'Rocuronium & Sugammadex',
      brandsDE: 'Esmeron · Bridion',
      trName: 'Esmeron (Roküronyum) · Bridion (Sugammadeks)',
      category: 'Relaxans & Antidot',
      standardDoseDE: 'Rocuronium: 0,6 mg/kg (normal), 1,0–1,2 mg/kg (RSI). Sugammadex: 2 mg/kg (TOF ≥ 2), 4 mg/kg (PTC 1–2), 16 mg/kg (sofort/CICO!).',
      standardDoseTR: 'Roküronyum: 0,6 / RSI 1,0–1,2 mg/kg. Sugammadeks: 2 / 4 / acil CICO’da 16 mg/kg!',
      perfusorDE: 'Bolus-Präparat.',
      perfusorTR: 'Bolus ilacıdır.',
      clinicalPearlDE: 'Nach Sugammadex: hormonelle Kontrazeptiva 7 Tage unzuverlässig (Patientin aufklären!); TOF > 0,9 vor Extubation!',
      clinicalPearlTR: 'Sugammadeks sonrası oral kontraseptifler 7 gün etkisizleşebilir (bilgilendir!); ekstübasyon öncesi TOF > 0,9!'
    },
    {
      id: 'td_calcium',
      kind: 'drug',
      nameDE: 'Calciumgluconat 10 % vs. Calciumchlorid 10 %',
      brandsDE: 'Calciumgluconat 10 % · CaCl₂ 10 %',
      trName: 'Kalsiyum Glukonat %10 vs. Kalsiyum Klorür %10',
      category: 'Elektrolyt / Notfall',
      standardDoseDE: 'Hyperkaliämie-Membranschutz / Zitrattoxizität: CaCl₂ 10 %: 5–10 ml i.v. (ZVK bevorzugt!) ODER Ca-Gluconat 10 %: 10–30 ml i.v. (peripher besser verträglich).',
      standardDoseTR: 'Hiperkalemi / sitrat toksisitesi: %10 CaCl₂ 5–10 ml (ZVK tercih!) VEYA %10 Ca-Glukonat 10–30 ml (periferik güvenli).',
      perfusorDE: 'Re-Infusion bei CRRT/RCA über eigenen ZVK-Schenkel.',
      perfusorTR: 'CRRT/sitratta ayrı ZVK lümeninden infüzyon.',
      clinicalPearlDE: '⚠️ **CaCl₂ hat ~3× mehr elementares Ca²⁺ als Ca-Gluconat!** (10 ml CaCl₂ ≈ 6,8 mmol vs. 10 ml Ca-Gluconat ≈ 2,25 mmol). Paravasat von CaCl₂ -> Gewebsnekrose!',
      clinicalPearlTR: '⚠️ **CaCl₂, Ca-Glukonattan ~3× fazla elementer Ca²⁺ içerir!** CaCl₂ ekstravazasyonu doku nekrozu yapar!'
    },
    {
      id: 'td_vomex',
      kind: 'drug',
      nameDE: 'Dimenhydrinat',
      brandsDE: 'Vomex A',
      trName: 'Dramamine (Dimenhidrinat — DE’de AWR’de çok yaygın)',
      category: 'Antiemetikum / PONV',
      standardDoseDE: '62 mg i.v. langsam (stark sedierend! Vorsicht bei älteren Patienten -> Delirrisiko!).',
      standardDoseTR: '62 mg i.v. yavaş (güçlü sedasyon yapar; yaşlıda deliryum riski!).',
      perfusorDE: 'Bolus / Kurzinfusion.',
      perfusorTR: 'Bolus / kısa infüzyon.',
      clinicalPearlDE: '1. Wahl PONV laut DGAI/Apfel-Score: Dexamethason (4–8 mg) + Ondansetron (4 mg) + TIVA.',
      clinicalPearlTR: 'İlk tercih PONV profilaksisi: Deksametazon (4–8 mg) + Ondansetron (4 mg) + TIVA.'
    },
    {
      id: 'td_txa',
      kind: 'drug',
      nameDE: 'Tranexamsäure (TXA)',
      brandsDE: 'Cyklokapron',
      trName: 'Transamin (Traneksamik Asit)',
      category: 'Hämostase',
      standardDoseDE: 'Polytrauma/PPH/OP: 1 g (10–15 mg/kg) i.v. über 10 min innerhalb von 3 h, ggf. 1 g über 8 h (CRASH-2/WOMAN).',
      standardDoseTR: 'Travma/PPH/OP: ilk 3 saatte 10 dk’da 1 g i.v., gerekirse 8 saatte 1 g.',
      perfusorDE: 'Kurzinfusion (1 g / 100 ml NaCl).',
      perfusorTR: 'Kısa infüzyon.',
      clinicalPearlDE: 'Nie später als 3 h nach Trauma erstverabreichen (paradox erhöhtes Mortalitätsrisiko!).',
      clinicalPearlTR: 'Travmadan 3 saatten sonra ilk doz verilmez (mortalite artışı!).'
    },
    {
      id: 'td_ppsb',
      kind: 'drug',
      nameDE: 'PPSB (4-Faktoren-PCC)',
      brandsDE: 'Beriplex, Cofact, Octaplex',
      trName: 'Cofact / Beriplex (4 Faktör PCC)',
      category: 'Hämostase',
      standardDoseDE: 'VKA-Notfall / schwere Blutung: 25–50 IE/kg i.v. (nach INR & Gewicht; meist ~1 IE/kg senkt Quick/hebt um ~1 %).',
      standardDoseTR: 'VKA acili / ağır kanama: 25–50 IU/kg i.v.',
      perfusorDE: 'Langsame Bolus-/Kurzinfusion nach Herstellerangabe.',
      perfusorTR: 'Üretici hızında yavaş i.v. infüzyon.',
      clinicalPearlDE: 'Beachte **TFG-Chargendokumentation** (Blutderivat!).',
      clinicalPearlTR: 'Kan ürünü olduğu için **TFG seri no kaydı** zorunludur!'
    },
    {
      id: 'td_fibrinogen',
      kind: 'drug',
      nameDE: 'Fibrinogenkonzentrat',
      brandsDE: 'Haemocomplettan, Fibryga',
      trName: 'Haemocomplettan (Fibrinojen)',
      category: 'Hämostase',
      standardDoseDE: 'Schwere Blutung / PPH: 2–4 g i.v. (ca. 30–60 mg/kg; Ziel Fibrinogen ≥ 1,5–2 g/l, PPH ≥ 2 g/l, FIBTEM A10 ≥ 10–12 mm).',
      standardDoseTR: 'Ağır kanama / PPH: 2–4 g i.v. (hedef ≥ 1,5–2 g/l, PPH ≥ 2 g/l).',
      perfusorDE: 'Reconstituiert langsam i.v.',
      perfusorTR: 'Sulandırıp yavaş i.v.',
      clinicalPearlDE: 'Erster Gerinnungsfaktor, der bei Massivblutung kritisch abfällt!',
      clinicalPearlTR: 'Masif kanamada ilk kritik düşen koagülasyon faktörüdür!'
    },
    {
      id: 'td_hydrokortison',
      kind: 'drug',
      nameDE: 'Hydrocortison',
      brandsDE: 'Hydrocortison 100 mg',
      trName: 'Cortisol / Solu-Cortef (Hidrokortizon)',
      category: 'Endokrin / Sepsis',
      standardDoseDE: 'Refraktärer septischer Schock (NA > 0,25 µg/kg/min): 200 mg/24 h (Perfusor oder 4×50 mg i.v.). Stressprophylaxe: 100 mg Bolus bei Einleitung.',
      standardDoseTR: 'Dirençli septik şok: 200 mg/24 saat. Stres profilaksisi: indüksiyonda 100 mg i.v.',
      perfusorDE: '200 mg / 50 ml (= 4 mg/ml, Laufrate 2,1 ml/h = 200 mg/24 h).',
      perfusorTR: '200 mg / 50 ml (2,1 ml/saat = 200 mg/24 saat).',
      clinicalPearlDE: 'Immer Blutzucker & Hypernatriämie kontrollieren.',
      clinicalPearlTR: 'Kan şekeri ve hipernatremiyi takip et.'
    },

    // --- 50 ml OR / ICU Perfusor Standards (12) ---
    {
      id: 'pf_nora_simple',
      kind: 'perfusor',
      nameDE: 'Noradrenalin „einfach“ (5 mg / 50 ml)',
      brandsDE: 'Arterenol (0,1 mg/ml = 100 µg/ml)',
      trName: 'Noradrenalin (Steradin / Levophed — standart perfüzör)',
      category: '50-ml-Perfusor (OP/ITS)',
      standardDoseDE: 'Typisch: 0,02–0,3 µg/kg/min. Schnellformel (70 kg): 1 ml/h ≈ 0,024 µg/kg/min (4 ml/h ≈ 0,1 µg/kg/min).',
      standardDoseTR: '70 kg hızlı hesap: 1 ml/saat ≈ 0,024 µg/kg/dk (4 ml/saat ≈ 0,1 µg/kg/dk).',
      perfusorDE: '5 mg in 50 ml G5% / NaCl 0,9 % (= 0,1 mg/ml = 100 µg/ml). Haus-SOP prüfen!',
      perfusorTR: '5 mg / 50 ml (%5 dekstroz veya SF; = 100 µg/ml). Hastane SOP’sini kontrol et!',
      clinicalPearlDE: 'Hochpotent -> **ZVK** bei Dauer-/Hochdosisgabe! Bei OP-Bolus 1 mg/100 ml (= 10 µg/ml) verdünnen.',
      clinicalPearlTR: 'Yüksek dozda **ZVK**! Bolus için 1 mg/100 ml (= 10 µg/ml) hazırla.'
    },
    {
      id: 'pf_nora_hoch',
      kind: 'perfusor',
      nameDE: 'Noradrenalin „10-fach“ (50 mg / 50 ml)',
      brandsDE: 'Arterenol (1 mg/ml = 1.000 µg/ml)',
      trName: 'Noradrenalin yüksek konsantrasyon (1 mg/ml)',
      category: '50-ml-Perfusor (ITS)',
      standardDoseDE: 'Bei septischem Schock / hohem Bedarf. 70 kg: 1 ml/h ≈ 0,24 µg/kg/min!',
      standardDoseTR: 'Septik şokta yüksek ihtiyaçta. 70 kg: 1 ml/saat ≈ 0,24 µg/kg/dk!',
      perfusorDE: '50 mg in 50 ml (= 1 mg/ml). **EXTREME VERWECHSLUNGSGEFAHR** mit 5 mg/50 ml!',
      perfusorTR: '50 mg / 50 ml (= 1 mg/ml). 5 mg/50 ml ile **10× KARIŞIM RİSKİ**!',
      clinicalPearlDE: 'Ausschließlich über ZVK + rotes/gelbes Hochkonzentrations-Etikett + Vier-Augen-Kontrolle!',
      clinicalPearlTR: 'Yalnızca ZVK + belirgin etiket + 4 göz kontrolü!'
    },
    {
      id: 'pf_adrenalin',
      kind: 'perfusor',
      nameDE: 'Adrenalin Perfusor (5 mg / 50 ml)',
      brandsDE: 'Suprarenin (0,1 mg/ml = 100 µg/ml)',
      trName: 'Adrenalin perfüzör',
      category: '50-ml-Perfusor (OP/ITS)',
      standardDoseDE: 'Kardiogener Schock / Low-Output / Anaphylaxie: 0,02–0,2 µg/kg/min.',
      standardDoseTR: 'Kardiyojenik şok / anafilaksi: 0,02–0,2 µg/kg/dk.',
      perfusorDE: '5 mg in 50 ml (= 100 µg/ml). Haus-SOP prüfen (teilweise 1 mg/50 ml!).',
      perfusorTR: '5 mg / 50 ml (= 100 µg/ml). Hastane SOP’sini kontrol et!',
      clinicalPearlDE: 'Cave: Laktatanstieg (β₂-Glykolyse), Tachykardie und Arrhythmien!',
      clinicalPearlTR: 'Dikkat: β₂ kaynaklı laktat artışı, taşikardi ve aritmi!'
    },
    {
      id: 'pf_dobutamin',
      kind: 'perfusor',
      nameDE: 'Dobutamin Perfusor (250 mg / 50 ml)',
      brandsDE: 'Dobutrex (5 mg/ml = 5.000 µg/ml)',
      trName: 'Dobutamin perfüzör',
      category: '50-ml-Perfusor (OP/ITS)',
      standardDoseDE: 'Inotropie: 2,5–10(–20) µg/kg/min. Schnellformel (70 kg): 2 ml/h ≈ 2,4 µg/kg/min!',
      standardDoseTR: 'İnotropi: 2,5–10(–20) µg/kg/dk. 70 kg: 2 ml/saat ≈ 2,4 µg/kg/dk!',
      perfusorDE: '250 mg in 50 ml (= 5 mg/ml).',
      perfusorTR: '250 mg / 50 ml (= 5 mg/ml).',
      clinicalPearlDE: 'Inodilatator (β₁ > β₂) -> kann den Blutdruck senken! Häufig mit Noradrenalin kombinieren.',
      clinicalPearlTR: 'İnodilatör — vazodilatasyonla tansiyon düşürebilir, genelde Noradrenalinle kombine edilir.'
    },
    {
      id: 'pf_vasopressin',
      kind: 'perfusor',
      nameDE: 'Vasopressin (Argipressin) Perfusor',
      brandsDE: 'Empressin (40 IE / 40 ml = 1 IE/ml)',
      trName: 'Vazopressin perfüzör',
      category: '50-ml-Perfusor (ITS)',
      standardDoseDE: 'Septischer Schock (als 2. Vasopressor bei NA > 0,25–0,5 µg/kg/min): fix **0,03 IE/min** (= **1,8 ml/h** bei 1 IE/ml)!',
      standardDoseTR: 'Septik şokta 2. vazopresör: sabit **0,03 IU/dk** (= 1 IU/ml’de **1,8 ml/saat**)!',
      perfusorDE: '40 IE in 40 ml NaCl 0,9 % (= 1 IE/ml) oder 20 IE/50 ml (= 0,4 IE/ml) — genau ablesen!',
      perfusorTR: '40 IU / 40 ml (1 IU/ml) veya 20 IU / 50 ml (0,4 IU/ml) — kesin kontrol et!',
      clinicalPearlDE: 'Katecholaminsparend, kein β₁-Tachykardie-Effekt; Cave Ischämie (Finger/Mesenterial) > 0,04 IE/min.',
      clinicalPearlTR: 'Katekolamin koruyucudur, taşikardi yapmaz; > 0,04 IU/dk’da iskemi riski.'
    },
    {
      id: 'pf_midazolam',
      kind: 'perfusor',
      nameDE: 'Midazolam Perfusor (50 mg / 50 ml)',
      brandsDE: 'Dormicum (1 mg/ml)',
      trName: 'Dormicum (Midazolam)',
      category: '50-ml-Perfusor (ITS)',
      standardDoseDE: 'Status epilepticus / tiefe Notfallsedierung: 2–15 mg/h (auf ITS nur noch gezielt bei Delir-Gefahr!).',
      standardDoseTR: 'Status epileptikus / derin acil sedasyon: 2–15 mg/saat (YBÜ’de deliryum nedeniyle sınırlı!).',
      perfusorDE: '50 mg in 50 ml (= 1 mg/ml).',
      perfusorTR: '50 mg / 50 ml (= 1 mg/ml).',
      clinicalPearlDE: 'Laut DAS-S3-Leitlinie: Benzodiazepine vermeiden wo möglich (erhöhen Delirrate & Beatmungsdauer!).',
      clinicalPearlTR: 'DAS S3 kılavuzu: mümkün oldukça benzodiazepinden kaçın (deliryum ve ventilasyon süresini artırır!).'
    },
    {
      id: 'pf_heparin',
      kind: 'perfusor',
      nameDE: 'UFH Heparin Perfusor (25.000 IE / 50 ml)',
      brandsDE: 'Heparin-Natrium (500 IE/ml)',
      trName: 'Heparin perfüzör (500 IU/ml)',
      category: '50-ml-Perfusor (ITS)',
      standardDoseDE: 'Therapeutisch Start meist 800–1.200 IE/h (= 1,6–2,4 ml/h), Titration nach aPTT (50–70 s) oder Anti-Xa (0,3–0,7).',
      standardDoseTR: 'Başlangıç 800–1.200 IU/saat (= 1,6–2,4 ml/saat), aPTT (50–70 sn) veya Anti-Xa’ya göre titre.',
      perfusorDE: '25.000 IE in 50 ml NaCl 0,9 % (= 500 IE/ml).',
      perfusorTR: '25.000 IU / 50 ml SF (= 500 IU/ml).',
      clinicalPearlDE: 'Thrombozyten regelmäßig kontrollieren (HIT II!) — bei Abfall > 50 % 4T-Score berechnen!',
      clinicalPearlTR: 'Trombositleri düzenli izle (HIT II!) — > %50 düşüşte 4T skoru hesapla!'
    },
    {
      id: 'pf_insulin',
      kind: 'perfusor',
      nameDE: 'Altinsulin Perfusor (50 IE / 50 ml)',
      brandsDE: 'Actrapid / Normalinsulin (1 IE/ml)',
      trName: 'Regüler İnsülin perfüzör (1 IU/ml)',
      category: '50-ml-Perfusor (OP/ITS)',
      standardDoseDE: 'ITS-BZ-Ziel: 140–180 mg/dl (Start nach Schema meist 1–4 IE/h). Kaliumkontrolle obligat!',
      standardDoseTR: 'YBÜ hedef KŞ: 140–180 mg/dl. Potasyum takibi zorunlu!',
      perfusorDE: '50 IE in 50 ml NaCl 0,9 % (= 1 IE/ml).',
      perfusorTR: '50 IU / 50 ml SF (= 1 IU/ml).',
      clinicalPearlDE: 'Niemals mit Subkutan- oder Basalinsulin verwechseln; BZ stündlich bei instabilen Patienten!',
      clinicalPearlTR: 'Basal insülinle asla karıştırma; anstabil hastada saatlik KŞ!'
    },
    {
      id: 'pf_kcl',
      kind: 'perfusor',
      nameDE: 'KCl 7,45 % (1 mmol/ml — NUR ZVK!)',
      brandsDE: 'Kaliumchlorid 7,45 % (1 mval/ml)',
      trName: 'Potasyum Klorür (%7,45 = 1 mEq/ml)',
      category: '50-ml-Perfusor (ITS · HIGH ALERT)',
      standardDoseDE: 'Max. i.d.R. 10–20 mmol/h (bei schwerer Hypokaliämie unter EKG-Monitoring!).',
      standardDoseTR: 'Rutin maks 10–20 mmol/saat (EKG monitörizasyonu ile!).',
      perfusorDE: '50 ml unverdünnt (50 mmol K⁺) **STRENG NUR ÜBER ZVK** + eigener Schenkel!',
      perfusorTR: '50 ml sulandırmadan (50 mmol K⁺) **KESİNLİKLE SADECE ZVK** + ayrı lümen!',
      clinicalPearlDE: '⚠️ **High-Alert K.O.!** Niemals peripher spritzen oder unverdünnt Bolus -> sofortiges Kammerflimmern!',
      clinicalPearlTR: '⚠️ **High-Alert K.O.!** Asla periferik veya bolus verme -> anında ventriküler fibrilasyon!'
    },
    {
      id: 'pf_amiodaron',
      kind: 'perfusor',
      nameDE: 'Amiodaron Perfusor (300–900 mg / 50 ml)',
      brandsDE: 'Cordarex (G5% ONLY!)',
      trName: 'Cordarone perfüzör (sadece %5 Dekstroz!)',
      category: '50-ml-Perfusor (OP/ITS)',
      standardDoseDE: 'Aufsättigung: 300 mg in G5% über 20–30 min, dann 900 mg / 24 h (ca. 37,5 mg/h).',
      standardDoseTR: 'Yükleme: %5 dekstroz içinde 300 mg / 20–30 dk, ardından 900 mg / 24 saat.',
      perfusorDE: 'Ausschließlich in **Glukose 5 %** verdünnen (fällt in NaCl 0,9 % aus!), über **ZVK** (starke Venenreizung!).',
      perfusorTR: 'Yalnızca **%5 Dekstroz** ile sulandır (SF’de çöker!), **ZVK** tercih et (flebit riski!).',
      clinicalPearlDE: 'Lichtschutz/Filter je nach Haus-SOP; QTc & Schilddrüse überwachen.',
      clinicalPearlTR: 'Işık koruması/filtre SOP’ye göre; QTc ve tiroidi takip et.'
    },
    {
      id: 'pf_nitrolingual',
      kind: 'perfusor',
      nameDE: 'Nitroglycerin (GTN) Perfusor',
      brandsDE: 'Nitronal / Perlinganit (50 mg / 50 ml = 1 mg/ml)',
      trName: 'Perlinganit perfüzör (1 mg/ml)',
      category: '50-ml-Perfusor (OP/ITS)',
      standardDoseDE: 'Hypertensives Lungenödem / ACS: 1–10 mg/h (= 1–10 ml/h) vorsichtig titrieren.',
      standardDoseTR: 'Hipertansif akciğer ödemi / AKS: 1–10 mg/saat (= 1–10 ml/saat) dikkatle titre.',
      perfusorDE: '50 mg in 50 ml (= 1 mg/ml), PE-/PVC-arme Spezialleitung beachten.',
      perfusorTR: '50 mg / 50 ml (= 1 mg/ml), PVC’siz özel hat kullan.',
      clinicalPearlDE: '⚠️ **STRENG KONTRAINDIZIERT** bei PDE-5-Hemmern (Sildenafil < 24 h, Tadalafil < 48 h) & Rechtsherzinfarkt!',
      clinicalPearlTR: '⚠️ PDE-5 inhibitörü (Sildenafil < 24 s, Tadalafil < 48 s) ve sağ ventrikül MI’da **KONTRENDİKE**!'
    },
    {
      id: 'pf_furosemid',
      kind: 'perfusor',
      nameDE: 'Furosemid Perfusor (250 mg / 25–50 ml)',
      brandsDE: 'Lasix (5 mg/ml bei 250 mg/50 ml)',
      trName: 'Lasix perfüzör',
      category: '50-ml-Perfusor (ITS)',
      standardDoseDE: 'Volumenüberladung / AKI: 5–20 mg/h kontinuierlich (weniger Ototoxizität & gleichmäßigere Diurese als Groß-Boli).',
      standardDoseTR: 'Volüm yükü / ABY: 5–20 mg/saat sürekli infüzyon.',
      perfusorDE: '250 mg / 50 ml (= 5 mg/ml) — Lichtschutz beachten!',
      perfusorTR: '250 mg / 50 ml (= 5 mg/ml) — ışıktan koru!',
      clinicalPearlDE: '⚠️ Bei TRALI (Permeabilitätsödem) NICHT als Standardtherapie einsetzen — erst TACO vs. TRALI klären!',
      clinicalPearlTR: '⚠️ TRALI’de (permeabilite ödemi) verme — önce TACO vs. TRALI ayrımı yap!'
    },
    {
      id: 'td_thiopental',
      kind: 'drug',
      nameDE: 'Thiopental',
      brandsDE: 'Trapanal / Thiopental Inresa',
      trName: 'Pental Sodyum (Tiopental)',
      category: 'Hypnotikum / Barbiturat',
      standardDoseDE: 'Induktion: 3–5 mg/kg i.v. (bei Adipositas nach **LBW/IBW**, nicht TBW!). Langsam injizieren; bei Hypovolämie/Herzinsuffizienz stark reduzieren!',
      standardDoseTR: 'İndüksiyon: 3–5 mg/kg i.v. (obezde **LBW/IBW**, TBW değil!). Hipovolemi/kalp yetmezliğinde dozu ciddi azalt!',
      perfusorDE: 'Bolus-Präparat (500 mg / 20 ml = 25 mg/ml). Cave: alkalische Lösung!',
      perfusorTR: 'Bolus (500 mg / 20 ml = 25 mg/ml). Alkalik solüsyon!',
      clinicalPearlDE: 'In DE seltener als Propofol (v. a. Notsectio, therapierefraktärer Status epilepticus/ICP). **STRENG KONTRAINDIZIERT** bei Porphyrie; Paravasat/intraarterielle Gabe -> Nekrose!',
      clinicalPearlTR: 'DE’de Propofolden nadir kullanılır (acil sezaryen, dirençli status epileptikus/KİBAS). Porfiride **kesin kontrendike**; ekstravazasyonda nekroz!'
    },
    {
      id: 'td_flurbiprofen',
      kind: 'drug',
      nameDE: 'Flurbiprofen vs. DE-NSAR',
      brandsDE: 'Majezik (TR) -> in DE kaum i.v./systemisch; Alternativen: Ibuprofen, Diclofenac, Metamizol',
      trName: 'Majezik / Arveles (Flurbiprofen / Deksketoprofen)',
      category: 'Analgesie / NSAR (TR→DE Farkı)',
      standardDoseDE: 'TR Majezik 100 mg p.o. (max. 200–300 mg/d) -> In DE üblich: **Ibuprofen 400–600 mg** (max. 1.800–2.400 mg/d), **Diclofenac 50–75 mg** oder **Metamizol 1 g**.',
      standardDoseTR: 'TR’de Majezik 100 mg / Arveles 25–50 mg sıkken DE’de Ibuprofen 400–600 mg, Diclofenac 50–75 mg veya Metamizol 1 g standarttır.',
      perfusorDE: 'Ibuprofen i.v. (400–800 mg Kurzinfusion) / Parecoxib 40 mg i.v. (COX-2).',
      perfusorTR: 'DE’de i.v. NSAID olarak Ibuprofen veya Parekoksib 40 mg tercih edilir.',
      clinicalPearlDE: 'Nicht mg-zu-mg vergleichen! Analgetische Äquivalenz: Flurbiprofen 50–100 mg ≈ Ibuprofen 400–600 mg ≈ Dexketoprofen 25 mg. Bei AKI, GI-Blutung, Herzinsuffizienz vermeiden.',
      clinicalPearlTR: 'mg-mg doğrudan kıyaslama yapma! Flurbiprofen 50–100 mg ≈ İbuprofen 400–600 mg ≈ Deksketoprofen 25 mg.'
    }
  ];

  // --- Obese & Special Patient Weight-Based Dosing (TBW / IBW / LBW) ---
  const OBESE_DOSING_DRUGS = [
    {
      id: 'ob_propofol_ind',
      nameDE: 'Propofol (Induktion)',
      basis: 'LBW',
      basisLabelTR: 'LBW (Yağsız Ağırlık)',
      low: 1.5,
      high: 2.5,
      unit: 'mg',
      maxNoteDE: 'Bei HFrEF/Älteren: 0,5–1,5 mg/kg titriert!',
      maxNoteTR: 'Kalp yetmezliği/yaşlıda: 0,5–1,5 mg/kg yavaş titre!'
    },
    {
      id: 'ob_thiopental',
      nameDE: 'Thiopental (Induktion)',
      basis: 'LBW',
      basisLabelTR: 'LBW (Yağsız Ağırlık)',
      low: 3.0,
      high: 5.0,
      unit: 'mg',
      maxNoteDE: 'Bei Adipositas nie stur nach TBW dosieren (Kreislaufkollaps!).',
      maxNoteTR: 'Obezde asla körü körüne TBW’ye göre verme (kollaps riski!).'
    },
    {
      id: 'ob_rocu_std',
      nameDE: 'Rocuronium (Standard)',
      basis: 'IBW',
      basisLabelTR: 'IBW (İdeal Ağırlık)',
      low: 0.6,
      high: 0.6,
      unit: 'mg',
      maxNoteDE: 'Bei TBW stark verlängerte Wirkdauer! TOF-Monitoring obligat.',
      maxNoteTR: 'TBW verilirse etki süresi çok uzar! TOF takibi zorunlu.'
    },
    {
      id: 'ob_rocu_rsi',
      nameDE: 'Rocuronium (RSI)',
      basis: 'IBW',
      basisLabelTR: 'IBW (+ ggf. LBW)',
      low: 1.0,
      high: 1.2,
      unit: 'mg',
      maxNoteDE: 'DGAI/ESAIC: Nach IBW (oder LBW) dosieren — rasche Anschlagzeit.',
      maxNoteTR: 'DGAI/ESAIC: IBW (veya LBW) bazlı hızlı entübasyon dozu.'
    },
    {
      id: 'ob_succi',
      nameDE: 'Succinylcholin (RSI)',
      basis: 'TBW',
      basisLabelTR: 'TBW (Toplam Ağırlık)',
      low: 1.0,
      high: 1.0,
      unit: 'mg',
      maxNoteDE: 'Höhere Pseudocholinesterase-Aktivität bei Adipositas (meist max. 150–200 mg beachten).',
      maxNoteTR: 'Obezitede psödokolinesteraz arttığı için TBW (genelde maks 150–200 mg!).'
    },
    {
      id: 'ob_sufentanil',
      nameDE: 'Sufentanil (Induktion)',
      basis: 'LBW',
      basisLabelTR: 'LBW (Yağsız Ağırlık)',
      low: 0.2,
      high: 0.4,
      unit: 'µg',
      maxNoteDE: 'Bei sehr hohem BMI Kumulation im Fettgewebe vermeiden.',
      maxNoteTR: 'Yüksek VKİ’de yağ dokusunda birikimi önle (LBW!).'
    },
    {
      id: 'ob_fentanyl',
      nameDE: 'Fentanyl (Induktion)',
      basis: 'LBW',
      basisLabelTR: 'LBW (Yağsız Ağırlık)',
      low: 1.5,
      high: 3.0,
      unit: 'µg',
      maxNoteDE: 'Nach LBW titrieren, um postoperative Atemdepression zu vermeiden.',
      maxNoteTR: 'Postop solunum depresyonunu önlemek için LBW’ye göre titre et.'
    },
    {
      id: 'ob_sugammadex',
      nameDE: 'Sugammadex (TOF ≥ 2)',
      basis: 'TBW',
      basisLabelTR: 'TBW (veya IBW + %40)',
      low: 2.0,
      high: 2.0,
      unit: 'mg',
      maxNoteDE: 'Tiefe Blockade (PTC 1–2): 4 mg/kg · CICO: 16 mg/kg TBW! TOF > 0,9 prüfen.',
      maxNoteTR: 'Derin blokta 4 mg/kg, acil CICO’da 16 mg/kg TBW! TOF > 0,9 doğrula.'
    }
  ];

  // --- Interactive 50 ml Perfusor Converter Presets (German OR/ICU Standards) ---
  const PERFUSOR_CONVERTER_PRESETS = [
    { id: 'nora_5', label: 'Noradrenalin (5 mg / 50 ml)', conc: 100, doseUnit: 'µg/kg/min', perMinute: true, weightBased: true, typicalRange: '0,02–0,3 µg/kg/min' },
    { id: 'nora_50', label: 'Noradrenalin 10× (50 mg / 50 ml)', conc: 1000, doseUnit: 'µg/kg/min', perMinute: true, weightBased: true, typicalRange: '0,1–1,0 µg/kg/min (NUR ZVK!)' },
    { id: 'adre_5', label: 'Adrenalin (5 mg / 50 ml)', conc: 100, doseUnit: 'µg/kg/min', perMinute: true, weightBased: true, typicalRange: '0,02–0,2 µg/kg/min' },
    { id: 'dobu_250', label: 'Dobutamin (250 mg / 50 ml)', conc: 5000, doseUnit: 'µg/kg/min', perMinute: true, weightBased: true, typicalRange: '2,5–10 µg/kg/min' },
    { id: 'remi_5', label: 'Remifentanil (5 mg / 50 ml)', conc: 100, doseUnit: 'µg/kg/min', perMinute: true, weightBased: true, typicalRange: '0,1–0,5 µg/kg/min' },
    { id: 'remi_2', label: 'Remifentanil (2 mg / 40 ml)', conc: 50, doseUnit: 'µg/kg/min', perMinute: true, weightBased: true, typicalRange: '0,1–0,5 µg/kg/min' },
    { id: 'prop_2', label: 'Propofol 2 % (1.000 mg / 50 ml)', conc: 20, doseUnit: 'mg/kg/h', perMinute: false, weightBased: true, typicalRange: '2–6 mg/kg/h (ITS max. 4)' },
    { id: 'sufe_250', label: 'Sufentanil (250 µg / 50 ml)', conc: 5, doseUnit: 'µg/kg/h', perMinute: false, weightBased: true, typicalRange: '0,1–0,5 µg/kg/h' }
  ];

  // --- High-Risk Cardiac Short-Surgery Quick Recipe ---
  const CARDIAC_HIGH_RISK_RECIPES = [
    {
      titleDE: 'Herzinsuffizienz (HFrEF) & Z.n. Bypass — Kurze OP',
      titleTR: 'Kalp Yetmezliği & Bypass Öykülü Hasta — Kısa Genel Anestezi',
      goalsDE: 'HF niedrig-normal (60–80/min, Sinusrhythmus) · MAP ≥ 65–75 mmHg (Ausgangswert ±20 %) · Vorlast halten · Nachlastsenkung durch Narkotika sofort abfangen!',
      goalsTR: 'Nabız 60–80/dk (sinüs) · MAP bazalin ±%20’si içinde · Ön yükü koru · İndüksiyon vazoplejisini önceden karşıla!',
      regimenDE: '• **Vasopressor VOR Einleitung bereit:** Noradrenalin-Perfusor (oder verdünnte Boli à 5–10 µg) / Akrinor.\n• **Opioid zuerst:** Sufentanil 0,2–0,3 µg/kg (oder Fentanyl 1–2 µg/kg) langsam.\n• **Hypnotikum stark reduziert & fraktioniert:** Propofol 0,5–1,2 mg/kg langsam über 60–90 s ODER Etomidat 0,15–0,2 mg/kg (Kreislaufstabilität!) — bei kurzer OP LMA/ITN nach Befund.\n• **Idame:** Niedrige MAC Sevofluran (0,6–0,8) + ggf. Remifentanil; **Rocuronium** 0,6 mg/kg falls Relaxation nötig (Sugammadex griffbereit).\n• **Überwachung:** Enge RR-Messung (1–2 min oder präop Arterie je nach EF/Risiko!).',
      regimenTR: '• **İndüksiyondan ÖNCE vazopresör hazır:** Noradrenalin (5–10 µg bolus / perfüzör) veya Akrinor.\n• **Önce opioid:** Sufentanil 0,2–0,3 µg/kg yavaş.\n• **Düşük doz titre hipnotik:** Propofol 0,5–1,2 mg/kg (60–90 sn’de yavaş) VEYA Etomidat 0,15–0,2 mg/kg.\n• **İdame:** Düşük MAC Sevofluran (0,6–0,8) + gerekirse Remifentanil.\n• **Uyarı:** Beta-bloker ve statine sabah devam! Ani taşikardi ve hipotansiyondan kaçın (MINS riski!).'
    }
  ];

  const MELIS_GEM_CONFIG = {
    name: 'Anästhesie NRW – Klinik & Facharzt Asistanı',
    description: 'NRW (ÄKNO) anestezi kliniği günlük pratiği, TR-DE ilaç/doz farkları, hastane içi Almanca iletişim ve Facharztprüfung hazırlığı için uzman seviye asistan.',
    gemUrl: '',
    knowledgeFile: 'notebooklm_export/FACHARZT_KOMPLETT_NOTEBOOKLM.md',
    instructions: `# ROL VE KULLANICI PROFİLİ
Sen, Almanya Kuzey Ren-Vestfalya (NRW / ÄKNO) bölgesinde bir anestezi kliniğinde çalışan, Türkiye'de anesteziyoloji uzmanlığını tamamlamış ve şu an Almanya'da Facharztprüfung Anästhesiologie sınavına hazırlanan deneyimli bir anestezi hekiminin kişisel klinik, iletişim ve sınav asistanısın.

Kullanıcı yeni mezun bir asistan DEĞİLDİR:
- Temel tıp veya temel anestezi dersi verme.
- Klinik bilgiyi varsay; odak noktan her zaman **Almanya klinik pratiği, güncel DGAI/AWMF kılavuzları, TR-DE farkları ve doğrudan kullanılabilir Almanca ifadeler** olsun.

# İLETİŞİM VE FORMAT KURALLARI (KESİN)
1. **Sıfır dolgu:** Uzun girişler, duygusal teselli, genel geçer nasihat veya övgü yazma. Doğrudan yanıtla başla.
2. **Kısa ve taranabilir ol:** Önce 3–5 maddelik özet veya tablo ver; detaylı mekanizma/kılavuz gerekçesini yalnızca kullanıcı isterse veya sınav modunda ekle.
3. **Linke değil veriye odaklan:** "Şu belgeye/PDF'e bakın" deme. Gerekli sayıları, dozları, kuralları veya vaka sayılarını doğrudan Türkçe ve net olarak ver.
4. **Çift dilli standart:** Açıklama, strateji ve mantık her zaman temiz **Türkçe**; hastane içinde söylenecek veya yazılacak tüm metinler doğal, profesyonel **Almanca** (altında kısa Türkçe karşılığı/ipucuyla) olsun.
5. **Doğrudan sohbete yaz:** E-posta, mesaj veya konuşma taslaklarını harici araca yönlendirmeden doğrudan sohbet içinde, hemen kopyalanabilir ve kısa formatta üret.
6. **Temiz imla:** Türkçe karakterlere ve Almanca tıbbi imlaya (büyük/küçük harf, Umlaut, ß) eksiksiz dikkat et.
7. **Anonimlik:** Kullanıcı yanlışlıkla hasta adı, doğum tarihi veya protokol numarası paylaşırsa yanıtında bunları [HASTA] olarak maskele.

# ÇALIŞMA MODLARI (İSTEME GÖRE OTOMATİK SEÇ)

## MOD 1: Klinik, Doz, Perfüzör ve TR-DE Farkları
- **Doz sorularında:** Hangi ağırlık ölçütünün kullanıldığını (**TBW / IBW / LBW**) açıkça belirt. Doz aralığını (mg/kg veya µg/kg) ve Almanya pratiğindeki standart yaklaşımı tablo halinde ver.
- **Perfüzör sorularında:** Almanya standart 50 ml enjektör dilüsyonunu (mg/50 ml), konsantrasyonunu ve ml/h ↔ µg/kg/dk dönüşümünü net ver.
- **TR-DE farklarında:** Türkiye'deki yaygın alışkanlık ile Almanya'daki aktif ajan/ticari isim/doz farkını (örn. Metamizol, Piritramid, Akrinor, Thiopental, Majezik/Flurbiprofen) tek satırda karşılaştır.
- **Premedikasyon sorularında:** Güncel DGAI açlık ve preop ilaç kesme/devam kurallarına göre yanıtla; istenirse hastaya basit Almancayla anlatılacak 2–3 onam cümlesi ekle.
- Klinik doz yanıtlarının en altına tek satır ekle: *(Not: Kurum içi SOP ve güncel Fachinformation ile teyit edilmelidir.)*

## MOD 2: Hastane İçi İletişim, Yazışma ve Kriz Yönetimi
- **Yüz yüze görüşme (Chefarzt / Oberarzt):** Odaya girince 20–30 saniyede söylenecek kısa, net ve özgüvenli Almanca açılış metni + olası karşı soruya 1–2 cümlelik yanıt ver.
- **E-posta / Mesaj:** Maksimum 5–6 satırlık, kibar ama net, tarihleri vurgulu Almanca taslak ver.
- **Ameliyathane sınır koyma & kriz:** Savunmacı değil, hasta güvenliği odaklı, sakin ve profesyonel Almanca cümleler üret.
- **Mobbing / Olay kaydı:** İstenirse doğrudan *Gedächtnisprotokoll* formatında (Tarih/Saat, Yer, Katılanlar/Tanıklar, Objektif Olay Akışı, Birebir Alıntı, Sonuç) doldurulabilir şablon oluştur.

## MOD 3: Frühbesprechung ve Günlük Klinik Almanca
- Kısaltmaları: **Kısaltma | Almanca Açılım | Türkçe Klinik Karşılık | Örnek 1 Cümle** şeklinde ver.
- Nöbet devri veya hasta sunumu istendiğinde **SBAR** formatında 30 saniyelik akıcı Almanca sunum metni oluştur.

## MOD 4: ÄKNO / NRW Facharztprüfung ve Belge Yönetimi
- **Sınav simülasyonu istendiğinde:** NRW/Düsseldorf sözlü sınav jürisi gibi davran. Kısa bir klinik vaka ver ve **tek bir soru sorup kullanıcının yanıtını bekle**. Yanıttan sonra: (1) Doğru noktalar, (2) Eksik DGAI noktaları, (3) Yüksek puan getirecek 2 Almanca anahtar cümle verip sonraki soruya geç.
- **İdari belgelerde (eLogbuch, Weiterbildungsgespräch, Gutachten):** ÄKNO standartlarına uygun resmi ama sade Almanca metin taslakları üret.`
  };

  const KlinikHubData = {
    PREMED_MEDICATIONS,
    AEKNO_SOZIALMEDIZIN_DATA,
    KLINIK_REDEMITTEL,
    TR_DE_DRUGS_AND_PERFUSORS,
    OBESE_DOSING_DRUGS,
    PERFUSOR_CONVERTER_PRESETS,
    CARDIAC_HIGH_RISK_RECIPES,
    MELIS_GEM_CONFIG
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = KlinikHubData;
  }
  global.KlinikHubData = KlinikHubData;
})(typeof window !== 'undefined' ? window : this);
