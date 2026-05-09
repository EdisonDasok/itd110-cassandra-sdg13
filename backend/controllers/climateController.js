const fs = require("fs");
const csv = require("csv-parser");
const { getClient } = require("../config/db");

const TABLE_BY_GEOGRAPHY = "climate_indicators_by_geography";
const TABLE_BY_INDICATOR = "climate_indicators_by_indicator";

function normalizeKey(key) {
  return String(key || "")
    .toLowerCase()
    .replace(/[_\-().]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function getValue(row, possibleKeys) {
  const normalizedRow = {};
  for (const key of Object.keys(row)) {
    normalizedRow[normalizeKey(key)] = row[key];
  }

  for (const key of possibleKeys) {
    const normalizedKey = normalizeKey(key);
    if (Object.prototype.hasOwnProperty.call(normalizedRow, normalizedKey)) {
      return normalizedRow[normalizedKey];
    }
  }

  return "";
}

function cleanText(value, fallback = "") {
  const cleaned = String(value || "").replace(/\s+/g, " ").trim();
  return cleaned || fallback;
}

function parseNumber(value) {
  if (value === undefined || value === null) return null;
  const cleaned = String(value)
    .replace(/,/g, "")
    .replace(/%/g, "")
    .replace(/[<>]/g, "")
    .trim();

  if (!cleaned || cleaned === ".." || cleaned === "-" || cleaned.toLowerCase() === "na") {
    return null;
  }

  const parsed = Number.parseFloat(cleaned);
  return Number.isFinite(parsed) ? parsed : null;
}

function parseYear(value) {
  if (value === undefined || value === null || value === "") return null;
  const match = String(value).match(/\d{4}/);
  if (!match) return null;
  const parsed = Number.parseInt(match[0], 10);
  return Number.isInteger(parsed) ? parsed : null;
}

function normalizeRecord(raw) {
  const record_id = cleanText(raw.record_id || raw.recordId).toLowerCase().replace(/\s+/g, "_");
  const geography = cleanText(raw.geography, "Philippines");
  const indicator_code = cleanText(raw.indicator_code || raw.indicatorCode);
  const indicator_name = cleanText(raw.indicator_name || raw.indicatorName);

  return {
    record_id,
    sdg_goal: cleanText(raw.sdg_goal || raw.sdgGoal, "SDG 13 - Climate Action"),
    target_code: cleanText(raw.target_code || raw.targetCode),
    indicator_code,
    indicator_name,
    geography,
    unit: cleanText(raw.unit),
    baseline_year: parseYear(raw.baseline_year ?? raw.baselineYear),
    baseline_value: parseNumber(raw.baseline_value ?? raw.baselineValue),
    latest_year: parseYear(raw.latest_year ?? raw.latestYear),
    latest_value: parseNumber(raw.latest_value ?? raw.latestValue),
    target_year: parseYear(raw.target_year ?? raw.targetYear),
    target_value: parseNumber(raw.target_value ?? raw.targetValue),
    target_direction: cleanText(raw.target_direction || raw.targetDirection, "lower_is_better"),
    data_source_agency: cleanText(raw.data_source_agency || raw.dataSourceAgency, "Philippine SDG Database"),
    notes: cleanText(raw.notes),
    source_url: cleanText(raw.source_url || raw.sourceUrl),
    created_at: raw.created_at || new Date(),
    updated_at: new Date(),
  };
}

function mapCsvRow(row) {
  const raw = {
    record_id: getValue(row, ["record_id", "record id", "id"]),
    sdg_goal: getValue(row, ["sdg_goal", "sdg goal", "goal"]),
    target_code: getValue(row, ["target_code", "target code", "target"]),
    indicator_code: getValue(row, ["indicator_code", "indicator code", "indicator"]),
    indicator_name: getValue(row, ["indicator_name", "indicator name", "indicator description"]),
    geography: getValue(row, ["geography", "geoarea name", "region", "area", "location"]),
    unit: getValue(row, ["unit", "units", "unit of measure"]),
    baseline_year: getValue(row, ["baseline_year", "baseline year"]),
    baseline_value: getValue(row, ["baseline_value", "baseline value"]),
    latest_year: getValue(row, ["latest_year", "latest year", "year"]),
    latest_value: getValue(row, ["latest_value", "latest value", "value"]),
    target_year: getValue(row, ["target_year", "target year"]),
    target_value: getValue(row, ["target_value", "target value"]),
    target_direction: getValue(row, ["target_direction", "target direction"]),
    data_source_agency: getValue(row, ["data_source_agency", "data source agency", "source"]),
    notes: getValue(row, ["notes", "remarks"]),
    source_url: getValue(row, ["source_url", "source url", "url", "link"]),
  };

  const record = normalizeRecord(raw);

  if (!record.record_id || !record.geography || !record.indicator_code || !record.indicator_name) {
    return null;
  }

  return record;
}

function rowToRecord(row) {
  return {
    record_id: row.record_id,
    sdg_goal: row.sdg_goal,
    target_code: row.target_code,
    indicator_code: row.indicator_code,
    indicator_name: row.indicator_name,
    geography: row.geography,
    unit: row.unit,
    baseline_year: row.baseline_year,
    baseline_value: row.baseline_value,
    latest_year: row.latest_year,
    latest_value: row.latest_value,
    target_year: row.target_year,
    target_value: row.target_value,
    target_direction: row.target_direction,
    data_source_agency: row.data_source_agency,
    notes: row.notes,
    source_url: row.source_url,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

function sortRecords(a, b) {
  return (
    String(a.geography || "").localeCompare(String(b.geography || "")) ||
    String(a.indicator_code || "").localeCompare(String(b.indicator_code || "")) ||
    String(a.record_id || "").localeCompare(String(b.record_id || ""))
  );
}

async function insertRecord(client, record) {
  const insertByGeography = `
    INSERT INTO ${TABLE_BY_GEOGRAPHY}
    (geography, indicator_code, record_id, sdg_goal, target_code, indicator_name, unit,
     baseline_year, baseline_value, latest_year, latest_value, target_year, target_value,
     target_direction, data_source_agency, notes, source_url, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `;

  const valuesByGeography = [
    record.geography,
    record.indicator_code,
    record.record_id,
    record.sdg_goal,
    record.target_code,
    record.indicator_name,
    record.unit,
    record.baseline_year,
    record.baseline_value,
    record.latest_year,
    record.latest_value,
    record.target_year,
    record.target_value,
    record.target_direction,
    record.data_source_agency,
    record.notes,
    record.source_url,
    record.created_at,
    record.updated_at,
  ];

  const insertByIndicator = `
    INSERT INTO ${TABLE_BY_INDICATOR}
    (indicator_code, geography, record_id, sdg_goal, target_code, indicator_name, unit,
     baseline_year, baseline_value, latest_year, latest_value, target_year, target_value,
     target_direction, data_source_agency, notes, source_url, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `;

  const valuesByIndicator = [
    record.indicator_code,
    record.geography,
    record.record_id,
    record.sdg_goal,
    record.target_code,
    record.indicator_name,
    record.unit,
    record.baseline_year,
    record.baseline_value,
    record.latest_year,
    record.latest_value,
    record.target_year,
    record.target_value,
    record.target_direction,
    record.data_source_agency,
    record.notes,
    record.source_url,
    record.created_at,
    record.updated_at,
  ];

  await client.execute(insertByGeography, valuesByGeography, { prepare: true });
  await client.execute(insertByIndicator, valuesByIndicator, { prepare: true });
}

async function deleteRecordFromTables(client, geography, indicatorCode, recordId) {
  await client.execute(
    `DELETE FROM ${TABLE_BY_GEOGRAPHY} WHERE geography = ? AND indicator_code = ? AND record_id = ?`,
    [geography, indicatorCode, recordId],
    { prepare: true }
  );

  await client.execute(
    `DELETE FROM ${TABLE_BY_INDICATOR} WHERE indicator_code = ? AND geography = ? AND record_id = ?`,
    [indicatorCode, geography, recordId],
    { prepare: true }
  );
}

async function getRecords(req, res) {
  try {
    const client = getClient();
    const { geography, indicator, limit = 5000 } = req.query;
    const parsedLimit = Math.min(Math.max(Number.parseInt(limit, 10) || 5000, 1), 5000);

    let result;

    if (geography) {
      result = await client.execute(
        `SELECT * FROM ${TABLE_BY_GEOGRAPHY} WHERE geography = ? LIMIT ${parsedLimit}`,
        [geography],
        { prepare: true }
      );
    } else if (indicator) {
      result = await client.execute(
        `SELECT * FROM ${TABLE_BY_INDICATOR} WHERE indicator_code = ? LIMIT ${parsedLimit}`,
        [indicator],
        { prepare: true }
      );
    } else {
      result = await client.execute(`SELECT * FROM ${TABLE_BY_GEOGRAPHY} LIMIT ${parsedLimit}`);
    }

    const records = result.rows.map(rowToRecord).sort(sortRecords);
    res.json(records);
  } catch (error) {
    console.error("GET /api/climate failed:", error);
    res.status(500).json({ message: "Failed to fetch climate action records." });
  }
}

async function getGeographies(req, res) {
  try {
    const client = getClient();
    const result = await client.execute(`SELECT geography FROM ${TABLE_BY_GEOGRAPHY} LIMIT 5000`);
    const geographies = [...new Set(result.rows.map((row) => row.geography))]
      .filter(Boolean)
      .sort((a, b) => a.localeCompare(b));

    res.json(geographies);
  } catch (error) {
    console.error("GET /api/climate/geographies failed:", error);
    res.status(500).json({ message: "Failed to fetch geographies." });
  }
}

async function getIndicators(req, res) {
  try {
    const client = getClient();
    const result = await client.execute(`SELECT indicator_code, indicator_name FROM ${TABLE_BY_GEOGRAPHY} LIMIT 5000`);
    const indicatorMap = new Map();

    for (const row of result.rows) {
      if (row.indicator_code) {
        indicatorMap.set(row.indicator_code, row.indicator_name || row.indicator_code);
      }
    }

    const indicators = [...indicatorMap.entries()]
      .map(([code, name]) => ({ code, name }))
      .sort((a, b) => a.code.localeCompare(b.code));

    res.json(indicators);
  } catch (error) {
    console.error("GET /api/climate/indicators failed:", error);
    res.status(500).json({ message: "Failed to fetch indicators." });
  }
}

async function getStats(req, res) {
  try {
    const client = getClient();
    const result = await client.execute(
      `SELECT geography, indicator_code, baseline_year, latest_year, latest_value FROM ${TABLE_BY_GEOGRAPHY} LIMIT 5000`
    );

    const rows = result.rows;
    const geographies = new Set();
    const indicators = new Set();
    const years = [];
    let totalLatest = 0;
    let latestCount = 0;

    for (const row of rows) {
      if (row.geography) geographies.add(row.geography);
      if (row.indicator_code) indicators.add(row.indicator_code);
      if (Number.isInteger(row.baseline_year)) years.push(row.baseline_year);
      if (Number.isInteger(row.latest_year)) years.push(row.latest_year);
      if (typeof row.latest_value === "number") {
        totalLatest += row.latest_value;
        latestCount += 1;
      }
    }

    res.json({
      totalRecords: rows.length,
      totalGeographies: geographies.size,
      totalIndicators: indicators.size,
      minYear: years.length ? Math.min(...years) : null,
      maxYear: years.length ? Math.max(...years) : null,
      averageLatestValue: latestCount ? Number((totalLatest / latestCount).toFixed(2)) : null,
    });
  } catch (error) {
    console.error("GET /api/climate/stats failed:", error);
    res.status(500).json({ message: "Failed to fetch dashboard statistics." });
  }
}

async function importCsv(req, res) {
  if (!req.file) {
    return res.status(400).json({ message: "Please upload a CSV file first." });
  }

  const records = [];
  const skippedRows = [];

  try {
    await new Promise((resolve, reject) => {
      fs.createReadStream(req.file.path)
        .pipe(csv())
        .on("data", (row) => {
          const mapped = mapCsvRow(row);
          if (mapped) {
            records.push(mapped);
          } else {
            skippedRows.push(row);
          }
        })
        .on("end", resolve)
        .on("error", reject);
    });

    const client = getClient();
    const replace = req.query.replace !== "false";

    if (replace) {
      await client.execute(`TRUNCATE ${TABLE_BY_GEOGRAPHY}`);
      await client.execute(`TRUNCATE ${TABLE_BY_INDICATOR}`);
    }

    for (const record of records) {
      await insertRecord(client, record);
    }

    fs.unlink(req.file.path, () => {});

    res.json({
      message: `Imported ${records.length} SDG 13 records successfully.`,
      imported: records.length,
      skipped: skippedRows.length,
      replacedExistingData: replace,
    });
  } catch (error) {
    console.error("POST /api/climate/import failed:", error);
    if (req.file?.path) fs.unlink(req.file.path, () => {});
    res.status(500).json({ message: "CSV import failed. Check the CSV columns and try again." });
  }
}

async function createRecord(req, res) {
  try {
    const client = getClient();
    const record = normalizeRecord(req.body);
    record.created_at = new Date();
    record.updated_at = new Date();

    if (!record.record_id || !record.geography || !record.indicator_code || !record.indicator_name) {
      return res.status(400).json({
        message: "Record ID, geography, indicator code, and indicator name are required.",
      });
    }

    await insertRecord(client, record);
    res.status(201).json(record);
  } catch (error) {
    console.error("POST /api/climate failed:", error);
    res.status(500).json({ message: "Failed to create record." });
  }
}

async function updateRecord(req, res) {
  try {
    const client = getClient();
    const oldGeography = cleanText(req.body.oldGeography || req.body.geography);
    const oldIndicatorCode = cleanText(req.body.oldIndicatorCode || req.body.indicator_code || req.body.indicatorCode);
    const oldRecordId = cleanText(req.body.oldRecordId || req.params.recordId);

    const record = normalizeRecord({ ...req.body, record_id: req.params.recordId || req.body.record_id });
    record.record_id = cleanText(req.body.record_id || req.params.recordId).toLowerCase().replace(/\s+/g, "_");
    record.updated_at = new Date();

    if (!oldGeography || !oldIndicatorCode || !oldRecordId) {
      return res.status(400).json({ message: "Old Cassandra key values are required for update." });
    }

    if (!record.record_id || !record.geography || !record.indicator_code || !record.indicator_name) {
      return res.status(400).json({
        message: "Record ID, geography, indicator code, and indicator name are required.",
      });
    }

    await deleteRecordFromTables(client, oldGeography, oldIndicatorCode, oldRecordId);
    await insertRecord(client, record);

    res.json(record);
  } catch (error) {
    console.error("PUT /api/climate/:recordId failed:", error);
    res.status(500).json({ message: "Failed to update record." });
  }
}

async function deleteRecord(req, res) {
  try {
    const client = getClient();
    const recordId = cleanText(req.params.recordId);
    const geography = cleanText(req.body.geography || req.query.geography);
    const indicatorCode = cleanText(req.body.indicator_code || req.body.indicatorCode || req.query.indicator_code || req.query.indicatorCode);

    if (!recordId || !geography || !indicatorCode) {
      return res.status(400).json({
        message: "Record ID, geography, and indicator code are required to delete a Cassandra row.",
      });
    }

    await deleteRecordFromTables(client, geography, indicatorCode, recordId);
    res.json({ message: "Record deleted successfully." });
  } catch (error) {
    console.error("DELETE /api/climate/:recordId failed:", error);
    res.status(500).json({ message: "Failed to delete record." });
  }
}

module.exports = {
  getRecords,
  getGeographies,
  getIndicators,
  getStats,
  importCsv,
  createRecord,
  updateRecord,
  deleteRecord,
};
