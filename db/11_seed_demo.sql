SET NAMES utf8mb4;
USE convene_db;

-- ===========================================================================
-- Convene Unified Demo Seed Data (All 5 Modules)
-- Runs AFTER all DDL migrations (01..10) and master Benefit catalog (08).
--
-- Demo credentials:
--   - All Chairs, Committee Reviewers, Sponsors, and Review/Award accounts: Convene2026!
--   - Author/Paper demo accounts (ada.yazar@example.edu, can.ortak@example.edu): author123
-- ===========================================================================

SET @demo_password   = 'e34f5fab82e056671be9d71351fc74cf6ca65c89987674ef5ae78b6aa8bfc3e632a83f585ceb4578f36f4fceebd151b1';
SET @author_password = 'f9b30fd9aeae6c5f6f6dbae00def499f6355c6849bfc3e42e9e854a89e306ea775a8136a9459061315b9be3e9087fb2d';

-- ===========================================================================
-- 1. SHARED BASE: Research Areas, Chairs (1-2), Conferences (1-3), Tracks
-- ===========================================================================

INSERT IGNORE INTO `ResearchArea` (`area_id`, `name`, `description`)
VALUES (1, 'Database Systems', 'Storage engines, query optimization, transactions, and data systems'),
       (2, 'Distributed & Cloud Systems', 'Consensus, replication, and cloud-native infrastructure'),
       (3, 'AI & Data Mining', 'Scalable machine learning systems and graph analytics');

INSERT IGNORE INTO `User` (`user_id`, `first_name`, `last_name`, `email`, `password`, `is_admin`, `affiliation`,
                           `title`, `address_country`, `address_city`, `address_zip_code`)
VALUES (1, 'Michael', 'Stonebraker', 'michael.stonebraker@mit.edu', @demo_password, FALSE, 'MIT CSAIL', 'Prof.',
        'United States', 'Cambridge', '02139'),
       (2, 'Anastasia', 'Ailamaki', 'anastasia.ailamaki@epfl.ch', @demo_password, FALSE, 'EPFL', 'Prof.',
        'Switzerland', 'Lausanne', '1015');

INSERT IGNORE INTO `Chair` (`user_id`)
VALUES (1),
       (2);

-- Note: ICDE 2027 (conference_id = 3) starts with an open deadline and is closed at the end of this file.
INSERT IGNORE INTO `Conference` (`conference_id`, `name`, `location_city`, `location_country`, `start_date`, `end_date`,
                                 `submission_deadline`, `review_deadline`, `camera_ready_deadline`,
                                 `registration_deadline`, `attendee_count`, `chair_id`, `area_id`, `approval_status`)
VALUES (1, 'SIGMOD 2027', 'Ankara', 'Turkiye', '2027-06-21', '2027-06-26', '2027-02-01 23:59:59', '2027-03-15 23:59:59',
        '2027-05-01 23:59:59', '2027-05-15 23:59:59', 420, 1, 1, 'Approved'),
       (2, 'VLDB 2027', 'London', 'United Kingdom', '2027-08-31', '2027-09-04', '2027-03-10 23:59:59',
        '2027-04-20 23:59:59', '2027-07-01 23:59:59', '2027-07-15 23:59:59', 380, 2, 1, 'Approved'),
       (3, 'ICDE 2027', 'Berlin', 'Germany', '2027-04-12', '2027-04-16', NOW() + INTERVAL 1 DAY,
        '2027-03-01 23:59:59', '2027-03-30 23:59:59', '2027-03-20 23:59:59', 300, 1, 1, 'Approved'),
       (4, 'KDD 2027', 'Tokyo', 'Japan', '2027-09-14', '2027-09-18', '2027-04-15 23:59:59', '2027-06-01 23:59:59',
        '2027-07-20 23:59:59', '2027-08-15 23:59:59', 0, 2, 3, 'Pending Approval'),
       (5, 'SOSP 2027', 'Zurich', 'Switzerland', '2027-10-18', '2027-10-21', '2027-05-10 23:59:59',
        '2027-06-25 23:59:59', '2027-08-15 23:59:59', '2027-09-20 23:59:59', 260, 2, 2, 'Approved');

