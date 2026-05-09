const express = require("express");
const cors = require("cors");
require("dotenv").config();

const { initializeDatabase } = require("./config/db");
const climateRoutes = require("./routes/climateRoutes");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json({ limit: "3mb" }));
app.use(express.urlencoded({ extended: true }));

app.get("/", (req, res) => {
  res.json({
    message: "ITD110 Cassandra + Node.js API is running.",
    project: "SDG 13 Climate Action Indicator Tracker",
  });
});

app.use("/api/climate", climateRoutes);

app.use((error, req, res, next) => {
  console.error("Unhandled server error:", error);
  res.status(500).json({
    message: error.message || "Unexpected server error.",
  });
});

initializeDatabase()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`🚀 Server running at http://localhost:${PORT}`);
    });
  })
  .catch((error) => {
    console.error("Server did not start because Cassandra is unavailable.");
    console.error(error);
    process.exit(1);
  });
