const express = require("express");
const multer = require("multer");
const path = require("path");
const fs = require("fs");

const {
  getRecords,
  getGeographies,
  getIndicators,
  getStats,
  importCsv,
  createRecord,
  updateRecord,
  deleteRecord,
} = require("../controllers/climateController");

const router = express.Router();

const uploadDir = path.join(__dirname, "..", "uploads");
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir);
}

const upload = multer({
  dest: uploadDir,
  fileFilter: (req, file, callback) => {
    if (file.mimetype === "text/csv" || file.originalname.toLowerCase().endsWith(".csv")) {
      callback(null, true);
    } else {
      callback(new Error("Only CSV files are allowed."));
    }
  },
});

router.get("/", getRecords);
router.get("/geographies", getGeographies);
router.get("/indicators", getIndicators);
router.get("/stats", getStats);
router.post("/import", upload.single("file"), importCsv);
router.post("/", createRecord);
router.put("/:recordId", updateRecord);
router.delete("/:recordId", deleteRecord);

module.exports = router;
