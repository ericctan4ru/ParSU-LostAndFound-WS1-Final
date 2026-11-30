-- ParSU-LostAndFound | MySQL 8.0.16+ (InnoDB)
CREATE DATABASE IF NOT EXISTS parsu_lostfound CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE parsu_lostfound;

CREATE TABLE categories (
  category_id INT PRIMARY KEY,
  category_name VARCHAR(80) NOT NULL,
  CONSTRAINT uq_category_name UNIQUE (category_name),
  CONSTRAINT ck_category_name CHECK (CHAR_LENGTH(TRIM(category_name)) > 0)
) ENGINE=InnoDB;

CREATE TABLE storage_locations (
  location_id INT PRIMARY KEY,
  location_name VARCHAR(100) NOT NULL,
  CONSTRAINT uq_location_name UNIQUE (location_name),
  CONSTRAINT ck_location_name CHECK (CHAR_LENGTH(TRIM(location_name)) > 0)
) ENGINE=InnoDB;

CREATE TABLE staff (
  staff_id INT PRIMARY KEY,
  full_name VARCHAR(120) NOT NULL,
  role ENUM('Security','Prefect','Administrator') NOT NULL,
  CONSTRAINT ck_staff_name CHECK (CHAR_LENGTH(TRIM(full_name)) > 0)
) ENGINE=InnoDB;

CREATE TABLE finders (
  finder_id INT PRIMARY KEY,
  full_name VARCHAR(120) NOT NULL,
  contact VARCHAR(100) NULL,
  CONSTRAINT ck_finder_name CHECK (CHAR_LENGTH(TRIM(full_name)) > 0)
) ENGINE=InnoDB;

CREATE TABLE claimants (
  claimant_id INT AUTO_INCREMENT PRIMARY KEY,
  full_name VARCHAR(120) NOT NULL,
  contact VARCHAR(100) NULL,
  CONSTRAINT ck_claimant_name CHECK (CHAR_LENGTH(TRIM(full_name)) > 0)
) ENGINE=InnoDB;

CREATE TABLE items (
  item_id INT AUTO_INCREMENT PRIMARY KEY,
  category_id INT NOT NULL,
  location_id INT NOT NULL,
  finder_id INT NOT NULL,
  received_by INT NOT NULL,
  item_name VARCHAR(120) NOT NULL,
  description VARCHAR(255) NOT NULL,
  found_at DATETIME NOT NULL,
  found_place VARCHAR(150) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_item_category FOREIGN KEY (category_id) REFERENCES categories(category_id) ON DELETE RESTRICT,
  CONSTRAINT fk_item_location FOREIGN KEY (location_id) REFERENCES storage_locations(location_id) ON DELETE RESTRICT,
  CONSTRAINT fk_item_finder FOREIGN KEY (finder_id) REFERENCES finders(finder_id) ON DELETE RESTRICT,
  CONSTRAINT fk_item_receiver FOREIGN KEY (received_by) REFERENCES staff(staff_id) ON DELETE RESTRICT,
  CONSTRAINT ck_item_name CHECK (CHAR_LENGTH(TRIM(item_name)) > 0),
  CONSTRAINT ck_item_description CHECK (CHAR_LENGTH(TRIM(description)) > 0),
  CONSTRAINT ck_found_place CHECK (CHAR_LENGTH(TRIM(found_place)) > 0)
) ENGINE=InnoDB;

-- Claim is an associative/transaction entity. A claimant may make more than one
-- attempt on an item, so (item_id, claimant_id) is NOT a unique key.
-- The local claim_no identifies each attempt within the parent item.
CREATE TABLE claims (
  item_id INT NOT NULL,
  claim_no INT NOT NULL,
  claimant_id INT NOT NULL,
  reviewed_by INT NULL,
  proof_description VARCHAR(255) NOT NULL,
  decision ENUM('Pending','Approved','Rejected') NOT NULL DEFAULT 'Pending',
  claim_date DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  decision_at DATETIME NULL,
  -- MySQL UNIQUE permits multiple NULLs: at most one approved claim per item.
  approved_item_id INT GENERATED ALWAYS AS
     (CASE WHEN decision = 'Approved' THEN item_id ELSE NULL END) STORED,
  CONSTRAINT pk_claims PRIMARY KEY (item_id, claim_no),
  CONSTRAINT uq_one_approved_per_item UNIQUE (approved_item_id),
  CONSTRAINT fk_claim_item FOREIGN KEY (item_id) REFERENCES items(item_id) ON DELETE RESTRICT,
  CONSTRAINT fk_claim_claimant FOREIGN KEY (claimant_id) REFERENCES claimants(claimant_id) ON DELETE RESTRICT,
  CONSTRAINT fk_claim_reviewer FOREIGN KEY (reviewed_by) REFERENCES staff(staff_id) ON DELETE RESTRICT,
  CONSTRAINT ck_claim_no CHECK (claim_no > 0),
  CONSTRAINT ck_claim_proof CHECK (CHAR_LENGTH(TRIM(proof_description)) > 0),
  CONSTRAINT ck_claim_review CHECK (
     (decision='Pending' AND reviewed_by IS NULL AND decision_at IS NULL) OR
     (decision IN ('Approved','Rejected') AND reviewed_by IS NOT NULL AND decision_at IS NOT NULL)
  )
) ENGINE=InnoDB;

