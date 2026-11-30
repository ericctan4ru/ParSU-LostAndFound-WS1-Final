-- ParSU-LostAndFound | Supabase PostgreSQL seed data (all fictional)
-- Run AFTER supabase_schema.sql. Preserves original 5 item examples,
-- original 3 claims + 1 release, and adds 12 realistic items for WS1 FRs.
BEGIN;
INSERT INTO categories (category_id, category_name) VALUES
 (1,'ID Card'),(2,'Flash Drive'),(3,'Umbrella'),(4,'Textbook'),
 (5,'Calculator'),(6,'Water Bottle'),(7,'Earphones'),(8,'Keys'),(9,'Backpack');
INSERT INTO storage_locations (location_id, location_name) VALUES
 (1,'Security Cabinet A'),(2,'Security Shelf B'),(3,'Found Items Desk'),(4,'Storage Shelf C');
INSERT INTO staff (staff_id, full_name, role) VALUES
 (1,'Guard Reyes','Security'),(2,'Officer Cruz','Prefect');
INSERT INTO finders (finder_id, full_name, contact) VALUES
 (1,'Ana Santos','Demo-only contact'),
 (2,'Marco Villanueva','Demo-only contact'),
 (3,'Liza Ramos','Demo-only contact'),
 (4,'Carlo Diaz','Demo-only contact');
INSERT INTO claimants (claimant_id, full_name, contact) VALUES
 (1,'Eric Dela Cruz','demo.one@example.invalid'),
 (2,'Jose Ramos','demo.two@example.invalid');
INSERT INTO items (item_id,category_id,location_id,finder_id,received_by,item_name,description,found_at,found_place) VALUES
 (101,2,1,1,1,'Black USB Drive','32 GB drive with blue keychain','2026-11-12 09:30:00','Campus Library'),
 (102,3,2,1,1,'Blue Umbrella','Foldable blue umbrella','2026-11-13 14:00:00','Building A'),
 (103,4,1,1,1,'Database Textbook','White name sticker inside cover','2026-11-14 11:00:00','Computer Laboratory'),
 (104,1,2,1,1,'Student ID Card','Blue lanyard with a clear ID holder','2026-11-16 08:15:00','Student Center'),
 (105,2,1,1,2,'Silver USB Drive','16 GB drive with a red cap','2026-11-17 13:20:00','Lecture Hall B'),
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
INSERT INTO claims (item_id,claim_no,claimant_id,reviewed_by,proof_description,decision,claim_date,decision_at) VALUES
 (101,1,1,NULL,'Described the blue keychain','Pending','2026-11-14 10:00:00',NULL),
 (101,2,2,2,'Could not describe the USB label','Rejected','2026-11-14 11:00:00','2026-11-14 12:00:00'),
 (103,1,2,2,'Provided matching textbook description','Approved','2026-11-15 09:00:00','2026-11-15 10:00:00');
INSERT INTO releases (item_id,claim_no,released_by,released_at,acknowledgment)
 VALUES(103,1,1,'2026-11-15 11:00:00','Demo receipt R-103');

-- Explicit seed IDs must not conflict with later generated IDs.
SELECT setval(pg_get_serial_sequence('items', 'item_id'), (SELECT MAX(item_id) FROM items), true);
SELECT setval(pg_get_serial_sequence('claimants', 'claimant_id'), (SELECT MAX(claimant_id) FROM claimants), true);
COMMIT;

-- Verification: 17 items, 9 categories, 4 locations, 4 finders,
-- 2 staff, 2 claimants, 3 claims, 1 release.
SELECT 'items' AS table_name, COUNT(*) AS count FROM items
UNION ALL SELECT 'categories', COUNT(*) FROM categories
UNION ALL SELECT 'claims', COUNT(*) FROM claims
UNION ALL SELECT 'releases', COUNT(*) FROM releases;
