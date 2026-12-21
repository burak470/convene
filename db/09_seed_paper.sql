SET NAMES utf8mb4;
USE convene_db;

-- Demo data of the Author / Paper module. Local development only.
-- Users, conferences and tracks 1-6 are the same rows as in 04_seed_sponsor.sql; INSERT IGNORE lets
-- either file run with or without the other.
-- Ada Yazar (ada.yazar@example.edu) and Can Ortak (can.ortak@example.edu) sign in with the password author123.

-- Chairs
INSERT IGNORE INTO `User` (`user_id`, `first_name`, `last_name`, `email`, `password`, `is_admin`, `affiliation`,
                           `title`, `address_country`, `address_city`, `address_zip_code`)
VALUES (1, 'Michael', 'Stonebraker', 'michael.stonebraker@mit.edu', 'demo-chair-hash', FALSE, 'MIT CSAIL', 'Prof.',
        'United States', 'Cambridge', '02139'),
       (2, 'Anastasia', 'Ailamaki', 'anastasia.ailamaki@epfl.ch', 'demo-chair-hash', FALSE, 'EPFL', 'Prof.',
        'Switzerland', 'Lausanne', '1015');

INSERT IGNORE INTO `Chair` (`user_id`)
VALUES (1),
       (2);

-- Authors (101, 102), a registered author without papers (103) and reviewers (111, 112)
INSERT IGNORE INTO `User` (`user_id`, `first_name`, `last_name`, `email`, `password`, `affiliation`, `title`,
                           `address_country`, `address_city`)
VALUES (101, 'Ada', 'Yazar', 'ada.yazar@example.edu',
        'f9b30fd9aeae6c5f6f6dbae00def499f6355c6849bfc3e42e9e854a89e306ea775a8136a9459061315b9be3e9087fb2d', 'Bilkent University', 'PhD Student',
        'Türkiye', 'Ankara'),
       (102, 'Can', 'Ortak', 'can.ortak@example.edu',
        'f9b30fd9aeae6c5f6f6dbae00def499f6355c6849bfc3e42e9e854a89e306ea775a8136a9459061315b9be3e9087fb2d', 'METU', 'Dr.', 'Türkiye', 'Ankara'),
       (103, 'Elif', 'Aday', 'elif.aday@example.edu', 'demo-author-hash', 'Boğaziçi University', 'Dr.', 'Türkiye',
        'İstanbul'),
       (111, 'Rana', 'Hakem', 'rana.hakem@example.edu', 'demo-reviewer-hash', 'TU Munich', 'Prof.', 'Germany',
        'Munich'),
       (112, 'Leo', 'Referee', 'leo.referee@example.edu', 'demo-reviewer-hash', 'ETH Zurich', 'Prof.', 'Switzerland',
        'Zurich');

INSERT IGNORE INTO `Author` (`user_id`)
VALUES (101),
       (102),
       (103);

INSERT IGNORE INTO `Reviewer` (`user_id`)
VALUES (111),
       (112);

-- Conferences; ICDE is closed at the end of this file, after its papers have been inserted
INSERT IGNORE INTO `Conference` (`conference_id`, `name`, `location_city`, `location_country`, `start_date`, `end_date`,
                                 `submission_deadline`, `review_deadline`, `registration_deadline`, `attendee_count`,
                                 `chair_id`)
VALUES (1, 'SIGMOD 2027', 'Ankara', 'Turkiye', '2027-06-21', '2027-06-26', '2027-02-01 23:59:59', '2027-03-15 23:59:59',
        '2027-05-15 23:59:59', 420, 1),
       (2, 'VLDB 2027', 'London', 'United Kingdom', '2027-08-31', '2027-09-04', '2027-03-10 23:59:59',
        '2027-04-20 23:59:59', '2027-07-15 23:59:59', 380, 2),
       (3, 'ICDE 2027', 'Berlin', 'Germany', '2027-04-12', '2027-04-16', NOW() + INTERVAL 1 DAY, NULL,
        '2027-03-20 23:59:59', 300, 1);

INSERT IGNORE INTO `Track` (`track_id`, `name`, `description`, `conference_id`)
VALUES (1, 'Storage Systems', 'LSM trees, NVRAM, flash storage, and write-amplification minimization', 1),
       (2, 'Query Processing', 'Vectorized query execution, learned cardinality estimation, and JIT compilation', 1),
       (3, 'Data Mining', 'Scalable graph analytics and pattern mining on large distributed datasets', 1),
       (4, 'Distributed Systems', 'Cloud-native transactions, replication, and consensus protocols', 1),
       (5, 'Machine Learning & Databases', 'ML-enhanced database internals and data systems for AI workloads', 2),
       (6, 'Core Database Systems', 'Concurrency control, indexing, and buffer management', 2),
       (101, 'Graph Data Management', 'Graph storage, traversal and vector search', 3),
       (102, 'Query Optimization', 'Cost models, cardinality estimation and plan search', 3);

-- One paper per state an author can see on the dashboard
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

-- A one-page PDF, so that downloads of the demo papers open in a viewer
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

-- Reviews of the decided papers, plus one finished review that must stay hidden (paper 102)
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

-- Close ICDE: check_paper_submission rejects papers sent after the deadline, so this has to come last
UPDATE `Conference`
SET `submission_deadline` = NOW() - INTERVAL 30 DAY
WHERE `conference_id` = 3
  AND `submission_deadline` > NOW();
