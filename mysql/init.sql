CREATE DATABASE IF NOT EXISTS shramsetu CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE shramsetu;

CREATE TABLE IF NOT EXISTS workers (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(120) NOT NULL,
    phone VARCHAR(15) NOT NULL UNIQUE,
    work_type VARCHAR(60) NOT NULL,
    language VARCHAR(16) NOT NULL,
    daily_wage DECIMAL(10, 2) NOT NULL,
    location VARCHAR(160) NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS jobs (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    worker_id BIGINT NOT NULL,
    employer_name VARCHAR(140) NULL,
    job_title VARCHAR(160) NOT NULL,
    daily_wage DECIMAL(10, 2) NOT NULL,
    start_date DATE NULL,
    expected_duration INT NULL,
    working_hours VARCHAR(80) NULL,
    responsibilities TEXT NULL,
    payment_date DATE NULL,
    payment_terms VARCHAR(240) NULL,
    status VARCHAR(24) NOT NULL DEFAULT 'ACTIVE',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_jobs_worker FOREIGN KEY (worker_id) REFERENCES workers(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS workdays (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    job_id BIGINT NOT NULL,
    completed_days INT NOT NULL,
    work_date DATE NOT NULL,
    notes VARCHAR(240) NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_workdays_job FOREIGN KEY (job_id) REFERENCES jobs(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS payments (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    job_id BIGINT NOT NULL,
    amount DECIMAL(10, 2) NOT NULL,
    payment_date DATE NOT NULL,
    payment_method VARCHAR(40) NOT NULL DEFAULT 'CASH',
    notes VARCHAR(240) NULL,
    client_request_id VARCHAR(64) NULL UNIQUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_payments_job FOREIGN KEY (job_id) REFERENCES jobs(id) ON DELETE CASCADE
);