INSERT IGNORE INTO `Track` (`track_id`, `name`, `description`, `conference_id`)
VALUES (1, 'Storage Systems', 'LSM trees, NVRAM, flash storage, and write-amplification minimization', 1),
       (2, 'Query Processing', 'Vectorized query execution, learned cardinality estimation, and JIT compilation', 1),
       (3, 'Data Mining', 'Scalable graph analytics and pattern mining on large distributed datasets', 1),
       (4, 'Distributed Systems', 'Cloud-native transactions, replication, and consensus protocols', 1),
       (5, 'Machine Learning & Databases', 'ML-enhanced database internals and data systems for AI workloads', 2),
       (6, 'Core Database Systems', 'Concurrency control, indexing, and buffer management', 2),
       (7, 'Graph & Foundation Models', 'Large-scale graph mining and data-centric AI pipelines', 4),
       (8, 'Applied Data Science', 'Industrial data mining, recommender systems, and anomaly detection', 4),
       (9, 'Consensus & Replication', 'Fault-tolerant state-machine replication and geo-distributed storage', 5),
       (10, 'Cloud Native Infrastructure', 'Serverless runtimes, isolation, and kernel-bypass networking', 5),
       (101, 'Graph Data Management', 'Graph storage, traversal and vector search', 3),
       (102, 'Query Optimization', 'Cost models, cardinality estimation and plan search', 3);

-- ===========================================================================
-- 2. SPONSORSHIP MODULE: Packages, Benefits Mapping, Sponsors, Applications
-- ===========================================================================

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

INSERT IGNORE INTO `Sponsor` (`sponsor_id`, `status`, `name`, `organization_type`, `logo`, `password`)
VALUES (1, 'Active', 'ASELSAN', 'Defense & High-Performance Systems', '🛡️', @demo_password),
       (2, 'Active', 'Acme Data Systems', 'Enterprise Technology & Infrastructure', '🏢', @demo_password),
       (3, 'Active', 'Orbit Labs AI', 'Artificial Intelligence & ML Systems', '🚀', @demo_password),
       (4, 'Active', 'Apex Neural Networks', 'Artificial Intelligence & ML Systems', '🧠', @demo_password);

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

INSERT IGNORE INTO `SponsorshipPreferredTrack` (`sponsorship_id`, `track_id`)
VALUES (1, 1),
       (1, 4),
       (2, 1),
       (3, 2),
       (3, 3),
       (4, 1),
       (4, 4);

-- ===========================================================================
-- 3. COMMITTEE, BIDDING, COI & ASSIGNMENT MODULE (Users 10-29, Papers 501-513)
-- ===========================================================================

INSERT IGNORE INTO `User` (`user_id`, `first_name`, `last_name`, `email`, `password`, `is_admin`, `affiliation`,
                           `title`, `address_country`, `address_city`, `address_zip_code`)
VALUES (10, 'Ahmet', 'Yılmaz', 'ahmet.yilmaz@demo.convene.org', @demo_password, FALSE, 'Bilkent University',
        'Dr.', 'Turkiye', 'Ankara', '06800'),
       (11, 'Wei', 'Chen', 'wei.chen@demo.convene.org', @demo_password, FALSE, 'Tsinghua University', 'Prof.',
        'China', 'Beijing', '100084'),
       (12, 'Marco', 'Rossi', 'marco.rossi@demo.convene.org', @demo_password, FALSE, 'ETH Zurich', 'Dr.',
        'Switzerland', 'Zurich', '8092'),
       (13, 'Elif', 'Kaya', 'elif.kaya@demo.convene.org', @demo_password, FALSE, 'METU', 'Dr.', 'Turkiye',
        'Ankara', '06800'),
       (14, 'Deniz', 'Demir', 'deniz.demir@demo.convene.org', @demo_password, FALSE, 'Stanford University', 'Dr.',
        'United States', 'Stanford', '94305'),
       (15, 'Ayşe', 'Aksoy', 'ayse.aksoy@demo.convene.org', @demo_password, FALSE, 'Boğaziçi University', 'Dr.',
        'Turkiye', 'Istanbul', '34342'),
       (20, 'Enes', 'Ceran', 'enes.ceran@demo.convene.org', @demo_password, FALSE, 'Bilkent University', 'Mr.',
        'Turkiye', 'Ankara', '06800'),
       (21, 'Arda', 'Gül', 'arda.gul@demo.convene.org', @demo_password, FALSE, 'Bilkent University', 'Mr.',
        'Turkiye', 'Ankara', '06800'),
       (22, 'Deniz', 'Sönmez', 'deniz.sonmez@demo.convene.org', @demo_password, FALSE, 'Bilkent University', 'Mr.',
        'Turkiye', 'Ankara', '06800'),
       (23, 'Burak', 'Oral', 'burak.oral@demo.convene.org', @demo_password, FALSE, 'Bilkent University', 'Mr.',
        'Turkiye', 'Ankara', '06800'),
       (24, 'Semih', 'Öz', 'semih.oz@demo.convene.org', @demo_password, FALSE, 'Bilkent University', 'Mr.',
        'Turkiye', 'Ankara', '06800'),
       (25, 'Mei', 'Tan', 'mei.tan@demo.convene.org', @demo_password, FALSE, 'METU', 'Dr.', 'Turkiye', 'Ankara',
        '06800'),
       (26, 'Karl', 'Lindholm', 'karl.lindholm@demo.convene.org', @demo_password, FALSE, 'ETH Zurich', 'Dr.',
        'Switzerland', 'Zurich', '8092'),
       (27, 'Jana', 'Doe', 'jana.doe@demo.convene.org', @demo_password, FALSE, 'ETH Zurich', 'Ms.', 'Switzerland',
        'Zurich', '8092'),
       (28, 'Jonas', 'Richter', 'jonas.richter@demo.convene.org', @demo_password, FALSE, 'TU Munich', 'Dr.',
        'Germany', 'Munich', '80333'),
       (29, 'Paul', 'Meyer', 'paul.meyer@demo.convene.org', @demo_password, FALSE, 'TU Munich', 'Mr.', 'Germany',
        'Munich', '80333');

