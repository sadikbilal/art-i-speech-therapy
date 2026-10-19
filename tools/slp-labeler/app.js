"use strict";

// ── State ───────────────────────────────────────────────────────────────────

const state = {
  slpId:     "",
  blindMode: false,
  manifest:  [],   // [{id, audio_url, target_word, target_phone, age_band, app_label?, app_score?}]
  labels:    {},   // {id: {label, error_code, notes, ts}}
  cursor:    0,    // current item index
  storageKey: "",
};

// ── Helpers ─────────────────────────────────────────────────────────────────

const $  = id => document.getElementById(id);
const show = id => { $(id).classList.add("active"); };
const hide = id => { $(id).classList.remove("active"); };

function saveToStorage() {
  if (!state.storageKey) return;
  localStorage.setItem(state.storageKey, JSON.stringify({
    slpId:    state.slpId,
    blindMode: state.blindMode,
    labels:   state.labels,
    cursor:   state.cursor,
  }));
}

function loadFromStorage(key) {
  const raw = localStorage.getItem(key);
  return raw ? JSON.parse(raw) : null;
}

function storageKey(manifestName, slpId) {
  return `art_i_slp_${slpId}_${manifestName}`;
}

// ── Screen: Setup ────────────────────────────────────────────────────────────

$("btn-start").addEventListener("click", () => {
  const slpId = $("slp-id").value.trim();
  const file  = $("manifest-file").files[0];
  const err   = $("setup-error");

  if (!slpId) { err.textContent = "Lütfen SLP kimliği girin."; err.style.display = "block"; return; }
  if (!file)  { err.textContent = "Lütfen bir manifest JSON dosyası seçin."; err.style.display = "block"; return; }
  err.style.display = "none";

  const reader = new FileReader();
  reader.onload = e => {
    let manifest;
    try { manifest = JSON.parse(e.target.result); } catch {
      err.textContent = "Geçersiz JSON dosyası."; err.style.display = "block"; return;
    }
    if (!Array.isArray(manifest) || manifest.length === 0) {
      err.textContent = "Manifest boş veya dizi değil."; err.style.display = "block"; return;
    }

    state.slpId     = slpId;
    state.blindMode = $("blind-mode").checked;
    state.manifest  = manifest;
    state.storageKey = storageKey(file.name, slpId);

    // Resume from localStorage if available
    const saved = loadFromStorage(state.storageKey);
    if (saved && saved.slpId === slpId) {
      state.labels = saved.labels || {};
      state.cursor = saved.cursor || 0;
    } else {
      state.labels = {};
      state.cursor = 0;
    }

    hide("screen-setup");
    show("screen-label");
    renderItem();
  };
  reader.readAsText(file);
});

// ── Screen: Labeling ─────────────────────────────────────────────────────────

const audioEl = $("audio-player");

function renderItem() {
  const items = state.manifest;
  const idx   = state.cursor;

  // Progress
  const labeled = Object.keys(state.labels).length;
  $("prog-text").textContent = `${labeled} / ${items.length}`;
  $("prog-pct").textContent  = `${Math.round(labeled / items.length * 100)}%`;
  $("prog-fill").style.width = `${labeled / items.length * 100}%`;

  if (idx >= items.length) { showDone(); return; }

  const item = items[idx];
  const saved = state.labels[item.id] || {};

  // Audio
  audioEl.src = item.audio_url;
  $("play-btn").textContent = "▶";
  $("play-btn").classList.remove("playing");

  // Target
  $("target-word").textContent  = item.target_word  || "—";
  $("target-phone").textContent = item.target_phone ? `/ ${item.target_phone} /` : "";
  $("item-id").textContent      = `ID: ${item.id}  |  ${item.age_band || ""}`;

  // App score (blind mode hides it)
  const scoreRow = $("app-score-row");
  if (!state.blindMode && (item.app_label || item.app_score != null)) {
    scoreRow.style.display = "";
    const badge = $("app-badge");
    badge.textContent = item.app_label || "—";
    badge.className   = `app-badge badge-${item.app_label || ""}`;
    $("app-score-val").textContent = item.app_score != null ? `(${Number(item.app_score).toFixed(2)})` : "";
  } else {
    scoreRow.style.display = "none";
  }

  // Restore previous label selection
  ["correct", "ambiguous", "incorrect"].forEach(l => {
    document.querySelector(`[data-label="${l}"]`).classList.toggle("selected", saved.label === l);
  });

  // Restore extras
  $("error-code").value = saved.error_code || "";
  $("notes").value      = saved.notes      || "";

  // Prev button
  $("btn-prev").disabled = idx === 0;

  // Next button label
  $("btn-next").textContent = idx === items.length - 1 ? "Bitir ✓" : "İleri →";
}

