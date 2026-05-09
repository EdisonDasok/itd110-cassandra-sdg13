const cassandra = require("cassandra-driver");
require("dotenv").config();

const contactPoints = (process.env.CASSANDRA_CONTACT_POINTS || "127.0.0.1")
  .split(",")
  .map((point) => point.trim())
  .filter(Boolean);

const localDataCenter = process.env.CASSANDRA_DATACENTER || "datacenter1";
const keyspace = process.env.CASSANDRA_KEYSPACE || "climate_action";

let client;

async function initializeDatabase() {
  const rootClient = new cassandra.Client({
    contactPoints,
    localDataCenter,
  });

  try {
    await rootClient.connect();

    await rootClient.execute(`
      CREATE KEYSPACE IF NOT EXISTS ${keyspace}
      WITH replication = {
        'class': 'SimpleStrategy',
        'replication_factor': 1
      };
    `);

    await rootClient.shutdown();

    client = new cassandra.Client({
      contactPoints,
      localDataCenter,
      keyspace,
    });

    await client.connect();

    await client.execute(`
      CREATE TABLE IF NOT EXISTS climate_indicators_by_geography (
        geography text,
        indicator_code text,
        record_id text,
        sdg_goal text,
        target_code text,
        indicator_name text,
        unit text,
        baseline_year int,
        baseline_value double,
        latest_year int,
        latest_value double,
        target_year int,
        target_value double,
        target_direction text,
        data_source_agency text,
        notes text,
        source_url text,
        created_at timestamp,
        updated_at timestamp,
        PRIMARY KEY ((geography), indicator_code, record_id)
      );
    `);

    await client.execute(`
      CREATE TABLE IF NOT EXISTS climate_indicators_by_indicator (
        indicator_code text,
        geography text,
        record_id text,
        sdg_goal text,
        target_code text,
        indicator_name text,
        unit text,
        baseline_year int,
        baseline_value double,
        latest_year int,
        latest_value double,
        target_year int,
        target_value double,
        target_direction text,
        data_source_agency text,
        notes text,
        source_url text,
        created_at timestamp,
        updated_at timestamp,
        PRIMARY KEY ((indicator_code), geography, record_id)
      );
    `);

    console.log(`✅ Cassandra connected. Keyspace ready: ${keyspace}`);
    return client;
  } catch (error) {
    console.error("❌ Cassandra connection failed:", error.message);
    throw error;
  }
}

function getClient() {
  if (!client) {
    throw new Error("Cassandra client is not initialized. Call initializeDatabase() first.");
  }
  return client;
}

module.exports = {
  initializeDatabase,
  getClient,
  cassandra,
};
