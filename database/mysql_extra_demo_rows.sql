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
