-- 001: social sign-in (Google / GitHub).
-- Additive and safe to run more than once. Keeps all existing data.
USE foundrx_app;

-- Accounts created through Google/GitHub have no password until the user sets one.
ALTER TABLE users MODIFY password_hash VARCHAR(255) NULL;

-- Links an external identity (e.g. a Google account) to a FOUNDRX user.
CREATE TABLE IF NOT EXISTS oauth_identities (
  provider         VARCHAR(20)  NOT NULL,
  provider_user_id VARCHAR(100) NOT NULL,
  user_id          INT          NOT NULL,
  email            VARCHAR(191) NULL,
  created_at       TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (provider, provider_user_id),
  INDEX idx_oauth_user (user_id),
  CONSTRAINT fk_oauth_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;
