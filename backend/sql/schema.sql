-- =====================================================================
-- AppScale MySQL Database Schema
-- Application Growth, Performance Simulation & Improvement Platform
-- Run against MySQL 8.0+ after creating database `appscale_db`
-- =====================================================================

CREATE DATABASE IF NOT EXISTS appscale_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE appscale_db;

-- 1. Users
CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  full_name VARCHAR(150) NOT NULL,
  email VARCHAR(255) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role VARCHAR(30) NOT NULL DEFAULT 'developer',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_users_email (email)
) ENGINE=InnoDB;

-- 2. Registered Applications
CREATE TABLE IF NOT EXISTS applications (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  app_name VARCHAR(200) NOT NULL,
  app_type VARCHAR(80) NOT NULL DEFAULT 'Web Application',
  description TEXT NULL,
  technologies VARCHAR(500) NULL,
  source_type VARCHAR(80) NULL DEFAULT 'Website URL',
  source_value VARCHAR(500) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_applications_user
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_applications_user (user_id)
) ENGINE=InnoDB;

-- 3. Application Static Analysis Results
CREATE TABLE IF NOT EXISTS analysis_results (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  application_id INT NULL,
  source_type VARCHAR(50) NOT NULL DEFAULT 'zip',
  source_name VARCHAR(255) NULL,
  result_json JSON NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_analysis_user
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_analysis_app
    FOREIGN KEY (application_id) REFERENCES applications(id) ON DELETE SET NULL,
  INDEX idx_analysis_user (user_id),
  INDEX idx_analysis_app (application_id)
) ENGINE=InnoDB;

-- 4. Feature Comparisons
CREATE TABLE IF NOT EXISTS feature_comparisons (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  application_id INT NULL,
  competitor_name VARCHAR(200) NOT NULL,
  comparison_json JSON NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_comparison_user
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_comparison_app
    FOREIGN KEY (application_id) REFERENCES applications(id) ON DELETE SET NULL,
  INDEX idx_comparison_user (user_id)
) ENGINE=InnoDB;

-- 5. Improvement Suggestions / Recommendations
CREATE TABLE IF NOT EXISTS recommendations (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  application_id INT NULL,
  title VARCHAR(255) NOT NULL,
  category VARCHAR(80) NOT NULL,
  priority VARCHAR(30) NOT NULL DEFAULT 'Medium',
  effort VARCHAR(30) NOT NULL DEFAULT 'Medium',
  description TEXT NOT NULL,
  benefit TEXT NULL,
  status VARCHAR(30) NOT NULL DEFAULT 'pending',
  source VARCHAR(50) NOT NULL DEFAULT 'rule_engine',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_recommendations_user
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_recommendations_app
    FOREIGN KEY (application_id) REFERENCES applications(id) ON DELETE SET NULL,
  INDEX idx_recommendations_user (user_id),
  INDEX idx_recommendations_app (application_id)
) ENGINE=InnoDB;

-- 6. Simulation Runs (Growth, Traffic, Capacity, Performance, Cost, Autoscaling, Failure, Scenario)
CREATE TABLE IF NOT EXISTS simulation_runs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  application_id INT NULL,
  simulation_type VARCHAR(60) NOT NULL,
  label VARCHAR(200) NULL,
  input_json JSON NOT NULL,
  result_json JSON NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_simulation_user
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_simulation_app
    FOREIGN KEY (application_id) REFERENCES applications(id) ON DELETE SET NULL,
  INDEX idx_simulation_user_type (user_id, simulation_type),
  INDEX idx_simulation_app (application_id)
) ENGINE=InnoDB;

-- 7. Saved Discovered Similar Applications
CREATE TABLE IF NOT EXISTS saved_discoveries (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  application_id INT NULL,
  external_id VARCHAR(200) NOT NULL,
  app_name VARCHAR(200) NOT NULL,
  category VARCHAR(100) NULL,
  similarity_score DECIMAL(5,2) NULL,
  metadata_json JSON NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_discovery_user
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_discovery_app
    FOREIGN KEY (application_id) REFERENCES applications(id) ON DELETE SET NULL,
  UNIQUE KEY uq_user_external (user_id, external_id),
  INDEX idx_discovery_user (user_id)
) ENGINE=InnoDB;

-- 8. Authorized Monitoring Metrics
CREATE TABLE IF NOT EXISTS monitoring_metrics (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  application_id INT NOT NULL,
  cpu_percent DECIMAL(5,2) NOT NULL DEFAULT 0,
  memory_percent DECIMAL(5,2) NOT NULL DEFAULT 0,
  response_time_ms DECIMAL(10,2) NOT NULL DEFAULT 0,
  requests_per_sec DECIMAL(10,2) NOT NULL DEFAULT 0,
  error_rate_percent DECIMAL(5,2) NOT NULL DEFAULT 0,
  source VARCHAR(60) NOT NULL DEFAULT 'manual',
  recorded_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_metrics_user
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_metrics_app
    FOREIGN KEY (application_id) REFERENCES applications(id) ON DELETE CASCADE,
  INDEX idx_metrics_app_time (application_id, recorded_at)
) ENGINE=InnoDB;

-- 9. Generated Reports
CREATE TABLE IF NOT EXISTS reports (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  application_id INT NULL,
  report_type VARCHAR(60) NOT NULL DEFAULT 'comprehensive',
  title VARCHAR(255) NOT NULL,
  report_json JSON NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_reports_user
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_reports_app
    FOREIGN KEY (application_id) REFERENCES applications(id) ON DELETE SET NULL,
  INDEX idx_reports_user (user_id)
) ENGINE=InnoDB;