INSERT IGNORE INTO `Reviewer` (`user_id`)
VALUES (1),
       (10),
       (11),
       (12),
       (13),
       (14),
       (15);

INSERT IGNORE INTO `Author` (`user_id`)
VALUES (1),
       (10),
       (20),
       (21),
       (22),
       (23),
       (24),
       (25),
       (26),
       (27),
       (28),
       (29);

INSERT IGNORE INTO `ReviewerExpertise` (`reviewer_id`, `expertise`)
VALUES (1, 'Storage Systems'),
       (1, 'Query Processing'),
       (1, 'Core Database Systems'),
       (10, 'Storage Systems'),
       (10, 'Indexing'),
       (11, 'Distributed Systems'),
       (11, 'Cloud Databases'),
       (12, 'Query Processing'),
       (12, 'Transactional Memory'),
       (13, 'Data Mining'),
       (13, 'Graph Analytics'),
       (14, 'Machine Learning & Databases'),
       (14, 'Vector Search'),
       (15, 'Security & Privacy');

INSERT IGNORE INTO `Serves_On` (`reviewer_id`, `conference_id`)
VALUES (1, 1),
       (10, 1),
       (11, 1),
       (12, 1),
       (13, 1),
       (14, 1),
       (15, 1),
       (1, 2),
       (11, 2),
       (12, 2),
       (14, 2);

-- Pending PC Invitations so reviewers can test Accept / Decline (Requirement 2.a)
INSERT IGNORE INTO `PC_Invitation` (`conference_id`, `reviewer_id`, `status`)
VALUES (2, 13, 'Pending'),
       (2, 15, 'Pending'),
       (5, 1, 'Pending'),
       (5, 10, 'Pending');

INSERT IGNORE INTO `Paper` (`paper_id`, `title`, `abstract`, `submission_date`, `status`, `track_id`,
                            `decision_chair_id`)
VALUES (501, 'Adaptive Indexing for Streaming Data',
        'A self-tuning adaptive index structure for high-velocity streaming data that balances write throughput and point query latency through continuous micro-merges.',
        '2026-12-01 10:00:00', 'Submitted', 1, 1),
       (502, 'Learned Cardinality Estimation at Scale',
        'Lightweight neural networks that estimate join sizes with sub-millisecond inference and stay robust under heavy transactional updates.',
        '2026-12-02 11:30:00', 'Submitted', 2, 1),
       (503, 'Graph Pattern Mining on Distributed Stores',
        'A parallel subgraph isomorphism search with adaptive edge partitioning for billion-edge distributed graph databases.',
        '2026-12-03 09:15:00', 'Submitted', 3, 1),
       (504, 'Transactional Memory in Column Stores',
        'Hardware transactional memory based concurrency control that guarantees strict serializability with no locking overhead on multi-core processors.',
        '2026-12-04 14:45:00', 'Submitted', 1, 1),
       (505, 'Vector Search with Graph Indexes in High Dimensions',
        'An HNSW-based hybrid index for high-dimensional approximate nearest neighbour search with attribute filters.',
        '2026-12-05 16:20:00', 'Submitted', 3, 1),
       (506, 'Autonomous Index Tuning with Reinforcement Learning',
        'An online agent that keeps the index configuration tuned for mixed OLTP/OLAP workloads while bounding memory use.',
        '2026-12-06 08:40:00', 'Submitted', 2, 1),
       (511, 'Zero-Copy Data Lakehouse Federation',
        'A unified metadata catalog with direct vectorized columnar scans that removes intermediate ETL materialization across multi-cloud object stores.',
        '2026-12-07 12:00:00', 'Submitted', 6, 2),
       (512, 'Benchmarking Vector Similarity in High Dimensions',
        'A recall-latency benchmark suite that evaluates HNSW, ScaNN and DiskANN on 100M-vector dense embeddings.',
        '2026-12-08 13:10:00', 'Submitted', 5, 2),
       (513, 'Autonomous Workload Forecasting for Cloud Warehouses',
        'Attention-based sequence models that predict query arrival spikes 30 minutes ahead for proactive compute autoscaling.',
        '2026-12-09 17:05:00', 'Submitted', 5, 2);

