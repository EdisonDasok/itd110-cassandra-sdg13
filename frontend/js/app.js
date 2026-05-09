const API_URL = "http://localhost:3000/api/climate";

const elements = {
  csvFile: document.getElementById("csvFile"),
  fileName: document.getElementById("fileName"),
  importBtn: document.getElementById("importBtn"),
  refreshBtn: document.getElementById("refreshBtn"),
  statusMessage: document.getElementById("statusMessage"),
  geographyFilter: document.getElementById("geographyFilter"),
  indicatorFilter: document.getElementById("indicatorFilter"),
  searchInput: document.getElementById("searchInput"),
  addRecordBtn: document.getElementById("addRecordBtn"),
  recordsBody: document.getElementById("recordsBody"),
  tableCount: document.getElementById("tableCount"),
  totalRecords: document.getElementById("totalRecords"),
  totalGeographies: document.getElementById("totalGeographies"),
  totalIndicators: document.getElementById("totalIndicators"),
  yearRange: document.getElementById("yearRange"),
  recordDialog: document.getElementById("recordDialog"),
  recordForm: document.getElementById("recordForm"),
  modalTitle: document.getElementById("modalTitle"),
  closeModalBtn: document.getElementById("closeModalBtn"),
  cancelBtn: document.getElementById("cancelBtn"),
  oldRecordId: document.getElementById("oldRecordId"),
  oldGeography: document.getElementById("oldGeography"),
  oldIndicatorCode: document.getElementById("oldIndicatorCode"),
  recordIdInput: document.getElementById("recordIdInput"),
  geographyInput: document.getElementById("geographyInput"),
  targetCodeInput: document.getElementById("targetCodeInput"),
  indicatorCodeInput: document.getElementById("indicatorCodeInput"),
  indicatorNameInput: document.getElementById("indicatorNameInput"),
  unitInput: document.getElementById("unitInput"),
  baselineYearInput: document.getElementById("baselineYearInput"),
  baselineValueInput: document.getElementById("baselineValueInput"),
  latestYearInput: document.getElementById("latestYearInput"),
  latestValueInput: document.getElementById("latestValueInput"),
  targetYearInput: document.getElementById("targetYearInput"),
  targetValueInput: document.getElementById("targetValueInput"),
  targetDirectionInput: document.getElementById("targetDirectionInput"),
  dataSourceAgencyInput: document.getElementById("dataSourceAgencyInput"),
  notesInput: document.getElementById("notesInput"),
  sourceUrlInput: document.getElementById("sourceUrlInput"),
};

let records = [];

function setStatus(message, type = "") {
  elements.statusMessage.textContent = message;
  elements.statusMessage.className = `status ${type}`;
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function valueOrDash(value) {
  if (value === null || value === undefined || value === "") return "—";
  const numeric = Number(value);
  return Number.isFinite(numeric)
    ? numeric.toLocaleString(undefined, { maximumFractionDigits: 2 })
    : escapeHtml(value);
}

function nullableNumber(value) {
  if (value === "" || value === null || value === undefined) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

async function fetchJson(url, options = {}) {
  const response = await fetch(url, options);
  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.message || "Request failed.");
  }

  return data;
}

async function loadStats() {
  try {
    const stats = await fetchJson(`${API_URL}/stats`);
    elements.totalRecords.textContent = stats.totalRecords ?? 0;
    elements.totalGeographies.textContent = stats.totalGeographies ?? 0;
    elements.totalIndicators.textContent = stats.totalIndicators ?? 0;
    elements.yearRange.textContent =
      stats.minYear && stats.maxYear ? `${stats.minYear}–${stats.maxYear}` : "—";
  } catch (error) {
    setStatus(error.message, "error");
  }
}

async function loadGeographies() {
  try {
    const geographies = await fetchJson(`${API_URL}/geographies`);
    const current = elements.geographyFilter.value;

    elements.geographyFilter.innerHTML = '<option value="">All Geographies</option>';
    for (const geography of geographies) {
      const option = document.createElement("option");
      option.value = geography;
      option.textContent = geography;
      elements.geographyFilter.appendChild(option);
    }

    elements.geographyFilter.value = current;
  } catch (error) {
    setStatus(error.message, "error");
  }
}

async function loadIndicators() {
  try {
    const indicators = await fetchJson(`${API_URL}/indicators`);
    const current = elements.indicatorFilter.value;

    elements.indicatorFilter.innerHTML = '<option value="">All Indicators</option>';
    for (const indicator of indicators) {
      const option = document.createElement("option");
      option.value = indicator.code;
      option.textContent = `${indicator.code} — ${indicator.name}`;
      elements.indicatorFilter.appendChild(option);
    }

    elements.indicatorFilter.value = current;
  } catch (error) {
    setStatus(error.message, "error");
  }
}

