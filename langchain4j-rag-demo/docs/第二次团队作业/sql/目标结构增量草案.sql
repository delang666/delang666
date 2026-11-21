-- 知愿数据库目标结构草案，2026-11-21，未执行。
-- MySQL 8.0.16+；仅适用于核对结构后的隔离测试环境。
-- 只新增元表，不删除旧表，不回填旧会话，不自动添加旧表FK。
-- IF NOT EXISTS不验证已存在表是否符合本设计，部署前必须比对结构。
SET NAMES utf8mb4;

CREATE TABLE IF NOT EXISTS chat_session (
 id BIGINT NOT NULL AUTO_INCREMENT,
 public_token_hash CHAR(64) NOT NULL,
 title VARCHAR(120) NULL,
 status VARCHAR(16) NOT NULL DEFAULT 'active',
 created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
 updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
 PRIMARY KEY (id), UNIQUE KEY uk_session_token(public_token_hash),
 KEY idx_session_updated(updated_at,id),
 CONSTRAINT ck_session_status CHECK (status IN ('active','archived'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS admin_account (
 id BIGINT NOT NULL AUTO_INCREMENT,
 username VARCHAR(64) NOT NULL,
 password_hash VARCHAR(255) NOT NULL,
 enabled TINYINT NOT NULL DEFAULT 1,
 created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
 updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
 PRIMARY KEY (id), UNIQUE KEY uk_admin_username(username),
 CONSTRAINT ck_admin_enabled CHECK (enabled IN (0,1))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS data_source (
 id BIGINT NOT NULL AUTO_INCREMENT,
 name VARCHAR(120) NOT NULL,
 source_url VARCHAR(1000) NULL,
 data_kind VARCHAR(32) NOT NULL,
 verified_at DATETIME NULL,
 enabled TINYINT NOT NULL DEFAULT 1,
 created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
 updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
 PRIMARY KEY(id),
 CONSTRAINT ck_source_kind CHECK(data_kind IN ('admission','knowledge')),
 CONSTRAINT ck_source_enabled CHECK(enabled IN (0,1))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS knowledge_document (
 id BIGINT NOT NULL AUTO_INCREMENT,
 source_id BIGINT NOT NULL,
 maintainer_id BIGINT NULL,
 name VARCHAR(200) NOT NULL,
 storage_key VARCHAR(500) NOT NULL,
 version VARCHAR(40) NOT NULL,
 enabled TINYINT NOT NULL DEFAULT 0,
 index_status VARCHAR(16) NOT NULL DEFAULT 'pending',
 created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
 updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
 PRIMARY KEY(id), UNIQUE KEY uk_document_version(source_id,name,version),
 KEY idx_doc_state(enabled,index_status), KEY idx_doc_maintainer(maintainer_id),
 CONSTRAINT fk_doc_source FOREIGN KEY(source_id) REFERENCES data_source(id) ON DELETE RESTRICT,
 CONSTRAINT fk_doc_admin FOREIGN KEY(maintainer_id) REFERENCES admin_account(id) ON DELETE SET NULL,
 CONSTRAINT ck_doc_enabled CHECK(enabled IN (0,1)),
 CONSTRAINT ck_doc_index CHECK(index_status IN ('pending','running','ready','failed')),
 CONSTRAINT ck_doc_ready CHECK(enabled=0 OR index_status='ready')
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 下列旧表改造只作为注释，需完成备份、回填、孤立数据处理和兼容性验证后单独迁移。
-- ALTER TABLE chat_history ADD CONSTRAINT fk_history_session
-- FOREIGN KEY(sessionId) REFERENCES chat_session(id) ON DELETE RESTRICT;
-- ALTER TABLE university_score_cache ADD source_id BIGINT NULL,
-- ADD fetched_at DATETIME NULL, ADD expires_at DATETIME NULL,
-- ADD KEY idx_cache_expiry(expires_at),
-- ADD CONSTRAINT fk_cache_source FOREIGN KEY(source_id) REFERENCES data_source(id) ON DELETE RESTRICT;
-- ALTER TABLE university_score_cache MODIFY score_data MEDIUMTEXT NOT NULL;
