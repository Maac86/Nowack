// ============================================================
// PERFIL DE ESTRÉS NOWACK - LÓGICA DE LA APLICACIÓN
// ============================================================

// ---- State ----
let currentSection = 0;
let responses = {};
let evalueeData = {};

// ---- Quick Entry State ----
let qeMode = 'paste';
let qeLoadedResponses = {}; // temp store until confirmed
let qeGridSection = 0;

// ---- Quick Entry Entry Point ----
function goToQuickEntry() {
    const name = document.getElementById('evalName').value.trim();
    const age = document.getElementById('evalAge').value;
    const gender = document.getElementById('evalGender').value;

    if (!name) { shakeElement(document.getElementById('evalName')); return; }
    if (!age || age < 15 || age > 80) { shakeElement(document.getElementById('evalAge')); return; }
    if (!gender) { shakeElement(document.getElementById('evalGender')); return; }

    evalueeData = {
        name,
        age: parseInt(age),
        gender,
        education: document.getElementById('evalEducation').value,
        occupation: document.getElementById('evalOccupation').value,
        date: document.getElementById('evalDate').value || new Date().toISOString().split('T')[0],
        evaluator: document.getElementById('evalEvaluator').value
    };

    qeLoadedResponses = {};
    qeMode = 'paste';
    showScreen('quickEntryScreen');
    initQuickEntry();
}

function initQuickEntry() {
    // Build scale reference chips
    buildScaleChips();
    // Build grid navigation
    buildGridNav();
    // Render first grid section
    renderGridSection(0);
    // Set active tab
    switchQEMode('paste');
}

function switchQEMode(mode) {
    qeMode = mode;
    document.querySelectorAll('.qe-tab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.qe-panel').forEach(p => p.classList.add('hidden'));
    document.getElementById('tab' + mode.charAt(0).toUpperCase() + mode.slice(1)).classList.add('active');
    document.getElementById('panel' + mode.charAt(0).toUpperCase() + mode.slice(1)).classList.remove('hidden');
}

// ---- All item IDs in order (1-123, excluding 103 which is not scored) ----
// Returns all item IDs in order 1-123 INCLUDING item 103 (which occupies slot 103 on the answer sheet but is not scored).
// Use for positional mapping of paste/CSV input.
function getAllItemIds() {
    const ids = [];
    SCALES.filter(s => !s.resultsOnly).forEach(scale => {
        scale.items.forEach(item => ids.push(item.id));
    });
    return ids.sort((a, b) => a - b);
}

// Returns scoreable item IDs (= getAllItemIds, since 103 not in data).
function getScoreableItemIds() {
    return getAllItemIds();
}

// Builds a 123-slot ID array inserting a placeholder 103 at position 103,
// used when user pastes 123 values (including a value for the R103 slot on the answer sheet).
function buildIdsWithSlot103() {
    const base = getAllItemIds(); // 122 items, max is 106 range then 107-123
    // Insert 103 between 102 and 104
    const result = [];
    for (const id of base) {
        if (id === 104 && !result.includes(103)) result.push(103); // insert slot before 104
        result.push(id);
    }
    return result; // 123 slots, position of 103 is slot index where 103 belongs
}

function getItemById(id) {
    for (const scale of SCALES) {
        const found = scale.items.find(i => i.id === id);
        if (found) return { item: found, scale };
    }
    return null;
}

function getValidRangeForItem(itemId) {
    const result = getItemById(itemId);
    if (!result) return [1, 5];
    const opts = RESPONSE_OPTIONS[result.scale.responseType];
    if (!opts || opts.length === 0) return [1, 5];
    return [opts[0].value, opts[opts.length - 1].value];
}

// ---- Scale reference chips ----
function buildScaleChips() {
    const container = document.getElementById('scaleChipsRef');
    if (!container) return;
    const visibleScales = SCALES.filter(s => !s.resultsOnly);
    let html = '';
    visibleScales.forEach(scale => {
        const ids = scale.items.map(i => i.id);
        const min = Math.min(...ids), max = Math.max(...ids);
        const opts = RESPONSE_OPTIONS[scale.responseType];
        const range = opts ? `${opts[0].value}–${opts[opts.length-1].value}` : '1–5';
        html += `<span class="qe-chip" title="${scale.name}">${scale.icon} R${min}–R${max} <em>[${range}]</em></span>`;
    });
    container.innerHTML = html;
}

// ---- PASTE MODE ----
function liveValidatePaste() {
    const raw = document.getElementById('pasteInput').value;
    const parsed = parsePasteInput(raw);
    const count = parsed.length;
    const countEl = document.getElementById('pasteCount');
    const statusEl = document.getElementById('pasteStatus');
    const btn = document.getElementById('btnProcessQE');

    countEl.textContent = `${count} / 123 valores ingresados`;
    countEl.className = 'qev-count' + (count >= 122 && count <= 123 ? ' complete' : count > 123 ? ' over' : '');

    if (count === 0) {
        statusEl.textContent = '';
        statusEl.className = 'qev-status';
        btn.disabled = true;
        hidePreview();
        return;
    }

    const errors = validateParsedValues(parsed);

    if (count < 122) {
        statusEl.textContent = `⚠ Faltan ${122 - count} valores (se aceptan 122 o 123 si incluye el slot R103)`;
        statusEl.className = 'qev-status warn';
        btn.disabled = true;
        hidePreview();
    } else if (count > 123) {
        statusEl.textContent = `⚠ Se ingresaron ${count - 123} valores de más`;
        statusEl.className = 'qev-status warn';
        btn.disabled = true;
        hidePreview();
    } else if (errors.length > 0) {
        statusEl.textContent = `✗ ${errors.length} valor(es) fuera de rango`;
        statusEl.className = 'qev-status error';
        btn.disabled = true;
        showPreviewFromParsed(parsed, errors);
    } else {
        statusEl.textContent = `✓ ${count} valores — listo para procesar`;
        statusEl.className = 'qev-status ok';
        btn.disabled = false;
        applyParsedToQE(parsed);
        showPreviewFromParsed(parsed, []);
    }
}

function parsePasteInput(raw) {
    // Accept comma, semicolon, space, tab, newline as separators
    return raw
        .split(/[\s,;\t\n\r]+/)
        .map(s => s.trim())
        .filter(s => s.length > 0)
        .map(s => parseInt(s, 10))
        .filter(n => !isNaN(n));
}

function validateParsedValues(parsed) {
    const allIds = getAllItemIds();         // 124 items incl. 103
    const scoreIds = getScoreableItemIds(); // 123 items
    // scoreIds has 122 items (no 103). getAllItemIds has 122 too (103 not in data).
    // If user pastes 123 values, they included a value for slot 103 — use positional mapping with a 123-slot array.
    const idList = (parsed.length <= 122) ? scoreIds : buildIdsWithSlot103();
    const errors = [];
    parsed.forEach((val, idx) => {
        const itemId = idList[idx];
        if (!itemId) return;
        if (itemId === 103) return; // not scored, skip range check
        const [min, max] = getValidRangeForItem(itemId);
        if (val < min || val > max) {
            errors.push({ idx, itemId, val, min, max });
        }
    });
    return errors;
}

function applyParsedToQE(parsed) {
    // getAllItemIds / getScoreableItemIds = 122 items (103 not in data).
    // If user provides 123 values, they included a slot for R103 from the answer sheet.
    // Use buildIdsWithSlot103() (123-slot array) and skip storing value at slot 103.
    const idList = (parsed.length <= 122) ? getScoreableItemIds() : buildIdsWithSlot103();
    qeLoadedResponses = {};
    parsed.forEach((val, idx) => {
        const itemId = idList[idx];
        if (itemId !== undefined && itemId !== 103) {
            qeLoadedResponses[itemId] = val;
        }
    });
}

function showPreviewFromParsed(parsed, errors) {
    const allIds = getAllItemIds();
    const section = document.getElementById('qePreviewSection');
    const grid = document.getElementById('qePreviewGrid');
    section.style.display = 'block';

    const errorSet = new Set(errors.map(e => e.idx));
    let html = '';
    parsed.forEach((val, idx) => {
        const itemId = allIds[idx];
        const isErr = errorSet.has(idx);
        html += `<div class="qe-prev-cell ${isErr ? 'err' : ''}" title="R${itemId}"><span class="qe-prev-id">R${itemId}</span><span class="qe-prev-val">${val}</span></div>`;
    });
    grid.innerHTML = html;
}

function hidePreview() {
    document.getElementById('qePreviewSection').style.display = 'none';
}

// ---- GRID MODE ----
function buildGridNav() {
    const nav = document.getElementById('gridScaleNav');
    if (!nav) return;
    const visibleScales = SCALES.filter(s => !s.resultsOnly);
    let html = '';
    visibleScales.forEach((scale, idx) => {
        html += `<button class="qe-grid-nav-btn ${idx === 0 ? 'active' : ''}" id="gnbtn-${idx}" onclick="renderGridSection(${idx})">${scale.icon} <span class="gnbtn-name">${scale.name.replace('Hábitos de Salud: ','').replace('Hábitos: ','').replace('Estilo de Afrontamiento: ','')}</span></button>`;
    });
    nav.innerHTML = html;
}

function renderGridSection(idx) {
    qeGridSection = idx;
    // Clear any leftover warning from previous section
    const existingWarn = document.getElementById('qeGridWarning');
    if (existingWarn) existingWarn.remove();
    // Update nav button states
    document.querySelectorAll('.qe-grid-nav-btn').forEach((btn, i) => btn.classList.toggle('active', i === idx));

    const visibleScales = SCALES.filter(s => !s.resultsOnly);
    const scale = visibleScales[idx];
    const opts = RESPONSE_OPTIONS[scale.responseType];
    const container = document.getElementById('gridContent');
    if (!container) return;

    let html = `<div class="qe-grid-scale-header">
      <span class="qe-grid-scale-icon">${scale.icon}</span>
      <span class="qe-grid-scale-name">${scale.name}</span>
      <span class="qe-grid-range">${opts[0].label} (${opts[0].value}) → ${opts[opts.length-1].label} (${opts[opts.length-1].value})</span>
    </div>`;

    html += '<div class="qe-grid-items">';
    scale.items.forEach(item => {
        const current = qeLoadedResponses[item.id];
        html += `<div class="qe-grid-item" id="qegi-${item.id}">
          <div class="qe-gi-num">R${item.id}</div>
          <div class="qe-gi-text">${item.text.length > 90 ? item.text.substring(0,90)+'…' : item.text}</div>
          <div class="qe-gi-opts">`;
        opts.forEach(opt => {
            const sel = current === opt.value;
            html += `<button class="qe-gi-btn ${sel ? 'sel' : ''}" onclick="setGridResponse(${item.id}, ${opt.value})" title="${opt.label}">${opt.value}</button>`;
        });
        html += `</div></div>`;
    });
    html += '</div>';

    // Navigation between grid sections
    const sectionMissing = scale.items.filter(item => item.id !== 103 && qeLoadedResponses[item.id] === undefined).length;
    const nextBtn = idx < visibleScales.length - 1
        ? `<button class="btn btn-secondary" onclick="gridNextSection(${idx})">${sectionMissing > 0 ? '⚠ ' : ''}Siguiente →</button>`
        : `<button class="btn btn-primary" onclick="finalizeGrid()">✓ Ver vista previa</button>`;
    html += `<div class="qe-grid-footer">
      ${idx > 0 ? `<button class="btn btn-ghost" onclick="renderGridSection(${idx-1})">← Anterior</button>` : '<span></span>'}
      <span class="qe-grid-progress">${countGridAnswered(visibleScales)} / ${QE_TOTAL_ITEMS} completados${sectionMissing > 0 ? ` · <span style="color:var(--warn)">Esta sección: ${sectionMissing} sin responder</span>` : ''}</span>
      ${nextBtn}
    </div>`;

    container.innerHTML = html;
}

function gridNextSection(idx) {
    const visibleScales = SCALES.filter(s => !s.resultsOnly);
    const scale = visibleScales[idx];
    const missing = scale.items.filter(item => item.id !== 103 && qeLoadedResponses[item.id] === undefined);

    if (missing.length > 0) {
        // Highlight missing items
        missing.forEach(item => {
            const el = document.getElementById(`qegi-${item.id}`);
            if (el) {
                el.style.border = '1px solid var(--warn)';
                el.style.background = 'var(--warn-dim)';
                setTimeout(() => {
                    el.style.border = '';
                    el.style.background = '';
                }, 3000);
            }
        });
        // Show inline warning then scroll to first missing
        const existing = document.getElementById('qeGridWarning');
        if (existing) existing.remove();
        const warn = document.createElement('div');
        warn.id = 'qeGridWarning';
        warn.className = 'qe-grid-warning';
        warn.innerHTML = `
            <span>⚠ Esta sección tiene <strong>${missing.length}</strong> respuesta(s) sin contestar (marcadas en amarillo).</span>
            <button class="banner-link" onclick="renderGridSection(${idx+1}); document.getElementById('qeGridWarning')?.remove();">Continuar de todas formas →</button>
        `;
        const gridContent = document.getElementById('gridContent');
        if (gridContent) gridContent.parentNode.insertBefore(warn, gridContent);
        // Scroll to first missing item
        const firstMissing = document.getElementById(`qegi-${missing[0].id}`);
        if (firstMissing) firstMissing.scrollIntoView({ behavior: 'smooth', block: 'center' });
    } else {
        renderGridSection(idx + 1);
    }
}