async function loadRecords() {
  try {
    const params = new URLSearchParams();
    const geography = elements.geographyFilter.value;
    const indicator = elements.indicatorFilter.value;

    if (geography) params.set("geography", geography);
    if (!geography && indicator) params.set("indicator", indicator);

    const url = params.toString() ? `${API_URL}?${params.toString()}` : API_URL;
    records = await fetchJson(url);

    renderRecords();
    await loadStats();
  } catch (error) {
    setStatus(error.message, "error");
  }
}

function renderRecords() {
  const keyword = elements.searchInput.value.trim().toLowerCase();
  const indicatorFilter = elements.indicatorFilter.value;

  let filtered = records;

  if (indicatorFilter && elements.geographyFilter.value) {
    filtered = filtered.filter((record) => record.indicator_code === indicatorFilter);
  }

  if (keyword) {
    filtered = filtered.filter((record) =>
      [
        record.record_id,
        record.geography,
        record.indicator_code,
        record.indicator_name,
        record.unit,
        record.data_source_agency,
        record.notes,
      ]
        .join(" ")
        .toLowerCase()
        .includes(keyword)
    );
  }

  elements.tableCount.textContent = `${filtered.length} shown`;

  if (!filtered.length) {
    elements.recordsBody.innerHTML = `
      <tr>
        <td colspan="7" class="empty">No matching records found.</td>
      </tr>
    `;
    return;
  }

  elements.recordsBody.innerHTML = filtered
    .map(
      (record) => `
      <tr>
        <td><strong>${escapeHtml(record.geography)}</strong></td>
        <td class="indicator-cell">
          <strong>${escapeHtml(record.indicator_code)}</strong>
          <small>${escapeHtml(record.indicator_name)}</small>
        </td>
        <td class="metric-cell">
          <strong>${valueOrDash(record.baseline_value)}</strong>
          <small>${escapeHtml(record.baseline_year || "—")} • ${escapeHtml(record.unit || "")}</small>
        </td>
        <td class="metric-cell">
          <strong>${valueOrDash(record.latest_value)}</strong>
          <small>${escapeHtml(record.latest_year || "—")} • ${escapeHtml(record.unit || "")}</small>
        </td>
        <td class="metric-cell">
          <strong>${valueOrDash(record.target_value)}</strong>
          <small>${escapeHtml(record.target_year || "—")}</small>
        </td>
        <td>${escapeHtml(record.target_direction || "—")}</td>
        <td>
          <div class="action-row">
            <button class="small-btn" data-action="edit" data-id="${escapeHtml(record.record_id)}">Edit</button>
            <button class="small-btn danger" data-action="delete" data-id="${escapeHtml(record.record_id)}">Delete</button>
          </div>
        </td>
      </tr>
    `
    )
    .join("");
}

function openModal(record = null) {
  elements.recordForm.reset();

  if (record) {
    elements.modalTitle.textContent = "Edit Record";
    elements.oldRecordId.value = record.record_id;
    elements.oldGeography.value = record.geography;
    elements.oldIndicatorCode.value = record.indicator_code;

    elements.recordIdInput.value = record.record_id;
    elements.geographyInput.value = record.geography;
    elements.targetCodeInput.value = record.target_code || "";
    elements.indicatorCodeInput.value = record.indicator_code;
    elements.indicatorNameInput.value = record.indicator_name;
    elements.unitInput.value = record.unit || "";
    elements.baselineYearInput.value = record.baseline_year ?? "";
    elements.baselineValueInput.value = record.baseline_value ?? "";
    elements.latestYearInput.value = record.latest_year ?? "";
    elements.latestValueInput.value = record.latest_value ?? "";
    elements.targetYearInput.value = record.target_year ?? "";
    elements.targetValueInput.value = record.target_value ?? "";
    elements.targetDirectionInput.value = record.target_direction || "lower_is_better";
    elements.dataSourceAgencyInput.value = record.data_source_agency || "";
    elements.notesInput.value = record.notes || "";
    elements.sourceUrlInput.value = record.source_url || "";
  } else {
    elements.modalTitle.textContent = "Add Record";
    elements.oldRecordId.value = "";
    elements.oldGeography.value = "";
    elements.oldIndicatorCode.value = "";
    elements.geographyInput.value = "Philippines";
    elements.targetCodeInput.value = "13.1";
    elements.indicatorCodeInput.value = "13.1.1";
    elements.targetDirectionInput.value = "lower_is_better";
    elements.dataSourceAgencyInput.value = "Manual Entry";
  }

  elements.recordDialog.showModal();
}

