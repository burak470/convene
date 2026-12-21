SET NAMES utf8mb4;
USE convene_db;

-- Chairs (demo password: Convene2026!)
INSERT IGNORE INTO `User` (`user_id`, `first_name`, `last_name`, `email`, `password`, `is_admin`, `affiliation`,
                           `title`, `address_country`, `address_city`, `address_zip_code`)
VALUES (1, 'Michael', 'Stonebraker', 'michael.stonebraker@mit.edu',
        'e34f5fab82e056671be9d71351fc74cf6ca65c89987674ef5ae78b6aa8bfc3e632a83f585ceb4578f36f4fceebd151b1', FALSE,
        'MIT CSAIL', 'Prof.', 'United States', 'Cambridge', '02139'),
       (2, 'Anastasia', 'Ailamaki', 'anastasia.ailamaki@epfl.ch',
        'e34f5fab82e056671be9d71351fc74cf6ca65c89987674ef5ae78b6aa8bfc3e632a83f585ceb4578f36f4fceebd151b1', FALSE,
        'EPFL', 'Prof.', 'Switzerland', 'Lausanne', '1015');

INSERT IGNORE INTO `Chair` (`user_id`)
VALUES (1),
       (2);

-- Active Conferences
INSERT IGNORE INTO `Conference` (`conference_id`, `name`, `location_city`, `location_country`, `start_date`, `end_date`,
                                 `submission_deadline`, `review_deadline`, `registration_deadline`, `attendee_count`,
                                 `chair_id`)
VALUES (1, 'SIGMOD 2027', 'Ankara', 'Turkiye', '2027-06-21', '2027-06-26', '2027-02-01 23:59:59', '2027-03-15 23:59:59',
        '2027-05-15 23:59:59', 420, 1),
       (2, 'VLDB 2027', 'London', 'United Kingdom', '2027-08-31', '2027-09-04', '2027-03-10 23:59:59',
        '2027-04-20 23:59:59', '2027-07-15 23:59:59', 380, 2);

-- Tracks
INSERT IGNORE INTO `Track` (`track_id`, `name`, `description`, `conference_id`)
VALUES (1, 'Storage Systems', 'LSM trees, NVRAM, flash storage, and write-amplification minimization', 1),
       (2, 'Query Processing', 'Vectorized query execution, learned cardinality estimation, and JIT compilation', 1),
       (3, 'Data Mining', 'Scalable graph analytics and pattern mining on large distributed datasets', 1),
       (4, 'Distributed Systems', 'Cloud-native transactions, replication, and consensus protocols', 1),
       (5, 'Machine Learning & Databases', 'ML-enhanced database internals and data systems for AI workloads', 2),
       (6, 'Core Database Systems', 'Concurrency control, indexing, and buffer management', 2);

-- Benefits
INSERT IGNORE INTO `Benefit` (`benefit_id`, `name`, `description`, `category`)
VALUES (1, 'Best Paper Award Naming Rights', 'Exclusive right to name and fund a track Best Paper Award',
        'Naming Rights'),
       (2, 'VIP Exhibition Booth (6x6m)', 'Prime exhibition space in the main hall foyer with full AV setup', 'Booth'),
       (3, 'Standard Exhibition Booth (3x3m)', 'Standard exhibition booth in the main exhibition hall', 'Booth'),
       (4, 'Complimentary Conference Passes', 'All-access attendee passes for corporate delegates', 'Passes'),
       (5, 'Website & Proceedings Branding', 'Logo placement on conference website, bags, and proceedings', 'Branding');

-- Sponsorship Packages
INSERT IGNORE INTO `Sponsorship_Package` (`package_id`, `description`, `package_type`, `package_cost`, `conference_id`)
VALUES (1, 'Keynote mention, VIP Exhibition Booth (6x6m), 5 complimentary passes, Best Paper award naming rights',
        'Platinum', 35000.00, 1),
       (2, 'Standard Exhibition Booth (3x3m), 3 complimentary passes, Research Track award naming rights, Logo on bags',
        'Gold', 20000.00, 1),
       (3, 'Shared booth space, 2 complimentary passes, Website logo, Proceedings acknowledgement', 'Silver', 10000.00,
        1),
       (4, 'Website logo display, Conference bag flyer insert, 1 complimentary attendee pass', 'Bronze', 3000.00, 1),
       (5, 'Opening reception co-host, 8x8m island booth, 8 VIP passes, Track Best Paper award naming rights',
        'Titanium Premier', 45000.00, 2);