INSERT IGNORE INTO `PaperKeyword` (`paper_id`, `keyword`)
VALUES (501, 'Indexing'),
       (501, 'Streaming'),
       (502, 'Query Optimization'),
       (503, 'Graph Analytics'),
       (504, 'Transactional Memory'),
       (505, 'Vector Search'),
       (506, 'Indexing'),
       (511, 'Cloud Databases'),
       (512, 'Vector Search'),
       (513, 'Cloud Databases');

-- Authorship rows including automatic OWN_PAPER / COAUTHOR conflicts in ReviewerConflicts view
INSERT IGNORE INTO `Writes` (`author_id`, `paper_id`, `author_order`)
VALUES (20, 501, 1),
       (21, 501, 2),
       (22, 502, 1),
       (23, 502, 2),
       (24, 503, 1),
       (25, 503, 2),
       (26, 504, 1),
       (27, 504, 2),
       (10, 505, 1),
       (21, 505, 2),
       (29, 506, 1),
       (28, 511, 1),
       (29, 511, 2),
       (1, 512, 1),
       (28, 512, 2),
       (21, 513, 1),
       (23, 513, 2);

INSERT IGNORE INTO `Bids` (`reviewer_id`, `paper_id`, `preference`)
VALUES (1, 501, 2),
       (1, 503, 1),
       (1, 504, 0),
       (11, 501, 2),
       (11, 502, 0),
       (11, 503, 1),
       (11, 504, 1),
       (11, 505, 1),
       (12, 501, 1),
       (12, 502, 2),
       (12, 503, 0),
       (12, 504, 1),
       (12, 505, 2),
       (12, 506, 2),
       (13, 502, 1),
       (13, 503, 2),
       (13, 505, 2),
       (14, 501, 2),
       (14, 502, 2),
       (14, 504, 1),
       (14, 505, 0),
       (14, 506, 1),
       (15, 501, 0),
       (15, 502, 0),
       (10, 502, 1),
       (10, 504, 2),
       (10, 506, 2),
       (1, 513, 2),
       (11, 511, 1),
       (12, 511, 2),
       (12, 512, 1),
       (12, 513, 1),
       (14, 512, 2),
       (14, 513, 2);

INSERT IGNORE INTO `DeclaresConflict` (`reviewer_id`, `paper_id`, `reason`)
VALUES (13, 501, 'Recent Co-Author / Collaborator (< 24 months)'),
       (10, 503, 'Same Institution / Current Affiliation'),
       (14, 503, 'Advisor / Advisee Relationship'),
       (11, 513, 'Personal / Financial Ties');

INSERT IGNORE INTO `Assigned` (`paper_id`, `reviewer_id`, `chair_id`)
VALUES (501, 14, 1),
       (501, 11, 1),
       (502, 12, 1),
       (504, 12, 1),
       (504, 14, 1),
       (504, 11, 1),
       (505, 13, 1),
       (513, 14, 2);

-- ===========================================================================
-- 4. AUTHOR & PAPER MODULE (Users 101-103, 111-112, Papers 101-104)
-- ===========================================================================

INSERT IGNORE INTO `User` (`user_id`, `first_name`, `last_name`, `email`, `password`, `affiliation`, `title`,
                           `address_country`, `address_city`)
VALUES (101, 'Ada', 'Yazar', 'ada.yazar@example.edu', @author_password, 'Bilkent University', 'PhD Student',
        'Türkiye', 'Ankara'),
       (102, 'Can', 'Ortak', 'can.ortak@example.edu', @author_password, 'METU', 'Dr.', 'Türkiye', 'Ankara'),
       (103, 'Elif', 'Aday', 'elif.aday@example.edu', @demo_password, 'Boğaziçi University', 'Dr.', 'Türkiye',
        'İstanbul'),
       (111, 'Rana', 'Hakem', 'rana.hakem@example.edu', @demo_password, 'TU Munich', 'Prof.', 'Germany',
        'Munich'),
       (112, 'Leo', 'Referee', 'leo.referee@example.edu', @demo_password, 'ETH Zurich', 'Prof.', 'Switzerland',
        'Zurich');