function closeModal() {
  elements.recordDialog.close();
}

function formPayload() {
  return {
    oldRecordId: elements.oldRecordId.value,
    oldGeography: elements.oldGeography.value,
    oldIndicatorCode: elements.oldIndicatorCode.value,
    record_id: elements.recordIdInput.value,
    sdg_goal: "SDG 13 - Climate Action",
    target_code: elements.targetCodeInput.value,
    indicator_code: elements.indicatorCodeInput.value,
    indicator_name: elements.indicatorNameInput.value,
    geography: elements.geographyInput.value,
    unit: elements.unitInput.value,
    baseline_year: nullableNumber(elements.baselineYearInput.value),
    baseline_value: nullableNumber(elements.baselineValueInput.value),
    latest_year: nullableNumber(elements.latestYearInput.value),
    latest_value: nullableNumber(elements.latestValueInput.value),
    target_year: nullableNumber(elements.targetYearInput.value),
    target_value: nullableNumber(elements.targetValueInput.value),
    target_direction: elements.targetDirectionInput.value,
    data_source_agency: elements.dataSourceAgencyInput.value || "Manual Entry",
    notes: elements.notesInput.value,
    source_url: elements.sourceUrlInput.value,
  };
}

async function saveRecord(event) {
  event.preventDefault();

  const isEditing = Boolean(elements.oldRecordId.value);
  const payload = formPayload();
  const recordId = encodeURIComponent(elements.oldRecordId.value || payload.record_id);

  try {
    if (isEditing) {
      await fetchJson(`${API_URL}/${recordId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      setStatus("Record updated successfully.", "success");
    } else {
      await fetchJson(API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      setStatus("Record created successfully.", "success");
    }

    closeModal();
    await refreshAll();
  } catch (error) {
    setStatus(error.message, "error");
  }
}

async function deleteRecord(recordId) {
  const record = records.find((item) => item.record_id === recordId);
  if (!record) return;

  const confirmed = confirm(`Delete ${record.indicator_code} for ${record.geography}?`);
  if (!confirmed) return;

  try {
    await fetchJson(`${API_URL}/${encodeURIComponent(recordId)}`, {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        geography: record.geography,
        indicator_code: record.indicator_code,
      }),
    });

    setStatus("Record deleted successfully.", "success");
    await refreshAll();
  } catch (error) {
    setStatus(error.message, "error");
  }
}

async function importCsv() {
  const file = elements.csvFile.files[0];

  if (!file) {
    setStatus("Please choose a CSV file first.", "error");
    return;
  }

  const formData = new FormData();
  formData.append("file", file);

  elements.importBtn.disabled = true;
  setStatus("Importing SDG 13 CSV records...");

  try {
    const result = await fetchJson(`${API_URL}/import?replace=true`, {
      method: "POST",
      body: formData,
    });

    setStatus(
      `${result.message} Skipped rows: ${result.skipped}. Existing data replaced: ${result.replacedExistingData ? "yes" : "no"}.`,
      "success"
    );

    await refreshAll();
  } catch (error) {
    setStatus(error.message, "error");
  } finally {
    elements.importBtn.disabled = !elements.csvFile.files[0];
  }
}

async function refreshAll() {
  await loadGeographies();
  await loadIndicators();
  await loadRecords();
}

elements.csvFile.addEventListener("change", () => {
  const file = elements.csvFile.files[0];
  elements.fileName.textContent = file ? file.name : "Choose SDG 13 CSV file";
  elements.importBtn.disabled = !file;
});

elements.importBtn.addEventListener("click", importCsv);
elements.refreshBtn.addEventListener("click", async () => {
  setStatus("Refreshing records...");
  await refreshAll();
  setStatus("Records refreshed.", "success");
});

elements.geographyFilter.addEventListener("change", loadRecords);
elements.indicatorFilter.addEventListener("change", loadRecords);
elements.searchInput.addEventListener("input", renderRecords);
elements.addRecordBtn.addEventListener("click", () => openModal());
elements.closeModalBtn.addEventListener("click", closeModal);
elements.cancelBtn.addEventListener("click", closeModal);
elements.recordForm.addEventListener("submit", saveRecord);

elements.recordsBody.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-action]");
  if (!button) return;

  const recordId = button.dataset.id;
  const action = button.dataset.action;
  const record = records.find((item) => item.record_id === recordId);

  if (action === "edit" && record) {
    openModal(record);
  }

  if (action === "delete") {
    deleteRecord(recordId);
  }
});

refreshAll();