-- Include (Package <-> Benefit)
INSERT IGNORE INTO `Includes` (`package_id`, `benefit_id`)
VALUES (1, 1),
       (1, 2),
       (1, 4),
       (1, 5),
       (2, 1),
       (2, 3),
       (2, 4),
       (2, 5),
       (3, 3),
       (3, 4),
       (3, 5),
       (4, 4),
       (4, 5),
       (5, 1),
       (5, 2),
       (5, 4),
       (5, 5);

-- Sponsors + Emails + Phones (demo password: Convene2026!)
INSERT IGNORE INTO `Sponsor` (`sponsor_id`, `status`, `name`, `organization_type`, `logo`, `password`)
VALUES (1, 'Active', 'ASELSAN', 'Defense & High-Performance Systems', '🛡️',
        'e34f5fab82e056671be9d71351fc74cf6ca65c89987674ef5ae78b6aa8bfc3e632a83f585ceb4578f36f4fceebd151b1'),
       (2, 'Active', 'Acme Data Systems', 'Enterprise Technology & Infrastructure', '🏢',
        'e34f5fab82e056671be9d71351fc74cf6ca65c89987674ef5ae78b6aa8bfc3e632a83f585ceb4578f36f4fceebd151b1'),
       (3, 'Active', 'Orbit Labs AI', 'Artificial Intelligence & ML Systems', '🚀',
        'e34f5fab82e056671be9d71351fc74cf6ca65c89987674ef5ae78b6aa8bfc3e632a83f585ceb4578f36f4fceebd151b1'),
       (4, 'Active', 'Apex Neural Networks', 'Artificial Intelligence & ML Systems', '🧠',
        'e34f5fab82e056671be9d71351fc74cf6ca65c89987674ef5ae78b6aa8bfc3e632a83f585ceb4578f36f4fceebd151b1');

INSERT IGNORE INTO `SponsorEmail` (`sponsor_id`, `email`)
VALUES (1, 'sponsorships@aselsan.com.tr'),
       (2, 'partnerships@acmedata.com'),
       (2, 'billing@acmedata.com'),
       (3, 'events@orbitlabs.ai'),
       (4, 'grants@apexneural.io');

INSERT IGNORE INTO `SponsorPhoneNumber` (`sponsor_id`, `phone_number`)
VALUES (1, '+90 312 592 1000'),
       (2, '+1 (415) 555-0199'),
       (2, '+1 (800) 555-2263'),
       (3, '+1 (650) 555-0142'),
       (4, '+1 (212) 555-0177');

-- Sample Sponsorships
INSERT IGNORE INTO `Sponsorship` (`sponsorship_id`, `contract_date`, `status`, `sponsor_id`, `package_id`,
                                  `offered_amount`, `contact_name`, `contact_email`, `notes`, `assigned_track_id`)
VALUES (1, '2026-12-10', 'Approved', 1, 1, 35000.00, 'Ahmet Kaya', 'sponsorships@aselsan.com.tr',
        'Flagship naming sponsor for Storage Systems', 1),
       (2, '2026-12-12', 'Approved', 3, 4, 5000.00, 'Selin Demir', 'events@orbitlabs.ai',
        'Co-sponsor for Storage Systems without naming rights', 1),
       (3, '2026-12-14', 'Approved', 2, 2, 20000.00, 'Jane Doe', 'partnerships@acmedata.com',
        'Corner booth near research demo stage requested', 2),
       (4, '2026-12-16', 'Pending', 4, 2, 20000.00, 'Elena Vance', 'grants@apexneural.io',
        'Interested in Storage Systems or Distributed Systems naming rights', NULL);

-- Preferred Tracks
INSERT IGNORE INTO `SponsorshipPreferredTrack` (`sponsorship_id`, `track_id`)
VALUES (1, 1),
       (1, 4),
       (2, 1),
       (3, 2),
       (3, 3),
       (4, 1),
       (4, 4);