function setGridResponse(itemId, value) {
    qeLoadedResponses[itemId] = value;

    // Update buttons visual state
    const container = document.getElementById(`qegi-${itemId}`);
    if (container) {
        container.querySelectorAll('.qe-gi-btn').forEach(btn => {
            btn.classList.toggle('sel', parseInt(btn.textContent) === value);
        });
        // Clear the warning highlight on this item
        container.style.border = '';
        container.style.background = '';
    }

    // Check if current section still has missing items — if not, remove warning banner
    const visibleScales = SCALES.filter(s => !s.resultsOnly);
    const currentScale = visibleScales[qeGridSection];
    if (currentScale) {
        const stillMissing = currentScale.items.filter(
            item => item.id !== 103 && qeLoadedResponses[item.id] === undefined
        );
        if (stillMissing.length === 0) {
            const warn = document.getElementById('qeGridWarning');
            if (warn) warn.remove();
        }
    }

    // Update global progress and check if all done
    updateGridProgress();
}

// Total scoreable items = 122 (item 103 is NOT in data.js at all — it is skipped in the answer sheet)
const QE_TOTAL_ITEMS = 122;

function countGridAnswered(visibleScales) {
    let count = 0;
    visibleScales.forEach(scale => {
        scale.items.forEach(item => {
            if (item.id === 103) return; // skip non-scored item
            if (qeLoadedResponses[item.id] !== undefined) count++;
        });
    });
    return count;
}

function updateGridProgress() {
    const visibleScales = SCALES.filter(s => !s.resultsOnly);
    const total = countGridAnswered(visibleScales);
    const progressEl = document.querySelector('.qe-grid-progress');
    if (progressEl) progressEl.textContent = `${total} / ${QE_TOTAL_ITEMS} completados`;

    const btn = document.getElementById('btnProcessQE');
    if (total >= QE_TOTAL_ITEMS) {
        btn.disabled = false;
        showGridPreview();
    }
}

function finalizeGrid() {
    const visibleScales = SCALES.filter(s => !s.resultsOnly);
    const answered = countGridAnswered(visibleScales);
    const btn = document.getElementById('btnProcessQE');

    showGridPreview();

    if (answered < QE_TOTAL_ITEMS) {
        // Find missing sections and jump to first one
        const missingSections = getMissingSections(visibleScales);
        btn.disabled = true;

        // Show warning banner
        const existing = document.getElementById('qeGridWarning');
        if (existing) existing.remove();
        const warn = document.createElement('div');
        warn.id = 'qeGridWarning';
        warn.className = 'qe-grid-warning';
        warn.innerHTML = `
            <span>⚠ Faltan <strong>${QE_TOTAL_ITEMS - answered}</strong> respuestas en: ${missingSections.map(s=>s.icon+' '+s.shortName).join(', ')}</span>
            <button class="banner-link" onclick="renderGridSection(${missingSections[0].idx})">Ir a primera sección incompleta →</button>
        `;
        const gridContent = document.getElementById('gridContent');
        gridContent.parentNode.insertBefore(warn, gridContent);
        warn.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    } else {
        btn.disabled = false;
        const existing = document.getElementById('qeGridWarning');
        if (existing) existing.remove();
    }
}

function getMissingSections(visibleScales) {
    return visibleScales
        .map((scale, idx) => {
            const missing = scale.items.filter(item => item.id !== 103 && qeLoadedResponses[item.id] === undefined);
            return { scale, idx, missing, icon: scale.icon, shortName: scale.name.replace('Hábitos de Salud: ','').replace('Hábitos: ','').replace('Estilo de Afrontamiento: ','') };
        })
        .filter(s => s.missing.length > 0);
}

function showGridPreview() {
    const allIds = getScoreableItemIds(); // Only scoreable items (no 103)
    const section = document.getElementById('qePreviewSection');
    const grid = document.getElementById('qePreviewGrid');
    section.style.display = 'block';

    const missing = allIds.filter(id => qeLoadedResponses[id] === undefined);
    const titleEl = section.querySelector('.qe-preview-title');
    if (titleEl) {
        if (missing.length > 0) {
            titleEl.innerHTML = `<svg width="14" height="14" viewBox="0 0 14 14" fill="none"><path d="M7 2l5.5 10H1.5L7 2z" stroke="var(--warn)" stroke-width="1.3" fill="none"/><path d="M7 6v3M7 10.5v.5" stroke="var(--warn)" stroke-width="1.2" stroke-linecap="round"/></svg> <span style="color:var(--warn)">${missing.length} respuestas faltantes marcadas en amarillo</span>`;
        } else {
            titleEl.innerHTML = `<svg width="14" height="14" viewBox="0 0 14 14" fill="none"><path d="M2 7a5 5 0 1 1 10 0A5 5 0 0 1 2 7z" stroke="currentColor" stroke-width="1.3"/><path d="M4.5 7l2 2 3-3" stroke="var(--protect)" stroke-width="1.3" stroke-linecap="round"/></svg> Vista previa — todas las respuestas completadas`;
        }
    }

    let html = '';
    allIds.forEach(id => {
        const val = qeLoadedResponses[id];
        html += `<div class="qe-prev-cell ${val === undefined ? 'missing' : ''}" title="R${id}"><span class="qe-prev-id">R${id}</span><span class="qe-prev-val">${val !== undefined ? val : '?'}</span></div>`;
    });
    grid.innerHTML = html;
}