-- Weak / identification-dependent: the same parent item can be released ONCE.
-- Composite FK ensures release is tied to an actual claim of the same item.
CREATE TABLE releases (
  item_id INT PRIMARY KEY,
  claim_no INT NOT NULL,
  released_by INT NOT NULL,
  released_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  acknowledgment VARCHAR(120) NOT NULL,
  CONSTRAINT fk_release_claim FOREIGN KEY (item_id, claim_no)
    REFERENCES claims(item_id, claim_no) ON DELETE RESTRICT,
  CONSTRAINT fk_release_staff FOREIGN KEY (released_by)
    REFERENCES staff(staff_id) ON DELETE RESTRICT,
  CONSTRAINT ck_ack CHECK (CHAR_LENGTH(TRIM(acknowledgment)) > 0)
) ENGINE=InnoDB;

-- MySQL trigger ensures a rejected/pending claim cannot be released even via raw SQL.
DELIMITER $$
CREATE TRIGGER trg_release_must_be_approved
BEFORE INSERT ON releases FOR EACH ROW
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM claims
    WHERE item_id=NEW.item_id AND claim_no=NEW.claim_no AND decision='Approved'
  ) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Release requires an approved claim';
  END IF;
END$$

CREATE TRIGGER trg_release_update_must_be_approved
BEFORE UPDATE ON releases FOR EACH ROW
BEGIN
  IF NEW.item_id <> OLD.item_id OR NOT EXISTS (
    SELECT 1 FROM claims
    WHERE item_id=NEW.item_id AND claim_no=NEW.claim_no AND decision='Approved'
  ) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Updated release must reference an approved claim of the same item';
  END IF;
END$$

CREATE TRIGGER trg_no_claim_after_release
BEFORE INSERT ON claims FOR EACH ROW
BEGIN
  IF EXISTS (SELECT 1 FROM releases WHERE item_id=NEW.item_id) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Item already released';
  END IF;
END$$

CREATE TRIGGER trg_keep_released_claim_approved
BEFORE UPDATE ON claims FOR EACH ROW
BEGIN
  IF EXISTS (
    SELECT 1 FROM releases WHERE item_id=OLD.item_id AND claim_no=OLD.claim_no
  ) AND (NEW.decision <> 'Approved' OR NEW.item_id <> OLD.item_id OR NEW.claim_no <> OLD.claim_no) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Cannot invalidate a completed release';
  END IF;
END$$
DELIMITER ;

CREATE INDEX idx_items_found_date ON items(found_at);
CREATE INDEX idx_claims_decision_date ON claims(decision, claim_date);

CREATE VIEW v_item_overview AS
SELECT i.item_id, i.item_name, i.description, i.found_at, i.found_place,
       c.category_name, l.location_name,
       CASE WHEN r.item_id IS NULL THEN 'Stored' ELSE 'Released' END AS item_status
FROM items i
JOIN categories c ON c.category_id=i.category_id
JOIN storage_locations l ON l.location_id=i.location_id
LEFT JOIN releases r ON r.item_id=i.item_id;

USE parsu_lostfound;

-- SAMPLE RECORDS. All names, contacts and examples are demonstrative.
INSERT INTO categories(category_id,category_name) VALUES
 (1,'ID Card'),(2,'Flash Drive'),(3,'Umbrella'),(4,'Textbook');
INSERT INTO storage_locations(location_id,location_name) VALUES
 (1,'Security Cabinet A'),(2,'Security Shelf B');
INSERT INTO staff(staff_id,full_name,role) VALUES
 (1,'Guard Reyes','Security'),(2,'Officer Cruz','Prefect');
INSERT INTO finders(finder_id,full_name,contact) VALUES
 (1,'Ana Santos','Demo-only contact');
INSERT INTO claimants(claimant_id,full_name,contact) VALUES
 (1,'Eric Dela Cruz','demo.one@example.invalid'),
 (2,'Jose Ramos','demo.two@example.invalid');
INSERT INTO items(item_id,category_id,location_id,finder_id,received_by,item_name,description,found_at,found_place) VALUES
 (101,2,1,1,1,'Black USB Drive','32 GB drive with blue keychain','2026-11-12 09:30:00','Campus Library'),
 (102,3,2,1,1,'Blue Umbrella','Foldable blue umbrella','2026-11-13 14:00:00','Building A'),
 (103,4,1,1,1,'Database Textbook','White name sticker inside cover','2026-11-14 11:00:00','Computer Laboratory');