INSERT IGNORE INTO `Author` (`user_id`)
VALUES (101),
       (102),
       (103);

INSERT IGNORE INTO `Reviewer` (`user_id`)
VALUES (111),
       (112);

INSERT IGNORE INTO `Paper` (`paper_id`, `title`, `abstract`, `submission_date`, `status`, `track_id`,
                            `decision_chair_id`, `decision_date`)
VALUES (101, 'Adaptive Indexing for Streaming Data',
        'A self-tuning index structure for high-velocity streams that balances write throughput and query latency.',
        NOW() - INTERVAL 20 DAY, 'Submitted', 1, 1, NULL),
       (102, 'Distributed Concurrency Control with RDMA',
        'A distributed transaction engine that uses one-sided RDMA operations to avoid CPU polling bottlenecks.',
        NOW() - INTERVAL 60 DAY, 'Under Review', 102, 1, NULL),
       (103, 'Vector Search in Graph Indexes',
        'A hybrid of HNSW and property graphs for approximate nearest neighbor search with attribute filters.',
        NOW() - INTERVAL 60 DAY, 'Accepted', 101, 1, CURDATE() - INTERVAL 5 DAY),
       (104, 'Learned Cardinality Estimation at Scale',
        'A study of learned cardinality estimators under workload drift.',
        NOW() - INTERVAL 60 DAY, 'Rejected', 102, 1, CURDATE() - INTERVAL 5 DAY);

INSERT IGNORE INTO `Writes` (`author_id`, `paper_id`, `author_order`)
VALUES (101, 101, 1),
       (102, 101, 2),
       (102, 102, 1),
       (101, 102, 2),
       (101, 103, 1),
       (101, 104, 1);

INSERT IGNORE INTO `PaperKeyword` (`paper_id`, `keyword`)
VALUES (101, 'indexing'),
       (101, 'streams'),
       (102, 'rdma'),
       (102, 'transactions'),
       (103, 'graph indexes'),
       (103, 'vector search'),
       (104, 'cardinality estimation');

-- One-page sample PDF so manuscript downloads open cleanly in a PDF viewer
SET @demo_pdf = CONCAT(CONCAT_WS(CHAR(10),
    '%PDF-1.4',
    '1 0 obj',
    '<< /Type /Catalog /Pages 2 0 R >>',
    'endobj',
    '2 0 obj',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    'endobj',
    '3 0 obj',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>',
    'endobj',
    '4 0 obj',
    '<< /Length 54 >>',
    'stream',
    'BT /F1 18 Tf 72 760 Td (Convene demo manuscript) Tj ET',
    'endstream',
    'endobj',
    '5 0 obj',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    'endobj',
    'xref',
    '0 6',
    '0000000000 65535 f ',
    '0000000009 00000 n ',
    '0000000058 00000 n ',
    '0000000115 00000 n ',
    '0000000241 00000 n ',
    '0000000345 00000 n ',
    'trailer',
    '<< /Size 6 /Root 1 0 R >>',
    'startxref',
    '415',
    '%%EOF'), CHAR(10));

INSERT IGNORE INTO `PaperVersion` (`paper_id`, `version_no`, `file`, `submitted_at`, `revision_note`)
VALUES (101, 1, @demo_pdf, NOW() - INTERVAL 20 DAY, NULL),
       (101, 2, @demo_pdf, NOW() - INTERVAL 10 DAY, 'Revised Section 4 theoretical bounds'),
       (102, 1, @demo_pdf, NOW() - INTERVAL 60 DAY, NULL),
       (103, 1, @demo_pdf, NOW() - INTERVAL 60 DAY, NULL),
       (104, 1, @demo_pdf, NOW() - INTERVAL 60 DAY, NULL);

INSERT IGNORE INTO `Serves_On` (`reviewer_id`, `conference_id`)
VALUES (111, 3),
       (112, 3);

INSERT IGNORE INTO `Assigned` (`paper_id`, `reviewer_id`, `chair_id`)
VALUES (102, 111, 1),
       (103, 111, 1),
       (103, 112, 1),
       (104, 112, 1);

INSERT IGNORE INTO `Review` (`paper_id`, `reviewer_id`, `originality_score`, `technical_quality_score`,
                             `evaluation_score`, `clarity_score`, `score`, `confidence`, `recommendation`, `comments`,
                             `confidential_comments`, `submission_date`)