function playAudio() {
  if (audioEl.paused) {
    audioEl.play().catch(() => {});
    $("play-btn").textContent = "⏸";
    $("play-btn").classList.add("playing");
  } else {
    audioEl.pause();
    audioEl.currentTime = 0;
    $("play-btn").textContent = "▶";
    $("play-btn").classList.remove("playing");
  }
}

audioEl.addEventListener("ended", () => {
  $("play-btn").textContent = "▶";
  $("play-btn").classList.remove("playing");
});

$("play-btn").addEventListener("click", playAudio);

// Label buttons
document.querySelectorAll(".label-btn").forEach(btn => {
  btn.addEventListener("click", () => {
    const label = btn.dataset.label;
    const item  = state.manifest[state.cursor];
    state.labels[item.id] = {
      ...(state.labels[item.id] || {}),
      label,
      ts: new Date().toISOString(),
    };
    document.querySelectorAll(".label-btn").forEach(b => b.classList.remove("selected"));
    btn.classList.add("selected");
    saveToStorage();
  });
});

// Extras fields — save on change
["error-code", "notes"].forEach(id => {
  $(id).addEventListener("change", () => {
    const item = state.manifest[state.cursor];
    if (!state.labels[item.id]) return;
    state.labels[item.id] = {
      ...state.labels[item.id],
      error_code: $("error-code").value,
      notes:      $("notes").value,
    };
    saveToStorage();
  });
});

$("btn-prev").addEventListener("click", () => {
  if (state.cursor > 0) { state.cursor--; saveToStorage(); renderItem(); }
});

$("btn-next").addEventListener("click", () => {
  const item = state.manifest[state.cursor];
  // Save extras before moving
  if (state.labels[item.id]) {
    state.labels[item.id] = {
      ...state.labels[item.id],
      error_code: $("error-code").value,
      notes:      $("notes").value,
    };
  }
  if (state.cursor < state.manifest.length - 1) {
    state.cursor++;
    saveToStorage();
    renderItem();
  } else {
    saveToStorage();
    showDone();
  }
});

// Keyboard shortcuts
document.addEventListener("keydown", e => {
  if (!$("screen-label").classList.contains("active")) return;
  if (["INPUT","TEXTAREA","SELECT"].includes(e.target.tagName)) return;

  if (e.code === "Space") { e.preventDefault(); playAudio(); return; }

  const map = { "1": "correct", "2": "ambiguous", "3": "incorrect" };
  if (map[e.key]) {
    document.querySelector(`[data-label="${map[e.key]}"]`).click();
  }
  if (e.key === "ArrowRight" || e.key === "Enter") $("btn-next").click();
  if (e.key === "ArrowLeft")                       $("btn-prev").click();
});

// ── Screen: Done ─────────────────────────────────────────────────────────────

function showDone() {
  hide("screen-label");
  show("screen-done");

  const counts = { correct: 0, ambiguous: 0, incorrect: 0 };
  Object.values(state.labels).forEach(v => { if (counts[v.label] != null) counts[v.label]++; });

  $("count-correct").textContent   = counts.correct;
  $("count-ambiguous").textContent = counts.ambiguous;
  $("count-incorrect").textContent = counts.incorrect;
  $("done-sub").textContent =
    `${state.slpId} · ${Object.keys(state.labels).length} / ${state.manifest.length} etiket tamamlandı`;
}

$("btn-review").addEventListener("click", () => {
  hide("screen-done");
  show("screen-label");
  state.cursor = 0;
  renderItem();
});

// ── CSV Export ───────────────────────────────────────────────────────────────

$("btn-export").addEventListener("click", () => {
  const cols = [
    "sample_id","age_band","target_word","target_phone",
    "app_label","app_score",
    "slpl_id","slpl_label","slpl_error_code","notes","labeled_at",
  ];

  const rows = state.manifest.map(item => {
    const l = state.labels[item.id] || {};
    return [
      item.id,
      item.age_band    || "",
      item.target_word || "",
      item.target_phone || "",
      item.app_label   || "",
      item.app_score   != null ? item.app_score : "",
      state.slpId,
      l.label      || "",
      l.error_code || "",
      (l.notes || "").replace(/"/g, '""'),
      l.ts         || "",
    ];
  });

  const csvLines = [cols, ...rows].map(r =>
    r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(",")
  );
  const csv  = csvLines.join("\n");
  const blob = new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8;" });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement("a");
  const ts   = new Date().toISOString().slice(0,16).replace(/[T:]/g,"-");
  a.href     = url;
  a.download = `slp_labels_${state.slpId}_${ts}.csv`;
  a.click();
  URL.revokeObjectURL(url);
});