-- Two NEW example item rows added for WS1 Week 14 to meet the 5-row list requirement.
-- They use existing category, finder, staff, and location IDs; no schema changes.
INSERT INTO items(item_id,category_id,location_id,finder_id,received_by,item_name,description,found_at,found_place) VALUES
 (104,1,2,1,1,'Student ID Card','Blue lanyard with a clear ID holder','2026-11-16 08:15:00','Student Center'),
 (105,2,1,1,2,'Silver USB Drive','16 GB drive with a red cap','2026-11-17 13:20:00','Lecture Hall B');

INSERT INTO claims(item_id,claim_no,claimant_id,reviewed_by,proof_description,decision,claim_date,decision_at) VALUES
 (101,1,1,NULL,'Described the blue keychain','Pending','2026-11-14 10:00:00',NULL),
 (101,2,2,2,'Could not describe the USB label','Rejected','2026-11-14 11:00:00','2026-11-14 12:00:00'),
 (103,1,2,2,'Provided matching textbook description','Approved','2026-11-15 09:00:00','2026-11-15 10:00:00');
INSERT INTO releases(item_id,claim_no,released_by,released_at,acknowledgment)
VALUES(103,1,1,'2026-11-15 11:00:00','Demo receipt R-103');

-- Verify loaded totals: 4 categories, 2 locations, 2 staff, 1 finder,
-- 2 claimants, 5 items, 3 claims, 1 release.
SELECT 'categories' AS entity, COUNT(*) AS total FROM categories
UNION ALL SELECT 'items', COUNT(*) FROM items
UNION ALL SELECT 'claims', COUNT(*) FROM claims
UNION ALL SELECT 'releases', COUNT(*) FROM releases;
-- OPTIONAL: to align a fresh MySQL copy with the WS1 final 17-item dataset.
-- Run ONLY after original schema.sql and seed.sql, in a clean separate MySQL DB.
-- DO NOT run against the user's existing working XAMPP DB if these IDs already exist.
USE parsu_lostfound;
INSERT INTO categories(category_id,category_name) VALUES
 (5,'Calculator'),(6,'Water Bottle'),(7,'Earphones'),(8,'Keys'),(9,'Backpack');
INSERT INTO storage_locations(location_id,location_name) VALUES
 (3,'Found Items Desk'),(4,'Storage Shelf C');
INSERT INTO finders(finder_id,full_name,contact) VALUES
 (2,'Marco Villanueva','Demo-only contact'),(3,'Liza Ramos','Demo-only contact'),(4,'Carlo Diaz','Demo-only contact');
INSERT INTO items(item_id,category_id,location_id,finder_id,received_by,item_name,description,found_at,found_place) VALUES
 (106,5,1,2,1,'Black Scientific Calculator','Casio-style calculator with blue protective case','2026-11-18 08:40:00','Engineering Building'),
 (107,6,3,3,1,'Green Water Bottle','Metal bottle with a mountain sticker','2026-11-18 15:10:00','Campus Gym'),
 (108,7,2,4,2,'White Wireless Earbuds','White charging case with no label','2026-11-19 10:25:00','Main Library'),
 (109,8,1,2,1,'Keychain with Three Keys','Silver house keys with a yellow key tag','2026-11-19 16:30:00','Main Gate'),
 (110,9,4,3,1,'Navy Blue Backpack','Backpack with a small front pocket and red zipper','2026-11-20 12:05:00','Student Lounge'),
 (111,4,3,4,2,'Programming Reference Book','Paperback book with pencil notes on pages','2026-11-20 14:20:00','Computer Laboratory'),
 (112,3,2,3,1,'Gray Compact Umbrella','Small umbrella with a black wrist strap','2026-11-21 07:55:00','Building B Lobby'),
 (113,1,1,2,2,'Library Access Card','Plastic access card in a transparent sleeve','2026-11-22 11:35:00','Campus Canteen'),
 (114,5,4,4,1,'White Basic Calculator','Small white calculator with scratched back cover','2026-11-23 09:15:00','Math Department'),
 (115,6,3,1,2,'Blue Sports Bottle','Reusable bottle with a black lid','2026-11-24 13:45:00','Basketball Court'),
 (116,2,1,3,1,'Red USB Flash Drive','64 GB red drive with a silver loop','2026-11-25 10:10:00','Study Hall'),
 (117,7,2,2,2,'Black Wired Earphones','In-ear earphones with a gray carrying pouch','2026-11-26 17:05:00','Bus Waiting Area');
SELECT COUNT(*) AS item_count_should_be_17 FROM items;