VALUES (102, 111, 4, 4, 3, 4, 7.50, '4 - High', 'Accept', 'Solid engineering; the evaluation needs more baselines.',
        NULL, NOW() - INTERVAL 8 DAY),
       (103, 111, 5, 5, 5, 4, 9.50, '5 - Expert', 'Strong Accept',
        'Outstanding recall versus throughput trade-off. The memory footprint could be optimized further.',
        'Clear accept.', NOW() - INTERVAL 8 DAY),
       (103, 112, 4, 4, 4, 4, 8.00, '4 - High', 'Accept', 'Well written and reproducible.', NULL,
        NOW() - INTERVAL 7 DAY),
       (104, 112, 3, 2, 2, 3, 5.00, '4 - High', 'Reject', 'The evaluation does not cover workload drift convincingly.',
        'Weak contribution.', NOW() - INTERVAL 7 DAY);

-- ===========================================================================
-- 5. REVIEWS, DECISIONS, SESSIONS & AWARDS MODULE (Users 201-213, Papers 1-6)
-- ===========================================================================

INSERT IGNORE INTO `User` (`user_id`, `first_name`, `last_name`, `email`, `password`, `is_admin`, `affiliation`,
                           `title`, `address_country`, `address_city`, `address_zip_code`)
VALUES (201, 'Deniz', 'Arslan', 'deniz.arslan@bilkent.edu.tr', @demo_password, FALSE,
        'Bilkent University', 'PhD Student', 'Turkiye', 'Ankara', '06800'),
       (202, 'Kerem', 'Yilmaz', 'kerem.yilmaz@metu.edu.tr', @demo_password, FALSE,
        'METU', 'Dr.', 'Turkiye', 'Ankara', '06800'),
       (203, 'Elif', 'Demir', 'elif.demir@boun.edu.tr', @demo_password, FALSE,
        'Bogazici University', 'Assoc. Prof.', 'Turkiye', 'Istanbul', '34342'),
       (211, 'Rana', 'Hakem', 'rana.hakem@tum.de', @demo_password, FALSE,
        'TU Munich', 'Prof.', 'Germany', 'Munich', '80333'),
       (212, 'Leo', 'Referee', 'leo.referee@ethz.ch', @demo_password, FALSE,
        'ETH Zurich', 'Prof.', 'Switzerland', 'Zurich', '8092'),
       (213, 'Mina', 'Kaya', 'mina.kaya@epfl.ch', @demo_password, FALSE,
        'EPFL', 'Dr.', 'Switzerland', 'Lausanne', '1015');

INSERT IGNORE INTO `Author` (`user_id`)
VALUES (201),
       (202),
       (203);

INSERT IGNORE INTO `Reviewer` (`user_id`)
VALUES (211),
       (212),
       (213);

INSERT IGNORE INTO `ReviewerExpertise` (`reviewer_id`, `expertise`)
VALUES (211, 'Storage Systems'),
       (211, 'Query Processing'),
       (211, 'Data Mining'),
       (212, 'Storage Systems'),
       (212, 'Distributed Systems'),
       (212, 'Data Mining'),
       (213, 'Query Processing'),
       (213, 'Distributed Systems');

INSERT IGNORE INTO `Serves_On` (`reviewer_id`, `conference_id`)
VALUES (211, 1),
       (212, 1),
       (213, 1),
       (211, 2),
       (213, 2);

INSERT IGNORE INTO `Venue` (`venue_id`, `room_name`, `capacity`, `building`)
VALUES (1, 'Grand Ballroom A', 300, 'Main Convention Center'),
       (2, 'Hall B-204', 120, 'Science Wing'),
       (3, 'Auditorium C-101', 180, 'Innovation Pavilion');

INSERT IGNORE INTO `Session` (`session_id`, `title`, `session_chair`, `start_time`, `end_time`, `conference_id`,
                              `venue_id`)
VALUES (1, 'Storage & Indexing Innovations', 'Prof. Michael Stonebraker', '2027-06-21 09:00:00',
        '2027-06-21 11:00:00', 1, 1),
       (2, 'Next-Gen Query Optimization', 'Prof. Rana Hakem', '2027-06-21 13:30:00',
        '2027-06-21 15:30:00', 1, 2),
       (3, 'Distributed Transactions & Cloud', 'Prof. Leo Referee', '2027-06-21 09:00:00',
        '2027-06-21 11:00:00', 1, 3);

INSERT IGNORE INTO `Paper` (`paper_id`, `title`, `abstract`, `submission_date`, `status`, `track_id`, `session_id`,
                            `decision_chair_id`, `decision_date`)