// ---- CSV/XLSX MODE ----
function downloadCSVTemplate() {
    const allIds = getAllItemIds();
    const header = allIds.map(id => `R${id}`).join(',');
    const blank  = allIds.map(() => '').join(',');
    const csv = header + '\n' + blank + '\n';
    const blob = new Blob([csv], { type: 'text/csv' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'plantilla_nowack.csv';
    a.click();
}

function handleFileSelect(event) {
    const file = event.target.files[0];
    if (file) processFile(file);
}

function handleFileDrop(event) {
    event.preventDefault();
    document.getElementById('dropZone').classList.remove('drag-over');
    const file = event.dataTransfer.files[0];
    if (file) processFile(file);
}

function processFile(file) {
    const statusEl = document.getElementById('fileStatus');
    statusEl.innerHTML = '<span class="qe-file-loading">⏳ Leyendo archivo...</span>';

    const reader = new FileReader();
    reader.onload = (e) => {
        try {
            let values = [];
            if (file.name.endsWith('.csv') || file.name.endsWith('.txt')) {
                const text = e.target.result;
                // Try to find row with most numeric values
                const rows = text.split('\n').map(r => r.trim()).filter(r => r.length > 0);
                for (const row of rows) {
                    const parsed = row.split(/[,;\t]/).map(s => parseInt(s.trim(), 10)).filter(n => !isNaN(n));
                    if (parsed.length >= 10) { values = parsed; }
                    if (values.length === 123) break;
                }
            } else {
                // Excel via SheetJS
                const data = new Uint8Array(e.target.result);
                const wb = XLSX.read(data, { type: 'array' });
                const ws = wb.Sheets[wb.SheetNames[0]];
                const json = XLSX.utils.sheet_to_json(ws, { header: 1 });
                // Try first row of data (skip header if non-numeric)
                for (const row of json) {
                    const parsed = row.map(c => parseInt(c, 10)).filter(n => !isNaN(n));
                    if (parsed.length >= 10) { values = parsed; }
                    if (values.length === 123) break;
                }
            }

            if (values.length === 0) {
                statusEl.innerHTML = '<span class="qe-file-error">✗ No se encontraron datos numéricos en el archivo.</span>';
                return;
            }

            // Trim to 123
            values = values.slice(0, 123);
            const errors = validateParsedValues(values);

            if (values.length < 123) {
                statusEl.innerHTML = `<span class="qe-file-warn">⚠ Solo se encontraron ${values.length} valores. Se necesitan 123.</span>`;
            } else if (errors.length > 0) {
                statusEl.innerHTML = `<span class="qe-file-warn">⚠ Archivo cargado con ${errors.length} valor(es) fuera de rango.</span>`;
            } else {
                statusEl.innerHTML = `<span class="qe-file-ok">✓ Archivo cargado correctamente — 123 valores.</span>`;
            }

            applyParsedToQE(values);
            showPreviewFromParsed(values, errors);
            document.getElementById('btnProcessQE').disabled = (values.length < 123 || errors.length > 0);

        } catch(err) {
            statusEl.innerHTML = `<span class="qe-file-error">✗ Error al leer el archivo: ${err.message}</span>`;
        }
    };

    if (file.name.endsWith('.csv') || file.name.endsWith('.txt')) {
        reader.readAsText(file);
    } else {
        reader.readAsArrayBuffer(file);
    }
}

// ---- PROCESS QUICK ENTRY ----
function processQuickEntry() {
    // For paste mode, re-apply from textarea
    if (qeMode === 'paste') {
        const raw = document.getElementById('pasteInput').value;
        const parsed = parsePasteInput(raw);
        if (parsed.length < 122 || parsed.length > 123) {
            alert('Por favor ingrese 122 valores (o 123 si incluye el reactivo 103 del cuadernillo).');
            return;
        }
        const errors = validateParsedValues(parsed);
        if (errors.length > 0) {
            alert(`Hay ${errors.length} valor(es) fuera de rango. Corrija antes de continuar.`);
            return;
        }
        applyParsedToQE(parsed);
    }

    // Verify we have enough responses
    const visibleScales = SCALES.filter(s => !s.resultsOnly);
    const answeredCount = countGridAnswered(visibleScales);
    if (answeredCount < QE_TOTAL_ITEMS) {
        const missing = QE_TOTAL_ITEMS - answeredCount;
        // If in grid mode, show the missing sections
        if (qeMode === 'grid') {
            finalizeGrid(); // this will show the warning and jump info
        } else {
            alert(`Faltan ${missing} respuestas por completar antes de generar los resultados.`);
        }
        return;
    }

    // Apply qeLoadedResponses into global responses
    responses = { ...qeLoadedResponses };
    currentSection = 0;

    // Show results screen FIRST so DOM elements (canvas) exist before Chart.js renders
    showScreen('resultsScreen');

    // Then generate results (charts need visible canvas)
    setTimeout(() => {
        try {
            generateResults();
        } catch(e) {
            console.error('Error generando resultados:', e);
            alert('Ocurrió un error al generar los resultados. Revise la consola para más detalles.');
        }
    }, 100);
}


function showScreen(screenId) {
    document.querySelectorAll('.screen').forEach(s => {
        s.classList.remove('active');
    });
    const screen = document.getElementById(screenId);
    if (screen) {
        screen.classList.add('active');
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }
}

// ---- Questionnaire Start ----
function startQuestionnaire() {
    const name = document.getElementById('evalName').value.trim();
    const age = document.getElementById('evalAge').value;
    const gender = document.getElementById('evalGender').value;

    if (!name) {
        shakeElement(document.getElementById('evalName'));
        return;
    }
    if (!age || age < 15 || age > 80) {
        shakeElement(document.getElementById('evalAge'));
        return;
    }
    if (!gender) {
        shakeElement(document.getElementById('evalGender'));
        return;
    }

    evalueeData = {
        name,
        age: parseInt(age),
        gender,
        education: document.getElementById('evalEducation').value,
        occupation: document.getElementById('evalOccupation').value,
        date: document.getElementById('evalDate').value || new Date().toISOString().split('T')[0],
        evaluator: document.getElementById('evalEvaluator').value
    };

    currentSection = 0;
    responses = {};

    buildProgressDots();
    renderSection(currentSection);
    showScreen('questionnaireScreen');
}

function shakeElement(el) {
    el.style.borderColor = 'var(--risk)';
    el.style.animation = 'shake 0.5s ease';
    el.focus();
    setTimeout(() => {
        el.style.borderColor = '';
        el.style.animation = '';
    }, 1000);
}

// ---- Progress ----
function buildProgressDots() {
    const container = document.getElementById('progressDots');
    container.innerHTML = '';
    const visibleScales = SCALES.filter(s => !s.resultsOnly);
    visibleScales.forEach((scale, idx) => {
        const dot = document.createElement('div');
        dot.className = 'progress-dot';
        dot.title = scale.name;
        dot.addEventListener('click', () => {
            if (idx <= currentSection) {
                navigateToSection(idx);
            }
        });
        container.appendChild(dot);
    });
}

function updateProgress() {
    const totalAnswered = Object.keys(responses).length;
    const totalItems = getTotalItems();
    const pct = Math.round((totalAnswered / totalItems) * 100);

    const visibleScales = SCALES.filter(s => !s.resultsOnly);
    document.getElementById('progressFill').style.width = pct + '%';
    document.getElementById('progressValue').textContent = pct + '%';
    document.getElementById('progressLabel').textContent =
        `Sección ${currentSection + 1} de ${visibleScales.length} — ${visibleScales[currentSection].name}`;

    // Update dots
    const dots = document.querySelectorAll('.progress-dot');
    dots.forEach((dot, idx) => {
        dot.classList.remove('completed', 'current');
        if (idx < currentSection) {
            dot.classList.add('completed');
        } else if (idx === currentSection) {
            dot.classList.add('current');
        }
        // Check if all items answered in a section
        const scale = visibleScales[idx];
        const allAnswered = scale.items.every(item => responses[item.id] !== undefined);
        if (allAnswered && idx !== currentSection) {
            dot.classList.add('completed');
        }
    });
}

// ---- Render Section ----
function renderSection(sectionIdx) {
    const visibleScales = SCALES.filter(s => !s.resultsOnly);
    const scale = visibleScales[sectionIdx];
    const container = document.getElementById('sectionContent');
    const options = RESPONSE_OPTIONS[scale.responseType];

    // Get specific instructions for each part based on the booklet
    const partsMap = {
        'estres': { title: "PARTE I", desc: "A continuación se le presenta una lista de seis categorías principales de estresores o \"problemas\" que la gente experimenta en su trabajo y en su vida personal." },
        'ejercicio': { title: "PARTE II", desc: "¿Con qué frecuencia estas afirmaciones lo describen en los últimos 3 meses?" },
        'descanso': { title: "PARTE II", desc: "¿Con qué frecuencia estas afirmaciones lo describen en los últimos 3 meses?" },
        'alimentacion': { title: "PARTE II", desc: "¿Con qué frecuencia estas afirmaciones lo describen en los últimos 3 meses?" },
        'prevencion': { title: "PARTE II", desc: "¿Con qué frecuencia estas afirmaciones lo describen en los últimos 3 meses?" },
        'arc': { title: "PARTE II", desc: "¿Con qué frecuencia estas afirmaciones lo describen en los últimos 3 meses?" },
        'apoyo_social': { title: "PARTE III", desc: "¿Con qué frecuencia estas personas se escapan de sus propias ocupaciones para hacerle a usted ya sea el trabajo o la vida personal más fáciles y satisfactorios?" },
        'tipo_a': { title: "PARTE IV", desc: "En los enunciados del 47 al 56 utilice la siguiente escala para indicar la frecuencia con que estas afirmaciones describen la forma en que usted actúa o se siente." },
        'fuerza_cognitiva': { title: "PARTE V", desc: "Los enunciados del 57 al 86 describen las creencias de la gente. ¿Qué tanto está de acuerdo o en desacuerdo con cada afirmación?" },
        'valoracion_positiva': { title: "PARTE VI", desc: "Aunque cada problema o estresor que experimentamos puede manejarse de manera diferente, la mayoría de nosotros emplea formas características para afrontarlos cada día." },
        'valoracion_negativa': { title: "PARTE VI", desc: "Aunque cada problema o estresor que experimentamos puede manejarse de manera diferente, la mayoría de nosotros emplea formas características para afrontarlos cada día." },
        'minimizacion': { title: "PARTE VI", desc: "Aunque cada problema o estresor que experimentamos puede manejarse de manera diferente, la mayoría de nosotros emplea formas características para afrontarlos cada día." },
        'concentracion_problema': { title: "PARTE VI", desc: "Aunque cada problema o estresor que experimentamos puede manejarse de manera diferente, la mayoría de nosotros emplea formas características para afrontarlos cada día." },
        'bienestar': { title: "PARTE VII", desc: "A continuación se presenta una lista de sentimientos y actitudes comunes que la gente experimenta. Indique la frecuencia con que ha experimentado cada uno en los últimos 3 meses." },
        'sesgo': { title: "PARTE VIII", desc: "En los enunciados 119 a 123 marque con una V para \"Verdadero\" o una F para \"Falso\"." }
    };

    const instr = partsMap[scale.id] || { title: "Escala", desc: "" };

    let html = `
    <div class="section-header">
      <div class="section-badge">${instr.title}</div>
      <div class="section-icon">${scale.icon}</div>
      <h2 class="section-title">${scale.name}</h2>
      <p class="section-description">${instr.desc}</p>
    </div>
  `;

    // Part II special scale for item 31
    // Part III subparts A, B
    // Part VIII V/F

    scale.items.forEach((item, idx) => {
        // Skip item 103 as per manual (not scored)
        if (item.id === 103) return;

        const answered = responses[item.id] !== undefined;

        // Handle Part III subheaders
        if (scale.id === 'apoyo_social') {
            if (item.id === 32) html += '<h3 class="subpart-title">A. Frecuencia de apoyo</h3>';
            if (item.id === 42) html += '<h3 class="subpart-title">B. Satisfacción con el apoyo</h3>';
        }

        let itemOptions = options;

        // Special case: Part II Item 31 (Cigarettes) has unique labels
        if (item.id === 31) {
            itemOptions = [
                { value: 1, label: 'Ninguno' },
                { value: 2, label: '1 a 4 cigarrillos' },
                { value: 3, label: '5 a 10 cigarrillos' },
                { value: 4, label: '11 a 20 cigarrillos' },
                { value: 5, label: 'Más de una cajetilla' }
            ];
        }

        html += `
      <div class="question-card ${answered ? 'answered' : ''}" id="qcard-${item.id}" style="animation-delay: ${idx * 60}ms">
        <div class="question-number">Reactivo ${item.id}</div>
        <div class="question-text">${item.text}</div>
        <div class="options-grid ${scale.responseType === 'validity' ? 'vf-grid' : ''}">
    `;

        itemOptions.forEach(opt => {
            const checked = responses[item.id] === opt.value;
            html += `
          <label class="option-label ${checked ? 'selected' : ''}" id="opt-${item.id}-${opt.value}">
            <input type="radio" name="q${item.id}" value="${opt.value}" 
              ${checked ? 'checked' : ''}
              onchange="selectOption(${item.id}, ${opt.value})">
            <span class="radio-custom"></span>
            ${opt.label}
          </label>
      `;
        });

        html += `
        </div>
      </div>
    `;
    });

    container.innerHTML = html;

    // Update navigation buttons
    document.getElementById('btnPrev').style.visibility = sectionIdx === 0 ? 'hidden' : 'visible';
    const btnNext = document.getElementById('btnNext');
    if (sectionIdx === SCALES.length - 1) {
        btnNext.textContent = '✓ Finalizar y Ver Resultados';
        btnNext.onclick = finishQuestionnaire;
    } else {
        btnNext.textContent = 'Siguiente →';
        btnNext.onclick = nextSection;
    }

    updateProgress();
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

// ---- Select Option ----
function selectOption(itemId, value) {
    responses[itemId] = value;

    // Update visual state
    const card = document.getElementById(`qcard-${itemId}`);
    if (card) card.classList.add('answered');

    // Update all option labels for this question
    const options = RESPONSE_OPTIONS[getCurrentScale().responseType];
    options.forEach(opt => {
        const label = document.getElementById(`opt-${itemId}-${opt.value}`);
        if (label) {
            label.classList.toggle('selected', opt.value === value);
        }
    });

    updateProgress();
}

function getCurrentScale() {
    const visibleScales = SCALES.filter(s => !s.resultsOnly);
    return visibleScales[currentSection];
}

// ---- Validation ----
function showValidationError(unansweredIds) {
    // Remove previous error banner if any
    const prev = document.getElementById('validationBanner');
    if (prev) prev.remove();

    // Highlight unanswered cards
    unansweredIds.forEach(id => {
        const card = document.getElementById(`qcard-${id}`);
        if (card) {
            card.classList.add('unanswered-error');
            card.addEventListener('animationend', () => {
                card.classList.remove('unanswered-error');
            }, { once: true });
        }
    });

    // Create banner
    const banner = document.createElement('div');
    banner.id = 'validationBanner';
    banner.innerHTML = `
        <span>⚠️ Por favor responde <strong>${unansweredIds.length}</strong> pregunta${unansweredIds.length > 1 ? 's' : ''} sin contestar antes de continuar.</span>
        <button onclick="scrollToFirstUnanswered(${JSON.stringify(unansweredIds)})" class="banner-link">Ver primera →</button>
    `;
    banner.className = 'validation-banner';

    const navButtons = document.getElementById('navButtons');
    navButtons.parentNode.insertBefore(banner, navButtons);

    // Auto-remove after 6s
    setTimeout(() => {
        if (banner.parentNode) banner.remove();
    }, 6000);
}

function scrollToFirstUnanswered(ids) {
    const first = document.getElementById(`qcard-${ids[0]}`);
    if (first) {
        first.scrollIntoView({ behavior: 'smooth', block: 'center' });
        first.classList.add('unanswered-pulse');
        setTimeout(() => first.classList.remove('unanswered-pulse'), 1500);
    }
}

// ---- Navigation ----
function nextSection() {
    const visibleScales = SCALES.filter(s => !s.resultsOnly);
    const scale = visibleScales[currentSection];

    // Filter out item 103 (not scored, matches renderSection logic)
    const scoredItems = scale.items.filter(item => item.id !== 103);
    const unanswered = scoredItems.filter(item => responses[item.id] === undefined);

    if (unanswered.length > 0) {
        showValidationError(unanswered.map(i => i.id));
        return;
    }

    // Remove validation banner if exists
    const banner = document.getElementById('validationBanner');
    if (banner) banner.remove();

    if (currentSection < visibleScales.length - 1) {
        currentSection++;
        renderSection(currentSection);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
        showScreen('resultsScreen');
        setTimeout(() => { generateResults(); }, 100);
    }
}

function prevSection() {
    if (currentSection > 0) {
        currentSection--;
        renderSection(currentSection);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }
}

function navigateToSection(idx) {
    currentSection = idx;
    renderSection(currentSection);
}

// ---- Finish Questionnaire ----
function finishQuestionnaire() {
    const visibleScales = SCALES.filter(s => !s.resultsOnly);
    const scale = visibleScales[currentSection];
    const scoredItems = scale.items.filter(item => item.id !== 103);
    const unanswered = scoredItems.filter(item => responses[item.id] === undefined);

    if (unanswered.length > 0) {
        showValidationError(unanswered.map(i => i.id));
        return;
    }

    showScreen('resultsScreen');
    setTimeout(() => { generateResults(); }, 100);
}

// ---- Generate Results ----
function generateResults() {
    const results = [];

    SCALES.forEach(scale => {
        let rawScore = 0;
        let answeredItems = 0;

        scale.items.forEach(item => {
            // Reactivo 103 no se califica en ninguna escala (Manual Nowack, Cuadro 4, nota p.17)
            if (item.id === 103) return;

            const val = responses[item.id];
            if (val !== undefined && val !== null) {
                let actualVal = val;
                // Manejo de ítems de calificación inversa
                if (scale.invertedItems && scale.invertedItems.includes(item.id)) {
                    // Escala de validez (V/F): rango 1-2, inversión: 3 - val
                    // Resto de escalas (1-5): inversión: 6 - val
                    const max = scale.responseType === 'validity' ? 3 : 6;
                    actualVal = max - val;
                }
                rawScore += actualVal;
                answeredItems++;
            }
        });

        if (answeredItems > 0) {
            // CORRECCIÓN: se divide entre answeredItems (no entre scale.items.length)
            // para obtener el promedio correcto cuando hay ítems sin respuesta.
            // El manual indica usar el valor de mediana para ítems sin respuesta;
            // esta implementación equivale funcionalmente cuando todos responden.
            const tScore = calculateTScore(rawScore, answeredItems, scale.id);
            const percentile = tScoreToPercentile(tScore);
            const category = getCategory(tScore);
            const risk = getRiskInterpretation(scale.id, tScore, category);

            results.push({
                id: scale.id,
                name: scale.name,
                icon: scale.icon,
                rawScore: rawScore,
                maxScore: scale.responseType === 'validity' ? scale.items.length * 2 : scale.items.length * 5,
                tScore,
                percentile,
                category,
                risk,
                isControl: scale.isControl || false
            });
        }
    });

    // Calculate "Hábitos de Salud" composite indicator
    const habitScales = results.filter(r => ['ejercicio', 'descanso', 'alimentacion', 'prevencion', 'arc'].includes(r.id));
    if (habitScales.length > 0) {
        // We average the T-scores for the global indicator
        const totalT = habitScales.reduce((sum, r) => sum + r.tScore, 0) / habitScales.length;
        const totalPerc = tScoreToPercentile(totalT);
        const totalCat = getCategory(totalT);
        const totalRisk = getRiskInterpretation('habitos_total', totalT, totalCat);

        const totalScale = SCALES.find(s => s.id === 'habitos_total');
        if (totalScale) {
            // Average raw score on 1-5 basis
            const avgRaw = habitScales.reduce((sum, r) => sum + (r.rawScore / (r.maxScore / 5)), 0) / habitScales.length;
            results.push({
                id: totalScale.id,
                name: totalScale.name,
                icon: totalScale.icon,
                rawScore: avgRaw,
                maxScore: 5,
                tScore: totalT,
                percentile: totalPerc,
                category: totalCat,
                risk: totalRisk,
                isControl: false
            });
        }
    }

    // Sort results to match SCALES order
    results.sort((a, b) => {
        const indexA = SCALES.findIndex(s => s.id === a.id);
        const indexB = SCALES.findIndex(s => s.id === b.id);
        return indexA - indexB;
    });

    const inrResult = calculateINR(responses);

    // Store results globally for conclusion
    window._lastResults = results;

    // Filter results for different UI components
    renderSummaryStats(results);
    renderProfileChart(results);
    renderRadarChart(results);
    renderScaleDetails(results);
    renderScoreTable(results);
    renderINR(inrResult);
    renderResultsHeader();
    renderConclusion(results);
}


function renderResultsHeader() {
    const nameEl = document.getElementById('resultsName');
    const dateEl = document.getElementById('resultsDate');
    const stampEl = document.getElementById('printDateStamp');

    if (nameEl) nameEl.textContent = `${evalueeData.name} — ${evalueeData.age} años`;

    const dateStr = `Fecha: ${formatDate(evalueeData.date)}${evalueeData.evaluator ? ' | Evaluador: ' + evalueeData.evaluator : ''}`;
    if (dateEl) dateEl.textContent = dateStr;

    // Populate print-only header
    if (stampEl) {
        const today = new Date();
        const formatted = today.toLocaleDateString('es-MX', { year:'numeric', month:'long', day:'numeric' });
        stampEl.textContent = `Fecha de impresión: ${formatted}`;
    }
}

function formatDate(dateStr) {
    if (!dateStr) return 'No especificada';
    const parts = dateStr.split('-');
    if (parts.length === 3) {
        return `${parts[2]}/${parts[1]}/${parts[0]}`;
    }
    return dateStr;
}

// ---- Summary Stats ----
function renderSummaryStats(results) {
    const riskCount = results.filter(r => r.risk.type === 'risk' && !r.isControl).length;
    const protectionCount = results.filter(r => r.risk.type === 'protection' && !r.isControl).length;
    const avgTScore = Math.round(
        results.filter(r => !r.isControl).reduce((sum, r) => sum + r.tScore, 0) /
        results.filter(r => !r.isControl).length
    );

    const container = document.getElementById('summaryStats');
    container.innerHTML = `
    <div class="stat-card">
      <div class="stat-value">${avgTScore}</div>
      <div class="stat-label">Punt. T Promedio</div>
    </div>
    <div class="stat-card">
      <div class="stat-value" style="background: linear-gradient(135deg, #34d399, #2dd4bf); -webkit-background-clip: text; -webkit-text-fill-color: transparent;">${protectionCount}</div>
      <div class="stat-label">Factores Protectores</div>
    </div>
    <div class="stat-card">
      <div class="stat-value" style="background: linear-gradient(135deg, #f87171, #fbbf24); -webkit-background-clip: text; -webkit-text-fill-color: transparent;">${riskCount}</div>
      <div class="stat-label">Alertas de Riesgo</div>
    </div>
    <div class="stat-card">
      <div class="stat-value">${getTotalItems()}</div>
      <div class="stat-label">Reactivos Contestados</div>
    </div>
  `;
}

// ---- Profile Chart (Bar) ----
function renderProfileChart(results) {
    const ctx = document.getElementById('profileChart').getContext('2d');
    const mainResults = results.filter(r => !r.isControl);

    const colors = mainResults.map(r => {
        if (r.risk.type === 'risk') return 'rgba(249,96,96,0.75)';
        if (r.risk.type === 'protection') return 'rgba(46,214,161,0.75)';
        return 'rgba(246,185,59,0.75)';
    });

    const borderColors = mainResults.map(r => {
        if (r.risk.type === 'risk') return '#f96060';
        if (r.risk.type === 'protection') return '#2ed6a1';
        return '#f6b93b';
    });

    if (window.profileChartInstance) window.profileChartInstance.destroy();

    window.profileChartInstance = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: mainResults.map(r => r.name.replace('Hábitos de Salud: ', '').replace('Estilo de Afrontamiento: ', '')),
            datasets: [{
                label: 'Puntuación T',
                data: mainResults.map(r => r.tScore),
                backgroundColor: colors,
                borderColor: borderColors,
                borderWidth: 2,
                borderRadius: 6,
                borderSkipped: false
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                y: {
                    min: 20,
                    max: 80,
                    ticks: {
                        color: '#506080',
                        font: { family: 'Figtree', size: 11 },
                        stepSize: 10
                    },
                    grid: {
                        color: 'rgba(255,255,255,0.05)'
                    },
                    border: { color: 'rgba(255,255,255,0.06)' }
                },
                x: {
                    ticks: {
                        color: '#506080',
                        font: { family: 'Figtree', size: 10 },
                        maxRotation: 45,
                        minRotation: 30
                    },
                    grid: { display: false },
                    border: { color: 'rgba(255,255,255,0.06)' }
                }
            },
            plugins: {
                legend: { display: false },
                tooltip: {
                    backgroundColor: 'rgba(13, 20, 36, 0.97)',
                    titleFont: { family: 'Instrument Serif', size: 14 },
                    bodyFont: { family: 'Figtree' },
                    padding: 14,
                    cornerRadius: 10,
                    borderColor: 'rgba(255,255,255,0.08)',
                    borderWidth: 1,
                    callbacks: {
                        afterLabel: function (ctx) {
                            const r = mainResults[ctx.dataIndex];
                            return `Percentil: ${r.percentile}\nCategoría: ${r.category.label}\n${r.risk.icon} ${r.risk.label}`;
                        }
                    }
                }
            },
            animation: {
                duration: 1200,
                easing: 'easeOutQuart'
            }
        }
    });

    // Add reference line at T=50
    const chartArea = window.profileChartInstance;
    const originalDraw = chartArea.draw;
    chartArea.draw = function () {
        originalDraw.apply(this, arguments);
        const yScale = this.scales.y;
        const xScale = this.scales.x;
        const y = yScale.getPixelForValue(50);
        const ctxDraw = this.ctx;
        ctxDraw.save();
        ctxDraw.beginPath();
        ctxDraw.setLineDash([5, 5]);
        ctxDraw.moveTo(xScale.left, y);
        ctxDraw.lineTo(xScale.right, y);
        ctxDraw.strokeStyle = 'rgba(255,255,255,0.2)';
        ctxDraw.lineWidth = 1.5;
        ctxDraw.stroke();
        ctxDraw.restore();
    };
}

// ---- Radar Chart ----
function renderRadarChart(results) {
    const ctx = document.getElementById('radarChart').getContext('2d');
    const mainResults = results.filter(r => !r.isControl);

    if (window.radarChartInstance) window.radarChartInstance.destroy();

    window.radarChartInstance = new Chart(ctx, {
        type: 'radar',
        data: {
            labels: mainResults.map(r => r.name.replace('Hábitos de Salud: ', '').replace('Estilo de Afrontamiento: ', '')),
            datasets: [{
                label: 'Puntuación T',
                data: mainResults.map(r => r.tScore),
                backgroundColor: 'rgba(99, 102, 241, 0.15)',
                borderColor: 'rgba(99, 102, 241, 0.8)',
                borderWidth: 2,
                pointBackgroundColor: mainResults.map(r => {
                    if (r.risk.type === 'risk') return '#f87171';
                    if (r.risk.type === 'protection') return '#34d399';
                    return '#fbbf24';
                }),
                pointBorderColor: '#fff',
                pointBorderWidth: 1,
                pointRadius: 5,
                pointHoverRadius: 8
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            scales: {
                r: {
                    min: 20,
                    max: 80,
                    ticks: {
                        color: '#506080',
                        backdropColor: 'transparent',
                        font: { size: 10 },
                        stepSize: 10
                    },
                    grid: {
                        color: 'rgba(255,255,255,0.05)'
                    },
                    pointLabels: {
                        color: '#8fa8d0',
                        font: { family: 'Figtree', size: 10 }
                    },
                    angleLines: {
                        color: 'rgba(255,255,255,0.05)'
                    }
                }
            },
            plugins: {
                legend: { display: false },
                tooltip: {
                    backgroundColor: 'rgba(13, 20, 36, 0.97)',
                    titleFont: { family: 'Instrument Serif', size: 14 },
                    bodyFont: { family: 'Figtree' },
                    padding: 14,
                    cornerRadius: 10,
                    borderColor: 'rgba(255,255,255,0.08)',
                    borderWidth: 1
                }
            },
            animation: {
                duration: 1500,
                easing: 'easeOutQuart'
            }
        }
    });
}

// ---- Scale Detail Cards ----
function renderScaleDetails(results) {
    const container = document.getElementById('scaleDetails');
    let html = '';

    results.forEach(r => {
        const barWidth = ((r.tScore - 20) / 60) * 100;
        const barColor = r.risk.type === 'risk'
            ? 'linear-gradient(90deg, #f87171, #fbbf24)'
            : r.risk.type === 'protection'
                ? 'linear-gradient(90deg, #34d399, #2dd4bf)'
                : 'linear-gradient(90deg, #fbbf24, #f59e0b)';

        const interpretation = getScaleInterpretation(r);

        html += `
      <div class="scale-detail-card">
        <div class="scale-detail-header">
          <div class="scale-detail-name">
            <span>${r.icon}</span>
            <span>${r.name}</span>
          </div>
          <span class="risk-badge ${r.risk.type}">${r.risk.icon} ${r.risk.label}</span>
        </div>
        <div class="scale-detail-bar-container">
          <div class="scale-detail-bar" style="width: ${barWidth}%; background: ${barColor};"></div>
        </div>
        <div class="scale-detail-scores">
          <span>P. Natural: ${typeof r.rawScore === 'number' ? r.rawScore.toFixed(1) : r.rawScore}/${r.maxScore}</span>
          <span>T: ${r.tScore.toFixed(0)} | Percentil: ${r.percentile}</span>
          <span class="category-badge" style="background: ${r.category.color}20; color: ${r.category.color}; border: 1px solid ${r.category.color}40;">${r.category.label}</span>
        </div>
        <div class="scale-detail-interpretation">${interpretation}</div>
      </div>
    `;
    });

    container.innerHTML = html;
}

function getScaleInterpretation(result) {
    const interpretations = {
        estres: {
            risk: 'Se reporta un nivel elevado de estrés cotidiano. Se recomienda implementar estrategias de manejo del estrés y evaluar las fuentes principales de tensión.',
            protection: 'El nivel de estrés cotidiano se encuentra dentro de rangos manejables. Continúe practicando sus estrategias actuales de manejo.',
            neutral: 'El nivel de estrés se encuentra dentro del promedio. Monitorear cualquier cambio significativo.'
        },
        ejercicio: {
            risk: 'La actividad física es insuficiente. Se recomienda incrementar gradualmente el ejercicio para mejorar la resistencia al estrés.',
            protection: 'Se mantiene un buen nivel de actividad física, lo cual es un importante factor protector ante el estrés.',
            neutral: 'La actividad física se encuentra en un nivel moderado. Considere incrementarla para obtener mayores beneficios.'
        },
        descanso: {
            risk: 'Los patrones de sueño y descanso son inadecuados. La falta de descanso puede aumentar la vulnerabilidad al estrés.',
            protection: 'Los hábitos de descanso y sueño son adecuados, contribuyendo positivamente a la resistencia al estrés.',
            neutral: 'Los hábitos de sueño son moderados. Considere optimizar su rutina de descanso.'
        },
        alimentacion: {
            risk: 'Los hábitos alimenticios requieren atención. Una nutrición deficiente puede exacerbar los efectos del estrés.',
            protection: 'Se mantienen hábitos alimenticios saludables que contribuyen al bienestar general.',
            neutral: 'Los hábitos alimenticios son aceptables. Pequeñas mejoras podrían dar beneficios adicionales.'
        },
        prevencion: {
            risk: 'Las conductas preventivas de salud son insuficientes. Se recomienda adoptar más medidas de autocuidado.',
            protection: 'Se practican adecuadas conductas preventivas de salud, lo cual protege contra factores de riesgo.',
            neutral: 'Las conductas preventivas son moderadas. Reforzar hábitos de autocuidado sería beneficioso.'
        },
        arc: {
            risk: 'Se detecta un consumo potencialmente riesgoso de sustancias. Se recomienda evaluación especializada y considerar reducir el consumo.',
            protection: 'El consumo de sustancias se encuentra en niveles bajos, lo cual es un factor protector para la salud.',
            neutral: 'El consumo de sustancias se encuentra en niveles moderados. Se recomienda mantener o reducir el consumo.'
        },
        apoyo_social: {
            risk: 'La red de apoyo social es percibida como insuficiente. Fortalecer las relaciones interpersonales es crucial para el manejo del estrés.',
            protection: 'Se cuenta con una sólida red de apoyo social, lo cual es uno de los factores protectores más importantes contra el estrés.',
            neutral: 'La red de apoyo social es moderada. Considere fortalecer sus conexiones interpersonales.'
        },
        tipo_a: {
            risk: 'Se identifican patrones significativos de conducta Tipo A (urgencia, competitividad, hostilidad). Estos patrones pueden aumentar el riesgo cardiovascular.',
            protection: 'Los patrones de conducta Tipo A son bajos, lo cual reduce el riesgo asociado al estrés crónico.',
            neutral: 'Se presentan algunos rasgos de conducta Tipo A dentro del promedio.'
        },
        fuerza_cognitiva: {
            risk: 'La fortaleza cognitiva presenta áreas de oportunidad. Desarrollar creencias de control, compromiso y desafío puede fortalecer la resiliencia.',
            protection: 'Se demuestra una sólida fortaleza cognitiva con buenas creencias de control y compromiso, lo cual protege contra los efectos del estrés.',
            neutral: 'La fortaleza cognitiva se encuentra en niveles promedio.'
        },
        valoracion_positiva: {
            risk: 'La tendencia a la valoración positiva es baja. Desarrollar la capacidad de reinterpretar situaciones positivamente puede mejorar el afrontamiento.',
            protection: 'Se utiliza efectivamente la valoración positiva como estrategia de afrontamiento.',
            neutral: 'La valoración positiva se utiliza moderadamente. Reforzar esta habilidad puede ser beneficioso.'
        },
        valoracion_negativa: {
            risk: 'Se presenta una alta tendencia a la valoración negativa. Este patrón de pensamiento puede incrementar la percepción de estrés.',
            protection: 'La tendencia a la valoración negativa es baja, lo cual es un factor protector importante.',
            neutral: 'La valoración negativa se presenta en niveles moderados.'
        },
        minimizacion: {
            risk: 'La minimización de amenazas es baja. Aunque puede ser adaptativo enfrentar los problemas, cierto grado de distanciamiento puede ser útil.',
            protection: 'Se utiliza la minimización de amenazas de manera adaptativa como estrategia de afrontamiento.',
            neutral: 'La minimización de amenazas se utiliza en niveles moderados.'
        },
        concentracion_problema: {
            risk: 'Las estrategias de concentración en el problema son poco utilizadas. Desarrollar habilidades de resolución activa puede mejorar el afrontamiento.',
            protection: 'Se emplean efectivamente estrategias de concentración en el problema, lo cual es una forma activa y adaptativa de afrontar el estrés.',
            neutral: 'Las estrategias de concentración en el problema se utilizan moderadamente.'
        },
        bienestar: {
            risk: 'El bienestar psicológico se reporta como bajo. Se recomienda evaluación adicional y considerar apoyo profesional.',
            protection: 'El bienestar psicológico es alto, indicando satisfacción general con la vida y equilibrio emocional.',
            neutral: 'El bienestar psicológico se encuentra dentro del promedio.'
        },
        sesgo: {
            risk: 'Se detecta un bajo nivel de deseabilidad social en las respuestas.',
            protection: 'Se detecta una alta tendencia a responder de manera socialmente deseable. Las puntuaciones deben interpretarse con precaución.',
            neutral: 'El nivel de sesgo de respuesta se encuentra dentro de lo esperado.'
        },
        habitos_total: {
            risk: 'El perfil global de hábitos de salud indica áreas de riesgo importantes. Se recomienda una revisión integral de sus rutinas de ejercicio, descanso y alimentación.',
            protection: 'Usted mantiene un estilo de vida saludable y equilibrado, lo cual actúa como un escudo protector fundamental contra el impacto del estrés.',
            neutral: 'Sus hábitos de salud son moderados. Identifique y fortalezca aquellos que están por debajo del promedio para mejorar su resiliencia.'
        }
    };

    const scaleInterp = interpretations[result.id];
    if (scaleInterp) {
        return scaleInterp[result.risk.type] || scaleInterp.neutral;
    }
    return 'Interpretación no disponible para esta escala.';
}

// ---- Score Table ----
function renderScoreTable(results) {
    const tbody = document.getElementById('scoreTableBody');
    let html = '';

    results.forEach(r => {
        html += `
      <tr>
        <td>
          <div class="scale-name-cell">
            <span class="scale-emoji">${r.icon}</span>
            <span>${r.name}</span>
          </div>
        </td>
        <td>${typeof r.rawScore === 'number' ? r.rawScore.toFixed(1) : r.rawScore}</td>
        <td><strong>${r.tScore}</strong></td>
        <td>${r.percentile}</td>
        <td>
          <span class="category-badge" style="background: ${r.category.color}20; color: ${r.category.color};">
            ${r.category.label}
          </span>
        </td>
        <td>
          <span class="risk-badge ${r.risk.type}">
            ${r.risk.icon} ${r.risk.label}
          </span>
        </td>
      </tr>
    `;
    });

    tbody.innerHTML = html;
}

// ---- INR (Índice de Inconsistencia en las Respuestas) ----
// Umbrales según Manual Nowack p.14:
//   < 3 pares inconsistentes → válido
//   = 3 pares → 68% prob. de respuesta no basada en contenido → precaución
//   ≥ 4 pares → 98% prob. de inconsistencia → resultado no interpretable
function renderINR(inr) {
    const card = document.getElementById('inrCard');
    if (!card) return;
    card.className = `inr-card ${inr.isValid ? 'valid' : 'invalid'}`;
    document.getElementById('inrMessage').innerHTML = `
        <div class="validity-info">
            <span class="validity-count">Pares inconsistentes: ${inr.count} de ${inr.total}</span>
            <p class="validity-status">${inr.message}</p>
        </div>
    `;
}

// ---- Conclusion (100% local, sin API) ----
function renderConclusion(results) {
    const main = results.filter(r => !r.isControl);
    const byId = Object.fromEntries(main.map(r => [r.id, r]));
    const risks = main.filter(r => r.risk.type === 'risk');
    const prots = main.filter(r => r.risk.type === 'protection');
    const avgT = Math.round(main.reduce((s, r) => s + r.tScore, 0) / main.length);
    const nombre = evalueeData.name || 'El evaluado';

    const estres = byId['estres'], bien = byId['bienestar'], hab = byId['habitos_total'];
    const vp = byId['valoracion_positiva'], vn = byId['valoracion_negativa'];
    const min = byId['minimizacion'], cp = byId['concentracion_problema'];
    const ta = byId['tipo_a'], fc = byId['fuerza_cognitiva'];
    const ej = byId['ejercicio'], des = byId['descanso'], ali = byId['alimentacion'];
    const prev = byId['prevencion'], arc = byId['arc'], as_ = byId['apoyo_social'];

    // ── Helpers ──
    const Tn = r => r ? Math.round(r.tScore) : null;
    const esRiesgo = r => r && r.risk.type === 'risk';
    const esProtector = r => r && r.risk.type === 'protection';

    // ── PÁRRAFO 1: Síntesis global con lectura integrada ──
    let p1 = `${nombre} presenta una puntuación T promedio de <strong>${avgT}</strong> en el Perfil de Estrés, `;
    if (avgT >= 60) {
        p1 += `ubicándose claramente por encima del promedio poblacional. Este nivel refleja una carga de estrés sostenida que está impactando de forma activa en su funcionamiento cotidiano y que requiere atención inmediata.`;
    } else if (avgT >= 57) {
        p1 += `situándose por encima del promedio poblacional. Esta puntuación indica que la experiencia acumulada de estrés supera lo esperado para su grupo de referencia y merece atención preventiva.`;
    } else if (avgT <= 40) {
        p1 += `situándose por debajo del promedio, lo que refleja un manejo global favorable de los estresores y una salud psicológica que, en términos generales, no representa una preocupación clínica inmediata.`;
    } else if (avgT <= 43) {
        p1 += `dentro del rango promedio bajo, lo que indica un funcionamiento psicológico relativamente estable sin vulnerabilidades globales marcadas.`;
    } else {
        p1 += `dentro del rango normativo esperado para la población general, lo que sugiere un funcionamiento psicológico sin alteraciones clínicamente significativas a nivel global.`;
    }

    // Estrés específico
    if (estres) {
        if (esRiesgo(estres)) {
            p1 += ` No obstante, el nivel de estrés cotidiano es <strong>elevado</strong> (T=${Tn(estres)}, Pctl ${estres.percentile}), lo que indica que ${nombre} percibe una carga de tensión significativamente mayor que la mayoría de la población. `;
            if (esRiesgo(arc)) p1 += `Esta tensión se ve agravada por el uso de sustancias como mecanismo de alivio (Conglomerado ARC T=${Tn(arc)}), lo cual no solo es ineficaz a largo plazo sino que añade un factor de riesgo adicional para la salud. `;
            else if (esRiesgo(vn)) p1 += `La tendencia a interpretar los eventos desde una perspectiva negativa (T=${Tn(vn)}) amplifica la intensidad con la que se experimenta dicho estrés. `;
        } else if (esProtector(estres)) {
            p1 += ` El nivel de estrés cotidiano se encuentra en un rango protector (T=${Tn(estres)}), lo que sugiere que ${nombre} cuenta con una buena tolerancia a las demandas del entorno. `;
        } else {
            p1 += ` El estrés cotidiano se ubica en un nivel <strong>promedio</strong> (T=${Tn(estres)}), sin constituir por sí solo una señal de alarma. `;
        }
    }

    // Bienestar como indicador de resultado
    if (bien) {
        if (esRiesgo(bien)) {
            p1 += `El bienestar psicológico reportado es <strong>bajo</strong> (T=${Tn(bien)}, Pctl ${bien.percentile}), lo que sugiere que el malestar acumulado ya está afectando su calidad de vida percibida y su satisfacción general. `;
        } else if (esProtector(bien)) {
            p1 += `A pesar de los estresores presentes, el bienestar psicológico se mantiene en un nivel <strong>favorable</strong> (T=${Tn(bien)}), lo que indica una capacidad de recuperación emocional que actúa como amortiguador. `;
        } else {
            p1 += `El bienestar psicológico se encuentra en un nivel <strong>promedio</strong> (T=${Tn(bien)}), sin evidenciar deterioro emocional marcado. `;
        }
    }

    // Balance final p1
    p1 += risks.length === 0
        ? `El conjunto del perfil no muestra alertas de riesgo activas, lo que representa una situación psicológica favorable.`
        : risks.length <= 2
        ? `En conjunto, el perfil evidencia <strong>${risks.length}</strong> área${risks.length > 1 ? 's' : ''} puntual${risks.length > 1 ? 'es' : ''} de vulnerabilidad que ameritan atención focalizada.`
        : `En conjunto, el perfil evidencia <strong>${risks.length} áreas de vulnerabilidad</strong> que, de no atenderse, pueden comprometer progresivamente su salud y desempeño.`;

    // ── PÁRRAFO 2: Factores de riesgo con análisis de interacciones ──
    let p2 = '';
    if (risks.length === 0) {
        p2 = `El perfil de ${nombre} no registra alertas de riesgo en ninguna de las 15 escalas evaluadas. Esto es un hallazgo positivo que indica ausencia de vulnerabilidades clínicas activas al momento de la evaluación. Se recomienda mantener este equilibrio mediante prácticas regulares de autocuidado y monitoreo periódico.`;
    } else {
        const riskNames = risks.map(r => `<strong>${r.name}</strong> (T=${Math.round(r.tScore)}, Pctl ${r.percentile})`);
        p2 = `Se identificaron <strong>${risks.length}</strong> área${risks.length > 1 ? 's' : ''} de riesgo: ${listStr(riskNames)}. `;

        // Análisis de interacciones específicas entre escalas
        const tieneEstresYnegativo = esRiesgo(estres) && esRiesgo(vn);
        const tieneEstresYarc = esRiesgo(estres) && esRiesgo(arc);
        const tieneEstresYtipoA = esRiesgo(estres) && esRiesgo(ta);
        const tieneNegativoYpositivoBajo = esRiesgo(vn) && esRiesgo(vp);
        const tieneArcYbienestar = esRiesgo(arc) && esRiesgo(bien);
        const tieneTipoAYestres = esRiesgo(ta) && esRiesgo(estres);

        if (tieneEstresYarc) {
            p2 += `La combinación de estrés elevado (T=${Tn(estres)}) y consumo de sustancias (T=${Tn(arc)}) es clínicamente relevante: el uso de alcohol, tabaco u otras sustancias como vía de alivio puede proporcionar alivio inmediato pero perpetúa el ciclo de estrés y deteriora progresivamente la salud física y mental. `;
        } else if (esRiesgo(arc)) {
            p2 += `El Conglomerado ARC (T=${Tn(arc)}, Pctl ${arc.percentile}) indica un consumo de sustancias que supera los niveles esperados para la población, constituyendo un factor de riesgo independiente para la salud. `;
        }

        if (tieneEstresYnegativo && !tieneEstresYarc) {
            p2 += `La valoración negativa elevada (T=${Tn(vn)}) actúa como amplificador del estrés percibido (T=${Tn(estres)}): la tendencia a interpretar las situaciones como amenazantes incrementa la respuesta de estrés incluso ante demandas objetivamente manejables. `;
        } else if (esRiesgo(vn) && !esRiesgo(estres)) {
            p2 += `Aunque el nivel de estrés no es extremo, la tendencia a la valoración negativa (T=${Tn(vn)}, Pctl ${vn.percentile}) representa un riesgo latente: ante un incremento de las demandas, este estilo cognitivo puede desencadenar una respuesta de estrés desproporcionada. `;
        }

        if (tieneNegativoYpositivoBajo) {
            p2 += `La coexistencia de valoración negativa alta (T=${Tn(vn)}) y valoración positiva baja (T=${Tn(vp)}) configura un perfil de afrontamiento cognitivo desequilibrado, donde predomina la percepción de amenaza sobre los recursos disponibles. `;
        }

        if (tieneTipoAYestres) {
            p2 += `El patrón de conducta Tipo A (T=${Tn(ta)}) combinado con el nivel de estrés elevado aumenta el riesgo de burnout y de eventos cardiovasculares: la urgencia temporal, la dificultad para delegar y la competitividad sostenida generan una activación fisiológica crónica difícil de sostener. `;
        } else if (esRiesgo(ta) && !esRiesgo(estres)) {
            p2 += `La conducta Tipo A (T=${Tn(ta)}, Pctl ${ta.percentile}) representa un factor de riesgo a medio plazo: aunque el estrés actual no sea extremo, este patrón de personalidad predispone a desarrollar altos niveles de estrés crónico en entornos de alta exigencia. `;
        }

        if (esRiesgo(as_)) {
            p2 += `La red de apoyo social insuficiente (T=${Tn(as_)}, Pctl ${as_.percentile}) reduce la capacidad de amortiguación ante el estrés: carecer de personas que brinden apoyo emocional e instrumental aumenta la vulnerabilidad ante las demandas cotidianas. `;
        }

        if (esRiesgo(ej) && esRiesgo(des) && esRiesgo(ali)) {
            p2 += `Los tres pilares de los hábitos de salud —ejercicio (T=${Tn(ej)}), descanso (T=${Tn(des)}) y alimentación (T=${Tn(ali)})— se encuentran deteriorados simultáneamente, lo que compromete de forma integral la capacidad de recuperación del organismo frente al estrés. `;
        } else {
            if (esRiesgo(ej)) p2 += `La actividad física insuficiente (T=${Tn(ej)}, Pctl ${ej.percentile}) reduce la capacidad de regulación fisiológica del estrés y afecta la energía disponible para afrontar las demandas cotidianas. `;
            if (esRiesgo(des)) p2 += `Los patrones de descanso y sueño deficientes (T=${Tn(des)}) deterioran la capacidad de recuperación, la regulación emocional y el rendimiento cognitivo. `;
            if (esRiesgo(ali)) p2 += `Los hábitos alimenticios inadecuados (T=${Tn(ali)}) comprometen el sustrato fisiológico necesario para tolerar las demandas del estrés de forma sostenida. `;
        }

        if (esRiesgo(bien) && !tieneEstresYarc) {
            p2 += `El bajo bienestar psicológico (T=${Tn(bien)}, Pctl ${bien.percentile}) indica que el impacto acumulado de estos factores ya está afectando la satisfacción vital y el equilibrio emocional de ${nombre}. `;
        }

        if (esRiesgo(fc)) {
            p2 += `La fortaleza cognitiva baja (T=${Tn(fc)}) reduce la percepción de control sobre el entorno, incrementando la sensación de vulnerabilidad ante los estresores e impidiendo aprovechar plenamente los recursos disponibles. `;
        }

        if (esRiesgo(cp)) {
            p2 += `La baja concentración en el problema (T=${Tn(cp)}) implica que ${nombre} tiende a no afrontar directamente las fuentes de estrés, lo que permite que los problemas se acumulen sin resolverse. `;
        }

        if (esRiesgo(prev)) {
            p2 += `Las conductas de prevención en salud están por debajo del promedio (T=${Tn(prev)}), lo que reduce la detección temprana de problemas y la adopción de medidas protectoras ante el deterioro de la salud. `;
        }

        p2 += risks.length >= 4
            ? `La simultaneidad de estas áreas de riesgo configura un perfil de vulnerabilidad acumulada que requiere intervención coordinada y prioritaria.`
            : `Estas áreas constituyen focos de atención que deben abordarse de manera planificada para prevenir su escalada.`;
    }

    // ── PÁRRAFO 3: Recursos protectores con valor funcional específico ──
    let p3 = '';
    if (prots.length === 0) {
        p3 = `El perfil de ${nombre} no registra fortalezas destacadas en ninguna de las escalas evaluadas. `;
        if (esRiesgo(estres) && risks.length >= 3) {
            p3 += `Ante la carga de riesgo identificada, la ausencia de recursos protectores es un hallazgo relevante que debe orientar la intervención hacia el desarrollo activo de competencias protectoras, especialmente en hábitos de salud, apoyo social y fortaleza cognitiva.`;
        } else {
            p3 += `Si bien no se presentan alertas graves, desarrollar recursos protectores será clave para consolidar la resiliencia y prevenir futuros episodios de estrés elevado.`;
        }
    } else {
        const protNames = prots.map(r => `<strong>${r.name}</strong> (T=${Math.round(r.tScore)}, Pctl ${r.percentile})`);
        p3 = `${nombre} cuenta con <strong>${prots.length}</strong> recurso${prots.length > 1 ? 's' : ''} protector${prots.length > 1 ? 'es' : ''}: ${listStr(protNames)}. `;

        if (esProtector(fc)) {
            p3 += `La fortaleza cognitiva elevada (T=${Tn(fc)}) es uno de los recursos más valiosos en la gestión del estrés: indica que ${nombre} mantiene creencias sólidas de control, compromiso y apertura al cambio, lo que le permite interpretar los desafíos como manejables y encontrar sentido en sus actividades aun bajo presión. `;
            if (esRiesgo(estres) || risks.length >= 3) p3 += `En el contexto de las alertas identificadas, esta fortaleza cognitiva funciona como un ancla que puede potenciar la efectividad de las intervenciones. `;
        }

        if (esProtector(as_)) {
            p3 += `La red de apoyo social sólida (T=${Tn(as_)}) es un factor amortiguador de primer orden: contar con personas que brindan apoyo emocional, instrumental e informacional reduce significativamente el impacto fisiológico y psicológico del estrés. `;
        }

        if (esProtector(bien)) {
            p3 += `El bienestar psicológico elevado (T=${Tn(bien)}) indica que, a pesar de las demandas del entorno, ${nombre} mantiene una satisfacción vital y un equilibrio emocional que facilitan la recuperación. `;
        }

        if (esProtector(ej)) {
            p3 += `Los hábitos de ejercicio físico adecuados (T=${Tn(ej)}) contribuyen directamente a la regulación del cortisol y la mejora del estado de ánimo, funcionando como regulador fisiológico del estrés. `;
        }

        if (esProtector(hab)) {
            p3 += `El perfil global de hábitos de salud (T=${Tn(hab)}) refleja un estilo de vida que proporciona una base fisiológica sólida para sostener el bienestar bajo presión. `;
        }

        if (esProtector(vp)) {
            p3 += `La valoración positiva como estrategia de afrontamiento (T=${Tn(vp)}) permite a ${nombre} encontrar aspectos constructivos en situaciones adversas, reduciendo la intensidad del malestar. `;
        }

        if (esProtector(cp)) {
            p3 += `La orientación hacia la concentración en el problema (T=${Tn(cp)}) indica una tendencia a afrontar activamente las fuentes de estrés en lugar de evitarlas, lo que reduce la acumulación de problemas irresueltos. `;
        }

        if (esProtector(min)) {
            p3 += `La minimización adaptativa de amenazas (T=${Tn(min)}) permite regular la respuesta emocional ante situaciones de incertidumbre sin negar la realidad, favoreciendo la estabilidad psicológica. `;
        }

        // Valor de los recursos en relación con los riesgos
        if (risks.length >= 3 && prots.length <= 2) {
            p3 += `Sin embargo, dado el número de áreas de riesgo identificadas, los recursos protectores actuales pueden no ser suficientes para compensar la carga de vulnerabilidad sin una intervención adicional. `;
        } else if (prots.length >= risks.length && risks.length > 0) {
            p3 += `El balance entre recursos protectores y áreas de riesgo es relativamente favorable, lo que constituye una base sólida para una intervención efectiva y de pronóstico positivo. `;
        }

        p3 += `Estos recursos deben ser reconocidos, fortalecidos y utilizados activamente como punto de apoyo en el proceso de intervención.`;
    }

    // ── PÁRRAFO 4: Afrontamiento y personalidad con análisis funcional ──
    let p4 = '';

    // Perfil de afrontamiento
    const estilosPresentes = [vp, vn, min, cp].filter(Boolean);
    if (estilosPresentes.length > 0) {
        const estiloRiesgo = [vn, min].filter(r => esRiesgo(r));
        const estiloProtector = [vp, cp].filter(r => esProtector(r));
        const estilosBajos = [vp, cp].filter(r => esRiesgo(r));

        // Caracterización del perfil de afrontamiento
        if (esRiesgo(vn) && esRiesgo(vp)) {
            p4 += `El perfil de afrontamiento de ${nombre} muestra un desequilibrio significativo: predomina la valoración negativa (T=${Tn(vn)}) sobre la positiva (T=${Tn(vp)}), lo que implica que tiende a percibir los estresores como más amenazantes de lo que son y tiene dificultades para encontrar aspectos manejables en las situaciones difíciles. `;
        } else if (esRiesgo(vn) && !esRiesgo(vp)) {
            p4 += `El afrontamiento cognitivo muestra una tendencia marcada hacia la valoración negativa (T=${Tn(vn)}), lo que genera una amplificación de la experiencia de estrés. `;
            if (esProtector(vp) || (vp && !esRiesgo(vp))) p4 += `Si bien la valoración positiva no está completamente ausente (T=${Tn(vp)}), la predominancia del polo negativo limita la efectividad del afrontamiento. `;
        } else if (esProtector(vp) && esProtector(cp)) {
            p4 += `El afrontamiento de ${nombre} muestra una orientación activa y constructiva: combina la reinterpretación positiva de los eventos (T=${Tn(vp)}) con la concentración directa en la resolución de problemas (T=${Tn(cp)}), lo que representa un perfil de afrontamiento adaptativo y eficaz. `;
        } else if (esProtector(cp)) {
            p4 += `La concentración en el problema como estrategia dominante (T=${Tn(cp)}) indica una tendencia a afrontar activamente las fuentes de estrés, lo que es adaptativo siempre que se combine con flexibilidad emocional. `;
        } else if (esRiesgo(cp)) {
            p4 += `La baja orientación a la concentración en el problema (T=${Tn(cp)}) sugiere que ${nombre} tiende a no confrontar directamente las fuentes de estrés, lo que puede generar una acumulación de problemas irresueltos que mantienen la tensión activa. `;
        }

        if (min) {
            if (esProtector(min)) {
                p4 += `El uso adaptativo de la minimización (T=${Tn(min)}) permite regular la respuesta emocional sin negar la realidad, especialmente útil ante situaciones de estrés incontrolable. `;
            } else if (esRiesgo(min)) {
                p4 += `La tendencia a minimizar las amenazas de forma excesiva (T=${Tn(min)}) puede llevar a subestimar situaciones que requieren una respuesta activa, retrasando la intervención necesaria. `;
            }
        }
    }

    // Conducta Tipo A
    if (ta) {
        if (esRiesgo(ta)) {
            p4 += `La conducta Tipo A en nivel <strong>elevado</strong> (T=${Tn(ta)}, Pctl ${ta.percentile}) es un hallazgo clínicamente relevante para ${nombre}: `;
            if (evalueeData.occupation) {
                p4 += `en el contexto de una ocupación como ${evalueeData.occupation}, `;
            }
            p4 += `la combinación de urgencia temporal, dificultad para delegar y alta competitividad genera una activación sostenida del sistema nervioso simpático que, a largo plazo, eleva el riesgo cardiovascular y de agotamiento profesional. `;
            if (esRiesgo(estres)) p4 += `Esta dinámica es especialmente preocupante en combinación con el nivel de estrés elevado (T=${Tn(estres)}), configurando un ciclo de sobreexigencia difícil de romper sin intervención activa. `;
        } else if (esProtector(ta)) {
            p4 += `El perfil de conducta orientada al logro se mantiene en niveles equilibrados (T=${Tn(ta)}), lo que permite a ${nombre} mantener motivación y productividad sin caer en patrones de sobreexigencia. `;
        } else {
            p4 += `La conducta Tipo A se sitúa en un nivel promedio (T=${Tn(ta)}), sin configurar un patrón de riesgo marcado. `;
        }
    }

    // Fortaleza cognitiva
    if (fc) {
        if (esRiesgo(fc)) {
            p4 += `La fortaleza cognitiva en nivel <strong>bajo</strong> (T=${Tn(fc)}, Pctl ${fc.percentile}) indica que ${nombre} puede presentar dificultades para percibir los eventos estresantes como controlables y con sentido. `;
            if (esRiesgo(vn)) p4 += `En combinación con la alta valoración negativa, esta característica puede generar una sensación de impotencia ante los estresores que amplifica el malestar psicológico. `;
            else p4 += `Fortalecer las creencias de control, compromiso y tolerancia a la incertidumbre será un objetivo terapéutico clave. `;
        } else if (esProtector(fc)) {
            p4 += `La fortaleza cognitiva elevada (T=${Tn(fc)}) es un recurso de gran valor: ${nombre} tiende a percibir los eventos estresantes como desafíos manejables, mantiene un sentido de propósito en sus actividades y muestra apertura ante los cambios. `;
            if (esRiesgo(estres)) p4 += `Este recurso es especialmente relevante para contrarrestar el impacto del estrés elevado registrado en la escala correspondiente. `;
        } else {
            p4 += `La fortaleza cognitiva en nivel promedio (T=${Tn(fc)}) ofrece una base adecuada aunque mejorable para el afrontamiento de los estresores. `;
        }
    }

    if (!p4) p4 = `El perfil de afrontamiento y personalidad no muestra rasgos extremos que requieran atención diferenciada más allá de las áreas de riesgo ya identificadas.`;

    // ── RECOMENDACIONES personalizadas y jerarquizadas ──
    const recs = [];

    // Siempre primero: estrés si está en riesgo
    if (esRiesgo(estres)) {
        if (esRiesgo(ta)) {
            recs.push(`Iniciar un proceso de intervención cognitivo-conductual orientado a la gestión del estrés y la modificación del patrón Tipo A: reducir la urgencia temporal, aprender a delegar y establecer límites entre vida laboral y personal.`);
        } else {
            recs.push(`Implementar un programa estructurado de manejo del estrés que incluya técnicas de relajación (respiración diafragmática, relajación muscular progresiva o mindfulness), con práctica diaria sostenida.`);
        }
    }

    // ARC: prioridad alta si está en riesgo
    if (esRiesgo(arc)) {
        recs.push(`Evaluar con un profesional de salud el consumo de sustancias (alcohol, tabaco u otras) e iniciar un proceso de reducción supervisada, dado el riesgo que representa para la salud física y mental a mediano plazo.`);
    }

    // Hábitos de salud específicos
    const habitosRiesgo = [];
    if (esRiesgo(ej)) habitosRiesgo.push(`incrementar la actividad física de forma gradual hasta alcanzar al menos 150 minutos semanales de ejercicio moderado`);
    if (esRiesgo(des)) habitosRiesgo.push(`mejorar la higiene del sueño estableciendo horarios regulares, reduciendo pantallas antes de dormir y creando un ambiente favorable para el descanso`);
    if (esRiesgo(ali)) habitosRiesgo.push(`adoptar una alimentación equilibrada que reduzca el consumo de ultraprocesados y garantice aportes nutricionales adecuados para sostener la respuesta al estrés`);
    if (habitosRiesgo.length > 0) recs.push(`Fortalecer los hábitos de salud: ${habitosRiesgo.join('; ')}.`);

    if (esRiesgo(vn) && esRiesgo(vp)) {
        recs.push(`Trabajar en reestructuración cognitiva para reducir el sesgo hacia la valoración negativa y desarrollar la capacidad de identificar aspectos positivos y manejables en las situaciones estresantes.`);
    } else if (esRiesgo(vn)) {
        recs.push(`Identificar y cuestionar los patrones de pensamiento rumiativo y catastrofista mediante técnicas cognitivas, con el objetivo de reducir la amplificación de la percepción de amenaza.`);
    } else if (esRiesgo(vp)) {
        recs.push(`Desarrollar la capacidad de reinterpretación positiva de las situaciones adversas, entrenando la habilidad de identificar recursos y oportunidades de aprendizaje en los momentos de dificultad.`);
    }

    if (esRiesgo(as_)) recs.push(`Fortalecer activamente la red de apoyo social: identificar personas de confianza, participar en actividades grupales y no dudar en solicitar ayuda cuando la carga sea elevada.`);

    if (esRiesgo(fc)) recs.push(`Desarrollar la fortaleza cognitiva mediante intervenciones orientadas a fortalecer el sentido de control personal, el compromiso con las propias actividades y la apertura a los cambios como oportunidades de crecimiento.`);

    if (esRiesgo(bien)) recs.push(`Dada la afectación del bienestar psicológico, se recomienda una evaluación clínica complementaria para descartar cuadros ansiosos o depresivos y valorar el inicio de un proceso terapéutico de acompañamiento.`);

    if (recs.length === 0) {
        recs.push(`Mantener y consolidar los hábitos saludables actuales que están funcionando como factores protectores.`);
        recs.push(`Realizar un seguimiento periódico del perfil de estrés (cada 6-12 meses) para monitorear cambios y consolidar los recursos de afrontamiento.`);
        recs.push(`Desarrollar proactivamente competencias de autocuidado y gestión emocional como inversión en la salud y el rendimiento a largo plazo.`);
    }
    const topRecs = recs.slice(0, 5);

    // ── Nota INR ──
    const inr = calculateINR(responses);
    const inrNote = !inr.isValid
        ? `<p class="concl-inr-note">⚠️ <strong>Nota sobre validez:</strong> El INR detectó ${inr.count} inconsistencias. Se recomienda interpretar estos resultados con cautela y considerar una reaplicación si las condiciones de evaluación no fueron óptimas.</p>`
        : '';

    const riskChips = risks.map(r => `<span class="concl-chip risk">${r.risk.icon} ${r.name}</span>`).join('');
    const protChips = prots.map(r => `<span class="concl-chip prot">${r.risk.icon} ${r.name}</span>`).join('');

    // ── PÁRRAFO FINAL: conclusión integradora personalizada ──
    let pFinal = '';

    // Apertura con nivel global y estrés específico
    if (avgT >= 57) {
        pFinal = `${nombre} presenta un perfil de estrés por encima del promedio poblacional (T promedio=${avgT}`;
        if (estres && esRiesgo(estres)) pFinal += `, con estrés cotidiano en nivel elevado T=${Tn(estres)}`;
        pFinal += `), lo que indica una carga psicológica activa que está impactando en su funcionamiento. `;
    } else if (avgT <= 43) {
        pFinal = `${nombre} presenta indicadores globales de estrés favorables (T promedio=${avgT}), lo que refleja una capacidad de adaptación psicológica que no compromete su funcionamiento. `;
    } else {
        pFinal = `${nombre} presenta un perfil de estrés dentro del rango normativo (T promedio=${avgT}`;
        if (estres && esRiesgo(estres)) pFinal += `, aunque con estrés cotidiano elevado T=${Tn(estres)}`;
        pFinal += `), lo que refleja un funcionamiento global adecuado con áreas puntuales de atención. `;
    }

    // Balance riesgo-protección con nombres reales
    if (risks.length > 0 && prots.length > 0) {
        const riskNamesShort = risks.map(r => r.name.replace('Hábitos de Salud: ','').replace('Estilo de Afrontamiento: ','')).join(', ');
        const protNamesShort = prots.map(r => r.name.replace('Hábitos de Salud: ','').replace('Estilo de Afrontamiento: ','')).join(', ');
        pFinal += `El perfil identifica ${risks.length} área${risks.length > 1 ? 's' : ''} de vulnerabilidad (${riskNamesShort}) que requieren intervención, compensadas parcialmente por ${prots.length} recurso${prots.length > 1 ? 's' : ''} protector${prots.length > 1 ? 'es' : ''} (${protNamesShort}) que constituyen la base del plan de acción. `;
    } else if (risks.length > 0) {
        const riskNamesShort = risks.map(r => r.name.replace('Hábitos de Salud: ','').replace('Estilo de Afrontamiento: ','')).join(', ');
        pFinal += `El perfil evidencia ${risks.length} área${risks.length > 1 ? 's' : ''} de vulnerabilidad (${riskNamesShort}) sin recursos protectores que las compensen, lo que exige una intervención proactiva y estructurada. `;
    } else {
        const protNamesShort = prots.map(r => r.name.replace('Hábitos de Salud: ','').replace('Estilo de Afrontamiento: ','')).join(', ');
        pFinal += `El perfil no evidencia alertas de riesgo y destaca ${prots.length} recurso${prots.length > 1 ? 's' : ''} protector${prots.length > 1 ? 'es' : ''} (${protNamesShort}) que constituyen fortalezas consolidadas. `;
    }

    // Interacción más relevante del perfil
    if (esRiesgo(estres) && esRiesgo(arc)) {
        pFinal += `La interacción entre estrés elevado y consumo de sustancias es el factor de mayor urgencia clínica y debe ser el primer foco de intervención. `;
    } else if (esRiesgo(ta) && esRiesgo(estres)) {
        pFinal += `La combinación de conducta Tipo A y estrés elevado configura el principal vector de riesgo, requiriendo atención específica sobre los patrones de sobreexigencia y gestión del tiempo. `;
    } else if (esRiesgo(vn) && esRiesgo(estres)) {
        pFinal += `La amplificación cognitiva del estrés a través de la valoración negativa es la dinámica central a intervenir para reducir la experiencia de malestar. `;
    } else if (esProtector(fc) && risks.length > 0) {
        pFinal += `La fortaleza cognitiva actúa como recurso clave para el afrontamiento de las vulnerabilidades identificadas. `;
    }

    // Cierre con recomendación de acción proporcional al riesgo
    if (risks.length >= 4) {
        pFinal += `Desde una perspectiva de salud ocupacional, el perfil requiere atención prioritaria y multidimensional: intervención sobre el estrés, los hábitos de salud y los estilos de afrontamiento de manera coordinada y con seguimiento periódico para garantizar resultados sostenibles.`;
    } else if (risks.length >= 2) {
        pFinal += `Desde una perspectiva de salud ocupacional, se recomienda una intervención focalizada en las áreas de riesgo identificadas, aprovechando los recursos protectores disponibles para sostener el proceso de cambio y preservar la productividad y el bienestar a largo plazo.`;
    } else if (risks.length === 1) {
        pFinal += `Desde una perspectiva de salud ocupacional, una intervención puntual y bien orientada sobre el área de vulnerabilidad identificada es suficiente para restablecer el equilibrio y prevenir su escalada.`;
    } else {
        pFinal += `El perfil proyecta condiciones favorables para un desempeño laboral saludable y sostenido. Se recomienda mantener las prácticas actuales de autocuidado y realizar seguimientos periódicos para consolidar este equilibrio.`;
    }

    const box = document.getElementById('conclusionBox');
    if (!box) return;
    box.innerHTML = `
        <div class="concl-header">
            <div class="concl-main-title">
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><rect x="1" y="1" width="12" height="12" rx="2" stroke="currentColor" stroke-width="1.4"/><path d="M4 7h6M4 4.5h6M4 9.5h4" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>
                Conclusión General del Perfil
            </div>
            <div class="concl-auto-badge">Análisis clínico personalizado</div>
        </div>
        <div class="concl-section">
            <div class="concl-section-title">📋 Síntesis Global</div>
            <div class="concl-text">${p1}</div>
            ${(riskChips || protChips) ? `<div class="concl-chips">${riskChips}${protChips}</div>` : ''}
        </div>
        <div class="concl-section">
            <div class="concl-section-title">⚠️ Factores de Riesgo</div>
            <div class="concl-text">${p2}</div>
        </div>
        <div class="concl-section">
            <div class="concl-section-title">✅ Recursos Protectores</div>
            <div class="concl-text">${p3}</div>
        </div>
        <div class="concl-section">
            <div class="concl-section-title">🧩 Afrontamiento y Personalidad</div>
            <div class="concl-text">${p4}</div>
        </div>
        <div class="concl-section">
            <div class="concl-section-title">🎯 Recomendaciones Prioritarias</div>
            <div class="concl-text">Las siguientes recomendaciones se derivan directamente del perfil de ${nombre} y están ordenadas por prioridad clínica:</div>
            <ul class="concl-rec-list">
                ${topRecs.map((r, i) => `<li><div class="rec-num">${i + 1}</div><span>${r}</span></li>`).join('')}
            </ul>
            ${inrNote}
        </div>
        <div class="concl-section concl-final">
            <div class="concl-section-title">📝 Conclusión Final</div>
            <div class="concl-text concl-final-text">${pFinal}</div>
        </div>`;
}

function nivelT(T, reversed) {
    if (T >= 60) return 'alto';
    if (T >= 56) return 'moderadamente alto';
    if (T >= 45) return 'promedio';
    if (T >= 40) return 'moderadamente bajo';
    return 'bajo';
}

function listStr(arr) {
    if (arr.length === 0) return '';
    if (arr.length === 1) return arr[0];
    return arr.slice(0, -1).join(', ') + ' y ' + arr[arr.length - 1];
}

// ---- Reset ----
function resetApp() {
    currentSection = 0;
    responses = {};
    evalueeData = {};

    // Clear form
    document.getElementById('evalName').value = '';
    document.getElementById('evalAge').value = '';
    document.getElementById('evalGender').value = '';
    document.getElementById('evalEducation').value = '';
    document.getElementById('evalOccupation').value = '';
    document.getElementById('evalDate').value = '';
    document.getElementById('evalEvaluator').value = '';

    // Destroy charts
    if (window.profileChartInstance) {
        window.profileChartInstance.destroy();
        window.profileChartInstance = null;
    }
    if (window.radarChartInstance) {
        window.radarChartInstance.destroy();
        window.radarChartInstance = null;
    }

    showScreen('welcomeScreen');
}

// ---- Print Report ----
function printReport() {
    // Build the print overlay HTML before printing
    buildPrintOverlay();
    window.print();
}

function buildPrintOverlay() {
    // Remove previous
    const old = document.getElementById('printOverlay');
    if (old) old.remove();

    // Gather live results data from rendered scale-detail-cards + score table
    const results = collectResultsForPrint();
    const inrEl = document.getElementById('inrMessage');
    const inrCard = document.getElementById('inrCard');
    const inrValid = inrCard && inrCard.classList.contains('valid');
    const inrContent = inrEl ? inrEl.innerHTML : '';

    const today = new Date().toLocaleDateString('es-MX', { year:'numeric', month:'long', day:'numeric' });
    const printDate = `Fecha de impresión: ${today}`;

    const riskCount = results.filter(r => r.riskType === 'risk' && !r.isControl).length;
    const protCount = results.filter(r => r.riskType === 'protection' && !r.isControl).length;
    const mainResults = results.filter(r => !r.isControl);
    const avgT = mainResults.length
        ? Math.round(mainResults.reduce((s, r) => s + r.tScore, 0) / mainResults.length)
        : 0;
    const totalItems = getTotalItems ? getTotalItems() : '—';

    const genderMap = { M:'Masculino', F:'Femenino', O:'Otro' };
    const educMap = { secundaria:'Secundaria', preparatoria:'Preparatoria', licenciatura:'Licenciatura', posgrado:'Posgrado' };

    const overlay = document.createElement('div');
    overlay.id = 'printOverlay';

    overlay.innerHTML = `
      <!-- Fixed footer on every page -->
      <div class="po-page-footer">
        <span>Perfil de Estrés — Kenneth M. Nowack · Instrumento Psicológico Validado</span>
        <span>${printDate}</span>
      </div>

      <!-- ===== COMPACT HEADER (no cover) ===== -->
      <div class="po-header-bar">
        <div class="po-header-left">
          <div class="po-header-title">Perfil de Estrés <span class="po-header-author">— Kenneth M. Nowack</span></div>
          <div class="po-header-sub">Informe de Resultados Psicológicos</div>
        </div>
        <div class="po-header-right">
          <div class="po-header-meta-grid">
            <span class="po-hm-label">Evaluado</span><span class="po-hm-value">${evalueeData.name || '—'}</span>
            <span class="po-hm-label">Edad / Sexo</span><span class="po-hm-value">${evalueeData.age || '—'} años · ${genderMap[evalueeData.gender] || '—'}</span>
            <span class="po-hm-label">Fecha</span><span class="po-hm-value">${formatDate(evalueeData.date)}</span>
            <span class="po-hm-label">Ocupación</span><span class="po-hm-value">${evalueeData.occupation || '—'}</span>
            <span class="po-hm-label">Educación</span><span class="po-hm-value">${educMap[evalueeData.education] || '—'}</span>
            <span class="po-hm-label">Evaluador</span><span class="po-hm-value">${evalueeData.evaluator || '—'}</span>
          </div>
        </div>
      </div>

      <!-- ===== RESUMEN + GRÁFICA: misma página ===== -->
      <div class="po-section-title">
        <span class="po-sec-num">1</span> Resumen Ejecutivo
      </div>
      <div class="po-stats-row">
        <div class="po-stat">
          <div class="po-stat-value">${avgT}</div>
          <div class="po-stat-label">Punt. T Promedio</div>
        </div>
        <div class="po-stat">
          <div class="po-stat-value prot-color">${protCount}</div>
          <div class="po-stat-label">Factores Protectores</div>
        </div>
        <div class="po-stat">
          <div class="po-stat-value risk-color">${riskCount}</div>
          <div class="po-stat-label">Alertas de Riesgo</div>
        </div>
        <div class="po-stat">
          <div class="po-stat-value">${totalItems}</div>
          <div class="po-stat-label">Reactivos Contestados</div>
        </div>
      </div>

      <!-- ===== PERFIL DE PUNTUACIONES T ===== -->
      <div class="po-section-title">
        <span class="po-sec-num">2</span> Perfil de Puntuaciones T
      </div>
      <div class="po-legend">
        <div class="po-legend-item"><div class="po-legend-dot risk"></div> Alerta de riesgo</div>
        <div class="po-legend-item"><div class="po-legend-dot neutral"></div> Nivel promedio</div>
        <div class="po-legend-item"><div class="po-legend-dot protect"></div> Recurso protector</div>
        <div style="margin-left:auto;font-size:6pt;color:#64748b;">Línea punteada = T 50</div>
      </div>
      <div class="po-chart-wrap">
        ${buildBarTable(mainResults)}
      </div>

      <!-- ===== TABLA DE PUNTUACIONES — misma hoja que la gráfica ===== -->
      <div class="po-section-title">
        <span class="po-sec-num">3</span> Tabla de Puntuaciones
      </div>
      ${buildScoreTable(results)}

      <!-- ===== PAGE BREAK — detalle por escala siempre inicia en página nueva ===== -->
      <div class="po-page-break"></div>

      <!-- ===== DETALLE POR ESCALA ===== -->
      <div class="po-section-title">
        <span class="po-sec-num">4</span> Detalle por Escala
      </div>
      ${buildScaleCards(results)}

      <!-- ===== INR — siempre visible completo ===== -->
      <div class="po-section-title po-avoid-break">
        <span class="po-sec-num">5</span> Índice de Validez (INR)
      </div>
      <div class="po-avoid-break">
        ${buildINRBlock(inrValid, inrContent)}
      </div>

      <!-- ===== CONCLUSIÓN FINAL ===== -->
      <div class="po-section-title po-avoid-break" style="margin-top:.5cm;">
        <span class="po-sec-num">6</span> Conclusión Final
      </div>
      <div>
        ${buildConclusionForPrint()}
      </div>
    `;

    document.body.appendChild(overlay);
}

function collectResultsForPrint() {
    // Reconstruct from the DOM score table
    const rows = document.querySelectorAll('#scoreTableBody tr');
    const results = [];
    rows.forEach(row => {
        const cells = row.querySelectorAll('td');
        if (cells.length < 6) return;
        const nameCell = cells[0];
        const emoji = nameCell.querySelector('.scale-emoji')?.textContent?.trim() || '';
        const name  = nameCell.querySelector('span:last-child')?.textContent?.trim() || '';
        const rawScore  = cells[1].textContent.trim();
        const tScore    = parseFloat(cells[2].textContent.trim()) || 50;
        const percentile = cells[3].textContent.trim();
        const catBadge  = cells[4].querySelector('.category-badge');
        const riskBadge = cells[5].querySelector('.risk-badge');

        let riskType = 'neutral';
        if (riskBadge) {
            if (riskBadge.classList.contains('risk')) riskType = 'risk';
            else if (riskBadge.classList.contains('protection')) riskType = 'protection';
        }
        const riskLabel = riskBadge?.textContent?.trim() || '';
        const catLabel  = catBadge?.textContent?.trim() || '';
        const catColor  = catBadge?.style?.color || '#64748b';

        // Get interpretation from scale-detail-cards
        const detailCards = document.querySelectorAll('.scale-detail-card');
        let interpretation = '';
        detailCards.forEach(card => {
            const cardName = card.querySelector('.scale-detail-name span:last-child')?.textContent?.trim();
            if (cardName === name) {
                interpretation = card.querySelector('.scale-detail-interpretation')?.textContent?.trim() || '';
            }
        });

        results.push({ emoji, name, rawScore, tScore, percentile, riskType, riskLabel, catLabel, catColor, interpretation, isControl: false });
    });
    return results;
}

function buildBarTable(results) {
    const T_MIN = 20, T_MAX = 80, T_RANGE = T_MAX - T_MIN;

    let rows = `
      <table class="po-bar-table">
        <tr class="po-bar-hdr">
          <td>Escala</td>
          <td></td>
          <td style="text-align:center;">T</td>
          <td style="text-align:center;">Pctl</td>
          <td></td>
        </tr>
    `;

    results.forEach(r => {
        const pct = Math.max(0, Math.min(100, ((r.tScore - T_MIN) / T_RANGE) * 100));
        const rType = r.riskType === 'protection' ? 'protect' : r.riskType;
        rows += `
          <tr>
            <td class="po-bar-name">${r.emoji} ${r.name.replace('Hábitos de Salud: ','').replace('Estilo de Afrontamiento: ','')}</td>
            <td class="po-bar-track-cell">
              <div class="po-bar-track">
                <div class="po-bar-fill ${rType}" style="width:${pct}%"></div>
              </div>
            </td>
            <td class="po-bar-tscore">${Math.round(r.tScore)}</td>
            <td class="po-bar-pctile">${r.percentile}</td>
            <td class="po-bar-badge"><span class="po-dot ${rType}"></span></td>
          </tr>
        `;
    });

    rows += `</table>
      <div class="po-bar-scale-ref">
        <span>T=20</span><span>T=30</span><span>T=40</span><span style="font-weight:700;color:#1e3a8a;">T=50</span><span>T=60</span><span>T=70</span><span>T=80</span>
      </div>`;
    return rows;
}

function buildScaleCards(results) {
    let html = '<div class="po-scale-grid">';
    results.forEach(r => {
        const T_MIN = 20, T_RANGE = 60;
        const barPct = Math.max(0, Math.min(100, ((r.tScore - T_MIN) / T_RANGE) * 100));
        const rType = r.riskType === 'protection' ? 'protect' : r.riskType;
        const cardClass = rType === 'protect' ? 'protect-card' : rType === 'risk' ? 'risk-card' : 'neutral-card';
        const badgeClass = rType;

        html += `
          <div class="po-scale-card ${cardClass} po-avoid-break">
            <div class="po-scale-header">
              <div class="po-scale-name-wrap">
                <span class="po-scale-emoji">${r.emoji}</span>
                <span class="po-scale-name">${r.name}</span>
              </div>
              <span class="po-scale-badge ${badgeClass}">${r.riskLabel}</span>
            </div>
            <div class="po-scale-scores">
              <span>P. Natural: ${r.rawScore}</span>
              <span>·</span>
              <span>T: <strong>${Math.round(r.tScore)}</strong></span>
              <span>·</span>
              <span>Pctl: ${r.percentile}</span>
              <span>·</span>
              <span>${r.catLabel}</span>
            </div>
            <div class="po-scale-minibar-track">
              <div class="po-scale-minibar-fill ${rType}" style="width:${barPct}%"></div>
            </div>
            <div class="po-scale-interp">${r.interpretation || 'Interpretación no disponible.'}</div>
          </div>
        `;
    });
    html += '</div>';
    return html;
}

function buildScoreTable(results) {
    let rows = '';
    results.forEach(r => {
        const rType = r.riskType === 'protection' ? 'protect' : r.riskType;
        rows += `
          <tr>
            <td class="td-name">${r.emoji} ${r.name}</td>
            <td>${r.rawScore}</td>
            <td class="td-t">${Math.round(r.tScore)}</td>
            <td>${r.percentile}</td>
            <td><span style="font-size:8pt;color:#64748b;">${r.catLabel}</span></td>
            <td><span class="po-tbl-badge ${rType}">${r.riskLabel}</span></td>
          </tr>
        `;
    });

    return `
      <div class="po-table-wrap">
        <table class="po-table">
          <thead>
            <tr>
              <th>Escala</th>
              <th>P. Natural</th>
              <th>Punt. T</th>
              <th>Percentil</th>
              <th>Categoría</th>
              <th>Estado</th>
            </tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
    `;
}

function buildINRBlock(isValid, innerHtml) {
    const icon = isValid ? '✓' : '⚠';
    const cls  = isValid ? 'valid' : 'invalid';

    // Extract text content cleanly
    const tmp = document.createElement('div');
    tmp.innerHTML = innerHtml;
    const countEl  = tmp.querySelector('.validity-count');
    const statusEl = tmp.querySelector('.validity-status');
    const hintEl   = tmp.querySelector('.validity-hint');

    const countTxt  = countEl?.textContent?.trim() || '';
    const statusTxt = statusEl?.textContent?.trim() || '';
    const hintTxt   = hintEl?.textContent?.trim() ||
        (isValid ? 'La prueba se considera válida y confiable.' : 'Se recomienda interpretar estos resultados con cautela.');

    return `
      <div class="po-inr ${cls}">
        <div class="po-inr-icon">${icon}</div>
        <div class="po-inr-body">
          <div class="po-inr-title">Índice de Inconsistencia de Respuestas (INR)</div>
          ${countTxt ? `<span class="po-inr-count">${countTxt}</span>` : ''}
          ${statusTxt ? `<div class="po-inr-msg">${statusTxt}</div>` : ''}
          <div class="po-inr-hint">${hintTxt}</div>
        </div>
      </div>
    `;
}


function buildConclusionForPrint() {
    const sections = document.querySelectorAll('#conclusionBox .concl-section');
    if (!sections || sections.length === 0) {
        return '<p style="color:#64748b;font-size:9pt;">Conclusión no disponible.</p>';
    }

    let html = '<div class="po-concl-sections">';
    sections.forEach(section => {
        const titleEl = section.querySelector('.concl-section-title');
        const textEl  = section.querySelector('.concl-text');
        const recList = section.querySelector('.concl-rec-list');
        const chips   = section.querySelector('.concl-chips');
        const inrNote = section.querySelector('.concl-inr-note');

        const title = titleEl ? titleEl.textContent.trim() : '';
        const text  = textEl  ? textEl.innerHTML : '';

        html += '<div class="po-concl-section">';
        if (title) html += '<div class="po-concl-section-title">' + title + '</div>';
        if (text)  html += '<div class="po-concl-text">' + text + '</div>';
        if (chips) html += '<div class="po-concl-chips">' + chips.innerHTML + '</div>';
        if (recList) {
            const items = recList.querySelectorAll('li');
            html += '<ol class="po-concl-rec-list">';
            items.forEach(li => {
                const numEl  = li.querySelector('.rec-num');
                const spanEl = li.querySelector('span');
                const num    = numEl  ? numEl.textContent.trim() : '';
                const body   = spanEl ? spanEl.innerHTML : li.innerHTML;
                html += '<li><strong>' + num + '.</strong> ' + body + '</li>';
            });
            html += '</ol>';
        }
        if (inrNote) html += '<div class="po-concl-inr-note">' + inrNote.innerHTML + '</div>';
        html += '</div>';
    });
    html += '</div>';
    return html;
}

// ---- Init ----
document.addEventListener('DOMContentLoaded', () => {
    // Set today's date
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('evalDate').value = today;
});
