-- Cassandra schema for ITD110 Lab Exercise #4: SDG 13 Climate Action
-- Keyspace: climate_action
-- Dataset source: PSA 2024 Consolidated SDG Watch, based on submissions as of 28 February 2025

CREATE KEYSPACE IF NOT EXISTS climate_action
WITH replication = {'class': 'SimpleStrategy', 'replication_factor': 1};

USE climate_action;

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
    PRIMARY KEY ((geography), indicator_code, record_id)
);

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
    PRIMARY KEY ((indicator_code), geography, record_id)
);

-- Suggested queries after importing data:
-- SELECT * FROM climate_indicators_by_geography WHERE geography = 'Philippines';
-- SELECT * FROM climate_indicators_by_indicator WHERE indicator_code = '13.1.3';