VALUES (1, 'Adaptive LSM-Tree Compaction for NVMe Arrays',
        'Dynamic compaction scheduling reducing write amplification by 38% on modern NVMe SSD arrays.',
        '2026-12-01 10:00:00', 'Accepted', 1, 1, 1, '2026-12-18'),
       (2, 'Learned Cardinality Estimation Under Skewed Workloads',
        'Lightweight neural cardinality estimator achieving sub-millisecond inference on multi-way joins.',
        '2026-12-02 11:30:00', 'Accepted', 2, 2, 1, '2026-12-18'),
       (3, 'Deterministic Geo-Replicated Transactions Without Coordinator Bottlenecks',
        'Epoch-based deterministic commit protocol scaling linearly across five continental regions.',
        '2026-12-03 14:15:00', 'Accepted', 4, NULL, 1, '2026-12-19'),
       (4, 'Streaming Graph Partitioning at Trillion-Edge Scale',
        'One-pass edge-cut minimization algorithm for dynamic billion-node industrial graphs.',
        '2026-12-04 09:45:00', 'Under Review', 3, NULL, 1, NULL),
       (5, 'Zero-Copy Flash Caching for Analytical Engines',
        'Bypassing OS page cache with io_uring for high-throughput columnar scans.',
        '2026-12-05 16:20:00', 'Under Review', 1, NULL, 1, NULL),
       (6, 'Vectorized Join Execution on Heterogeneous GPUs',
        'Hybrid CPU-GPU hash join pipeline with adaptive memory spilling.',
        '2026-12-06 12:00:00', 'Under Review', 2, NULL, 1, NULL),
       (7, 'Main-Memory Hybrid HTAP Storage Engines',
        'Low-overhead snapshot isolation combining row-oriented OLTP deltas with columnar analytical partitions.',
        '2026-12-07 09:30:00', 'Under Review', 1, NULL, 1, NULL),
       (8, 'Cost-Based Materialized View Selection for Lakehouses',
        'Incremental view maintenance optimizer balancing cloud object-store scan savings against storage budget.',
        '2026-12-08 11:15:00', 'Under Review', 2, NULL, 1, NULL);

INSERT IGNORE INTO `Writes` (`author_id`, `paper_id`, `author_order`)
VALUES (201, 1, 1),
       (202, 1, 2),
       (202, 2, 1),
       (203, 2, 2),
       (203, 3, 1),
       (201, 3, 2),
       (201, 4, 1),
       (202, 5, 1),
       (203, 6, 1),
       (1, 7, 1),
       (201, 7, 2),
       (202, 8, 1),
       (203, 8, 2);

INSERT IGNORE INTO `PaperKeyword` (`paper_id`, `keyword`)
VALUES (1, 'LSM-Tree'),
       (1, 'NVMe Storage'),
       (2, 'Query Optimization'),
       (2, 'Cardinality Estimation'),
       (3, 'Distributed Transactions'),
       (4, 'Graph Partitioning'),
       (5, 'Flash Caching'),
       (6, 'GPU Joins'),
       (7, 'HTAP'),
       (8, 'Materialized Views');

-- Sample PDF version 1 for all remaining seeded papers so downloads work everywhere
INSERT IGNORE INTO `PaperVersion` (`paper_id`, `version_no`, `file`, `submitted_at`, `revision_note`)
SELECT p.paper_id, 1, @demo_pdf, p.submission_date, NULL
FROM `Paper` p
WHERE NOT EXISTS (SELECT 1 FROM `PaperVersion` pv WHERE pv.paper_id = p.paper_id);

INSERT IGNORE INTO `Assigned` (`paper_id`, `reviewer_id`, `chair_id`)
VALUES (1, 211, 1),
       (1, 212, 1),
       (2, 211, 1),
       (2, 213, 1),
       (3, 212, 1),
       (3, 213, 1),
       (4, 211, 1),
       (4, 212, 1),
       (5, 211, 1),
       (5, 212, 1),
       (6, 213, 1),
       (7, 11, 1),
       (7, 12, 1),
       (8, 11, 1),
       (8, 12, 1);

INSERT IGNORE INTO `Review` (`review_id`, `comments`, `score`, `submission_date`, `paper_id`, `reviewer_id`,
                             `originality_score`, `technical_quality_score`, `evaluation_score`, `clarity_score`,
                             `confidence`, `recommendation`, `confidential_comments`)
