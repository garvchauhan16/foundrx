-- =============================================================================
-- FOUNDRX database schema (MySQL 8.0+)
-- Run this first, then seed.sql. Safe to re-run: it drops and recreates tables.
-- =============================================================================

CREATE DATABASE IF NOT EXISTS foundrx_app CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE foundrx_app;

SET FOREIGN_KEY_CHECKS = 0;
DROP TABLE IF EXISTS oauth_identities, saved_startups, saved_builders, messages, notifications, milestones, projects, startup_members,
  applications, connections, startup_positions, startup_skills, startups,
  user_goals, user_interests, interests, user_skills, skills, profiles, users;
SET FOREIGN_KEY_CHECKS = 1;

-- 1. Accounts ---------------------------------------------------------------
CREATE TABLE users (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  email         VARCHAR(191) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NULL, -- NULL for accounts that only use Google/GitHub sign-in
  role          ENUM('member', 'admin') NOT NULL DEFAULT 'member',
  created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 1b. Linked social sign-ins (Google, GitHub) ----------------------------------
CREATE TABLE oauth_identities (
  provider         VARCHAR(20)  NOT NULL,
  provider_user_id VARCHAR(100) NOT NULL,
  user_id          INT          NOT NULL,
  email            VARCHAR(191) NULL,
  created_at       TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (provider, provider_user_id),
  INDEX idx_oauth_user (user_id),
  CONSTRAINT fk_oauth_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 2. Profile (1:1 with users) -------------------------------------------------
CREATE TABLE profiles (
  user_id              INT PRIMARY KEY,
  full_name            VARCHAR(120) NOT NULL,
  headline             VARCHAR(120) NOT NULL DEFAULT 'Builder',
  college              VARCHAR(150) NOT NULL DEFAULT '',
  location             VARCHAR(120) NOT NULL DEFAULT '',
  graduation_year      SMALLINT NULL,
  experience           ENUM('Student', 'Fresh Graduate', '1-2 years', '3-5 years', '5+ years') NOT NULL DEFAULT 'Student',
  availability         ENUM('Full-time', 'Part-time', 'Weekends', 'Flexible') NOT NULL DEFAULT 'Flexible',
  bio                  TEXT NULL,
  avatar_url           VARCHAR(255) NULL,
  avatar_color         VARCHAR(9) NOT NULL DEFAULT '#4F46E5',
  linkedin_url         VARCHAR(255) NULL,
  github_url           VARCHAR(255) NULL,
  onboarding_completed BOOLEAN NOT NULL DEFAULT FALSE,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_profile_name (full_name)
) ENGINE=InnoDB;

-- 3. Skills and interests catalogues + junctions -----------------------------
CREATE TABLE skills (
  id       INT AUTO_INCREMENT PRIMARY KEY,
  name     VARCHAR(80) NOT NULL UNIQUE,
  category ENUM('Engineering', 'Design', 'Product', 'Business', 'Marketing') NOT NULL DEFAULT 'Engineering'
) ENGINE=InnoDB;

CREATE TABLE user_skills (
  user_id  INT NOT NULL,
  skill_id INT NOT NULL,
  PRIMARY KEY (user_id, skill_id),
  FOREIGN KEY (user_id)  REFERENCES users(id)  ON DELETE CASCADE,
  FOREIGN KEY (skill_id) REFERENCES skills(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE interests (
  id   INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(80) NOT NULL UNIQUE
) ENGINE=InnoDB;

CREATE TABLE user_interests (
  user_id     INT NOT NULL,
  interest_id INT NOT NULL,
  PRIMARY KEY (user_id, interest_id),
  FOREIGN KEY (user_id)     REFERENCES users(id)     ON DELETE CASCADE,
  FOREIGN KEY (interest_id) REFERENCES interests(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE user_goals (
  id      INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  goal    VARCHAR(150) NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 4. Startups -----------------------------------------------------------------
CREATE TABLE startups (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  founder_id  INT NOT NULL,
  name        VARCHAR(120) NOT NULL,
  tagline     VARCHAR(200) NOT NULL,
  description TEXT NOT NULL,
  problem     TEXT NULL,
  solution    TEXT NULL,
  industry    VARCHAR(80) NOT NULL,
  stage       ENUM('Idea', 'Prototype', 'MVP', 'Launched', 'Scaling') NOT NULL DEFAULT 'Idea',
  logo_color  VARCHAR(9) NOT NULL DEFAULT '#4F46E5',
  website     VARCHAR(255) NULL,
  created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (founder_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_startup_industry (industry),
  INDEX idx_startup_stage (stage)
) ENGINE=InnoDB;

CREATE TABLE startup_skills (
  startup_id INT NOT NULL,
  skill_id   INT NOT NULL,
  PRIMARY KEY (startup_id, skill_id),
  FOREIGN KEY (startup_id) REFERENCES startups(id) ON DELETE CASCADE,
  FOREIGN KEY (skill_id)   REFERENCES skills(id)   ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE startup_positions (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  startup_id INT NOT NULL,
  title      VARCHAR(120) NOT NULL,
  FOREIGN KEY (startup_id) REFERENCES startups(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- Team of a startup. The founder is a member with role 'Founder'.
-- status: invited (waiting for the user to accept) or active.
CREATE TABLE startup_members (
  startup_id INT NOT NULL,
  user_id    INT NOT NULL,
  role       VARCHAR(100) NOT NULL DEFAULT 'Team Member',
  status     ENUM('invited', 'active') NOT NULL DEFAULT 'invited',
  invited_by INT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (startup_id, user_id),
  FOREIGN KEY (startup_id) REFERENCES startups(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id)    REFERENCES users(id)    ON DELETE CASCADE,
  FOREIGN KEY (invited_by) REFERENCES users(id)    ON DELETE SET NULL,
  INDEX idx_member_user (user_id, status)
) ENGINE=InnoDB;

-- 5. Applications to join a startup -----------------------------------------
CREATE TABLE applications (
  id           INT AUTO_INCREMENT PRIMARY KEY,
  startup_id   INT NOT NULL,
  applicant_id INT NOT NULL,
  position     VARCHAR(120) NOT NULL DEFAULT '',
  message      TEXT NOT NULL,
  availability VARCHAR(40) NOT NULL,
  status       ENUM('pending', 'accepted', 'rejected', 'withdrawn') NOT NULL DEFAULT 'pending',
  created_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_application (startup_id, applicant_id),
  FOREIGN KEY (startup_id)   REFERENCES startups(id) ON DELETE CASCADE,
  FOREIGN KEY (applicant_id) REFERENCES users(id)    ON DELETE CASCADE
) ENGINE=InnoDB;

-- 6. Connections between builders ------------------------------------------
-- The pair is stored once, smallest id first, so A->B and B->A cannot both exist.
CREATE TABLE connections (
  id           INT AUTO_INCREMENT PRIMARY KEY,
  user_low     INT NOT NULL,
  user_high    INT NOT NULL,
  requested_by INT NOT NULL,
  note         VARCHAR(280) NULL,  -- optional intro message sent with the request
  status       ENUM('pending', 'accepted') NOT NULL DEFAULT 'pending',
  created_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_pair (user_low, user_high),
  CHECK (user_low < user_high),
  FOREIGN KEY (user_low)     REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (user_high)    REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (requested_by) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 7. Projects and milestones --------------------------------------------------
-- A project belongs to its owner and, optionally, to a startup.
-- Access: the owner, or any active member of the linked startup.
CREATE TABLE projects (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  owner_id    INT NOT NULL,
  startup_id  INT NULL,
  name        VARCHAR(150) NOT NULL,
  description TEXT NULL,
  status      ENUM('Planning', 'In Progress', 'On Hold', 'Completed') NOT NULL DEFAULT 'Planning',
  start_date  DATE NULL,
  due_date    DATE NULL,
  created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (owner_id)   REFERENCES users(id)    ON DELETE CASCADE,
  FOREIGN KEY (startup_id) REFERENCES startups(id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE milestones (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  project_id  INT NOT NULL,
  title       VARCHAR(180) NOT NULL,
  description TEXT NULL,
  due_date    DATE NULL,
  priority    ENUM('Low', 'Medium', 'High') NOT NULL DEFAULT 'Medium',
  status      ENUM('Not Started', 'In Progress', 'Completed') NOT NULL DEFAULT 'Not Started',
  assignee_id INT NULL,
  created_by  INT NULL,
  created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (project_id)  REFERENCES projects(id) ON DELETE CASCADE,
  FOREIGN KEY (assignee_id) REFERENCES users(id)    ON DELETE SET NULL,
  FOREIGN KEY (created_by)  REFERENCES users(id)    ON DELETE SET NULL,
  INDEX idx_ms_project (project_id, status)
) ENGINE=InnoDB;

-- 8. Notifications ------------------------------------------------------------
CREATE TABLE notifications (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  user_id    INT NOT NULL,
  actor_id   INT NULL,
  type       VARCHAR(40) NOT NULL,
  message    VARCHAR(255) NOT NULL,
  link       VARCHAR(255) NULL,
  is_read    BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id)  REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (actor_id) REFERENCES users(id) ON DELETE SET NULL,
  INDEX idx_notif_user (user_id, is_read, created_at)
) ENGINE=InnoDB;

-- 9. Direct messages between connected builders ------------------------------
CREATE TABLE messages (
  id           INT AUTO_INCREMENT PRIMARY KEY,
  sender_id    INT NOT NULL,
  recipient_id INT NOT NULL,
  body         TEXT NOT NULL,
  read_at      TIMESTAMP NULL,
  created_at   TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP(3),
  FOREIGN KEY (sender_id)    REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (recipient_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_msg_pair (sender_id, recipient_id, created_at),
  INDEX idx_msg_inbox (recipient_id, read_at)
) ENGINE=InnoDB;

-- 10. Saved (bookmarked) builders and startups --------------------------------
CREATE TABLE saved_builders (
  user_id    INT NOT NULL,
  builder_id INT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, builder_id),
  FOREIGN KEY (user_id)    REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (builder_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_saved_builders_user (user_id, created_at)
) ENGINE=InnoDB;

CREATE TABLE saved_startups (
  user_id    INT NOT NULL,
  startup_id INT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, startup_id),
  FOREIGN KEY (user_id)    REFERENCES users(id)    ON DELETE CASCADE,
  FOREIGN KEY (startup_id) REFERENCES startups(id) ON DELETE CASCADE,
  INDEX idx_saved_startups_user (user_id, created_at)
) ENGINE=InnoDB;
