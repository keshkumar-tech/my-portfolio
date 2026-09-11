-- =====================================================================
-- Portfolio Website Database Schema (MySQL)
-- Import this in MySQL Workbench: File > Run SQL Script > schema.sql
-- Then in backend/config/settings.py uncomment the MySQL DATABASES block
-- and run: python manage.py migrate  (Django will match this schema)
-- =====================================================================

CREATE DATABASE IF NOT EXISTS portfolio_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE portfolio_db;

-- Django's own auth_user table (created automatically by `migrate`,
-- shown here for reference only)
CREATE TABLE IF NOT EXISTS auth_user (
    id INT AUTO_INCREMENT PRIMARY KEY,
    password VARCHAR(128) NOT NULL,
    last_login DATETIME(6) NULL,
    is_superuser TINYINT(1) NOT NULL,
    username VARCHAR(150) NOT NULL UNIQUE,
    first_name VARCHAR(150) NOT NULL,
    last_name VARCHAR(150) NOT NULL,
    email VARCHAR(254) NOT NULL,
    is_staff TINYINT(1) NOT NULL,
    is_active TINYINT(1) NOT NULL,
    date_joined DATETIME(6) NOT NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS core_profile (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL UNIQUE,
    full_name VARCHAR(150),
    avatar VARCHAR(255),
    tagline VARCHAR(200),
    phone VARCHAR(30),
    location VARCHAR(150),
    github VARCHAR(200),
    linkedin VARCHAR(200),
    years_experience INT UNSIGNED DEFAULT 0,
    clients_satisfied INT UNSIGNED DEFAULT 0,
    FOREIGN KEY (user_id) REFERENCES auth_user(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS core_otp (
    id INT AUTO_INCREMENT PRIMARY KEY,
    email VARCHAR(254) NOT NULL,
    code VARCHAR(6) NOT NULL,
    created_at DATETIME(6) NOT NULL,
    used TINYINT(1) NOT NULL DEFAULT 0
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS core_project (
    id INT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(200) NOT NULL,
    description LONGTEXT NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'active',
    tech_stack VARCHAR(300),
    thumbnail VARCHAR(255),
    zip_file VARCHAR(255),
    live_url VARCHAR(200),
    repo_url VARCHAR(200),
    `order` INT UNSIGNED DEFAULT 0,
    created_at DATETIME(6) NOT NULL,
    updated_at DATETIME(6) NOT NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS core_projectfolder (
    id INT AUTO_INCREMENT PRIMARY KEY,
    project_id INT NOT NULL,
    name VARCHAR(150) NOT NULL,
    parent_id INT NULL,
    FOREIGN KEY (project_id) REFERENCES core_project(id) ON DELETE CASCADE,
    FOREIGN KEY (parent_id) REFERENCES core_projectfolder(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS core_projectfile (
    id INT AUTO_INCREMENT PRIMARY KEY,
    project_id INT NOT NULL,
    folder_id INT NULL,
    filename VARCHAR(255) NOT NULL,
    content LONGTEXT,
    language VARCHAR(50) DEFAULT 'javascript',
    uploaded_file VARCHAR(255),
    created_at DATETIME(6) NOT NULL,
    updated_at DATETIME(6) NOT NULL,
    FOREIGN KEY (project_id) REFERENCES core_project(id) ON DELETE CASCADE,
    FOREIGN KEY (folder_id) REFERENCES core_projectfolder(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS core_certificate (
    id INT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(200) NOT NULL,
    description LONGTEXT,
    date DATE NOT NULL,
    image VARCHAR(255) NOT NULL,
    `order` INT UNSIGNED DEFAULT 0
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS core_resume (
    id INT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(150) NOT NULL,
    file VARCHAR(255) NOT NULL,
    is_primary TINYINT(1) NOT NULL DEFAULT 0,
    uploaded_at DATETIME(6) NOT NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS core_notefolder (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    parent_id INT NULL,
    created_at DATETIME(6) NOT NULL,
    FOREIGN KEY (parent_id) REFERENCES core_notefolder(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS core_note (
    id INT AUTO_INCREMENT PRIMARY KEY,
    folder_id INT NULL,
    title VARCHAR(200) NOT NULL,
    file VARCHAR(255),
    content LONGTEXT,
    created_at DATETIME(6) NOT NULL,
    FOREIGN KEY (folder_id) REFERENCES core_notefolder(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS core_sociallink (
    id INT AUTO_INCREMENT PRIMARY KEY,
    platform VARCHAR(100) NOT NULL,
    url VARCHAR(200) NOT NULL,
    icon VARCHAR(50),
    `order` INT UNSIGNED DEFAULT 0
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS core_experience (
    id INT AUTO_INCREMENT PRIMARY KEY,
    company VARCHAR(200) NOT NULL,
    role VARCHAR(200) NOT NULL,
    start_date DATE NOT NULL,
    end_date DATE NULL,
    is_current TINYINT(1) NOT NULL DEFAULT 0,
    description LONGTEXT NOT NULL,
    `order` INT UNSIGNED DEFAULT 0
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS core_skill (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    category VARCHAR(20) NOT NULL DEFAULT 'other',
    icon VARCHAR(50),
    proficiency INT UNSIGNED DEFAULT 80,
    `order` INT UNSIGNED DEFAULT 0
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS core_sitecontent (
    id INT AUTO_INCREMENT PRIMARY KEY,
    page VARCHAR(50) NOT NULL,
    `key` VARCHAR(100) NOT NULL,
    value LONGTEXT,
    UNIQUE KEY unique_page_key (page, `key`)
) ENGINE=InnoDB;

-- Note: Django's migrate command will create/verify these tables (plus
-- its own auth/admin/session tables) automatically the first time you run
-- `python manage.py migrate` against this database, so this file mainly
-- serves as documentation / a way to pre-create the DB & tables manually
-- in Workbench before pointing settings.py at it.