VALUES (201, 'Strong systems contribution with thorough NVMe benchmarks and clean ablation studies.',
        9.25, '2026-12-12 10:00:00', 1, 211, NULL, NULL, NULL, NULL, '4 - High', 'Strong Accept',
        'Top candidate for Storage Systems Best Paper Award.'),
       (202, 'Very solid experimental design and practical compaction heuristics.',
        8.75, '2026-12-13 11:00:00', 1, 212, NULL, NULL, NULL, NULL, '4 - High', 'Strong Accept',
        'Clearly above SIGMOD bar.'),
       (203, 'Impressive accuracy on skewed multi-join benchmarks with tiny model footprint.',
        8.75, '2026-12-12 14:00:00', 2, 211, NULL, NULL, NULL, NULL, '4 - High', 'Accept',
        'Well-written paper.'),
       (204, 'Compelling evaluation against PostgreSQL and DuckDB optimizers.',
        8.25, '2026-12-13 16:00:00', 2, 213, NULL, NULL, NULL, NULL, '3 - Medium', 'Accept',
        'Minor typos in Section 4.'),
       (205, 'Clean deterministic protocol with strong geo-distributed latency results.',
        9.25, '2026-12-14 09:30:00', 3, 212, NULL, NULL, NULL, NULL, '4 - High', 'Strong Accept',
        'Excellent distributed systems contribution.'),
       (206, 'Great scalability numbers across five regions; proofs are rigorous.',
        8.75, '2026-12-14 15:00:00', 3, 213, NULL, NULL, NULL, NULL, '4 - High', 'Accept',
        'Ready for acceptance.'),
       (207, 'Novel streaming partitioning formulation with impressive throughput on trillion-edge graphs.',
        9.25, '2026-12-15 10:00:00', 4, 211, NULL, NULL, NULL, NULL, '4 - High', 'Strong Accept',
        'Exciting work.'),
       (208, 'Missing comparisons against recent distributed partitioners and unclear memory bounds.',
        3.50, '2026-12-15 18:00:00', 4, 212, NULL, NULL, NULL, NULL, '3 - Medium', 'Strong Reject',
        'Major disagreement with other reviewer; needs tie-breaker.'),
       (209, 'Promising io_uring design, though tail latency under contention needs more analysis.',
        7.50, '2026-12-16 11:00:00', 5, 211, NULL, NULL, NULL, NULL, '3 - Medium', 'Weak Accept',
        'Waiting for second reviewer before final decision.'),
       (210, 'Well-engineered HTAP storage layer with strong analytical scan throughput.',
        8.50, '2026-12-16 14:00:00', 7, 11, NULL, NULL, NULL, NULL, '4 - High', 'Accept',
        'Chair is co-author; decision must be delegated.'),
       (211, 'Solid experimental methodology and clear concurrency proofs.',
        8.00, '2026-12-17 09:00:00', 7, 12, NULL, NULL, NULL, NULL, '4 - High', 'Accept',
        'Strong paper overall.'),
       (212, 'Practical lakehouse view selection model with realistic TPC-DS workloads.',
        8.25, '2026-12-16 15:30:00', 8, 11, NULL, NULL, NULL, NULL, '4 - High', 'Accept',
        'Ready for chair decision.'),
       (213, 'Clear cost model; incremental refresh overhead is well bounded.',
        7.75, '2026-12-17 11:20:00', 8, 12, NULL, NULL, NULL, NULL, '3 - Medium', 'Weak Accept',
        'Recommended for acceptance.');

INSERT IGNORE INTO `Award` (`award_id`, `name`, `award_date`, `description`, `prize_amount`, `conference_id`,
                            `paper_id`)
VALUES (1, 'Acme Data Systems Best Paper Award in Query Processing', '2027-06-25',
        'Awarded for breakthrough learned cardinality estimation under skewed query workloads.',
        5000.00, 1, 2);

INSERT IGNORE INTO `Funds` (`sponsorship_id`, `award_id`, `funded_amount`)
VALUES (3, 1, 5000.00);

-- ===========================================================================
-- 6. FINALIZE: Close SIGMOD 2027 & ICDE 2027 submission deadlines after seeding
--    so their pending reviews are immediately open while VLDB 2027 & SOSP 2027
--    stay open for live paper submission and revision demos.
-- ===========================================================================

INSERT IGNORE INTO `Assigned` (`paper_id`, `reviewer_id`, `chair_id`)
VALUES (102, 112, 1);

UPDATE `Conference`
SET `submission_deadline` = NOW() - INTERVAL 15 DAY
WHERE `conference_id` = 1
  AND `submission_deadline` > NOW();

UPDATE `Conference`
SET `submission_deadline` = NOW() - INTERVAL 30 DAY
WHERE `conference_id` = 3
  AND `submission_deadline` > NOW();

-- Assigned.assigned_at defaults to the load time, which is after the seeded review dates.
-- Move each reviewed assignment a few days before its review so review times are realistic.
UPDATE `Assigned` a
    JOIN `Review` r ON r.paper_id = a.paper_id AND r.reviewer_id = a.reviewer_id
SET a.assigned_at = r.submission_date - INTERVAL (3 + r.review_id MOD 5) DAY
WHERE a.assigned_at > r.submission_date;
