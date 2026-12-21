SET NAMES utf8mb4;
USE convene_db;

-- Demo password for every account in this file: Convene2026! (same hash as 04_seed_sponsor.sql)
SET @demo_password = 'e34f5fab82e056671be9d71351fc74cf6ca65c89987674ef5ae78b6aa8bfc3e632a83f585ceb4578f36f4fceebd151b1';

-- Demo data for the program committee, bidding, COI and reviewer assignment module.
-- Shared base rows (chairs 1-2, conferences 1-2, tracks 1-6) use the same ids and values as
-- 04_seed_sponsor.sql, so the two seed files can run in any order.

-- ---------------------------------------------------------------------------
-- Shared base rows
-- ---------------------------------------------------------------------------
INSERT IGNORE INTO `User` (`user_id`, `first_name`, `last_name`, `email`, `password`, `is_admin`, `affiliation`,
                           `title`, `address_country`, `address_city`, `address_zip_code`)
VALUES (1, 'Michael', 'Stonebraker', 'michael.stonebraker@mit.edu', @demo_password, FALSE, 'MIT CSAIL', 'Prof.',
        'United States', 'Cambridge', '02139'),
       (2, 'Anastasia', 'Ailamaki', 'anastasia.ailamaki@epfl.ch', @demo_password, FALSE, 'EPFL', 'Prof.',
        'Switzerland', 'Lausanne', '1015');

INSERT IGNORE INTO `Chair` (`user_id`)
VALUES (1),
       (2);

INSERT IGNORE INTO `Conference` (`conference_id`, `name`, `location_city`, `location_country`, `start_date`, `end_date`,
                                 `submission_deadline`, `review_deadline`, `registration_deadline`, `attendee_count`,
                                 `chair_id`)
VALUES (1, 'SIGMOD 2027', 'Ankara', 'Turkiye', '2027-06-21', '2027-06-26', '2027-02-01 23:59:59', '2027-03-15 23:59:59',
        '2027-05-15 23:59:59', 420, 1),
       (2, 'VLDB 2027', 'London', 'United Kingdom', '2027-08-31', '2027-09-04', '2027-03-10 23:59:59',
        '2027-04-20 23:59:59', '2027-07-15 23:59:59', 380, 2);

INSERT IGNORE INTO `Track` (`track_id`, `name`, `description`, `conference_id`)
VALUES (1, 'Storage Systems', 'LSM trees, NVRAM, flash storage, and write-amplification minimization', 1),
       (2, 'Query Processing', 'Vectorized query execution, learned cardinality estimation, and JIT compilation', 1),
       (3, 'Data Mining', 'Scalable graph analytics and pattern mining on large distributed datasets', 1),
       (4, 'Distributed Systems', 'Cloud-native transactions, replication, and consensus protocols', 1),
       (5, 'Machine Learning & Databases', 'ML-enhanced database internals and data systems for AI workloads', 2),
       (6, 'Core Database Systems', 'Concurrency control, indexing, and buffer management', 2);

-- ---------------------------------------------------------------------------
-- Reviewers (program committee members) and authors
-- ---------------------------------------------------------------------------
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

-- Program committees: SIGMOD 2027 (chair 1) and VLDB 2027 (chair 2)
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

-- ---------------------------------------------------------------------------
-- Submitted papers (trigger check_paper_submission requires an open deadline)
-- ---------------------------------------------------------------------------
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

-- Authorship. Two rows create automatic conflicts in the ReviewerConflicts view:
--   * reviewer 10 wrote paper 505 with author 21      -> OWN_PAPER on 505, COAUTHOR on 501 and 513 (21 wrote them)
--   * reviewer 1  wrote paper 512 with author 28      -> OWN_PAPER on 512, COAUTHOR on 511 (28 wrote it)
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

-- ---------------------------------------------------------------------------
-- Bids (2 = Eager, 1 = Willing, 0 = Not Willing); trigger check_bid_eligibility validates each row
-- ---------------------------------------------------------------------------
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

-- Declared conflicts of interest
INSERT IGNORE INTO `DeclaresConflict` (`reviewer_id`, `paper_id`, `reason`)
VALUES (13, 501, 'Recent Co-Author / Collaborator (< 24 months)'),
       (10, 503, 'Same Institution / Current Affiliation'),
       (14, 503, 'Advisor / Advisee Relationship'),
       (11, 513, 'Personal / Financial Ties');

-- ---------------------------------------------------------------------------
-- Assignments; trigger check_assignment blocks conflicts and workloads of five papers
-- ---------------------------------------------------------------------------
INSERT IGNORE INTO `Assigned` (`paper_id`, `reviewer_id`, `chair_id`)
VALUES (501, 14, 1),
       (501, 11, 1),
       (502, 12, 1),
       (504, 12, 1),
       (504, 14, 1),
       (504, 11, 1),
       (505, 13, 1),
       (513, 14, 2);
