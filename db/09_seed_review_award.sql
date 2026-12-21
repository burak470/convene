SET NAMES utf8mb4;
USE convene_db;

-- Demo data for Reviews, Acceptance Decisions, Session Schedule, and Sponsor-Funded Awards.
-- Uses dedicated User IDs (201-203 Authors, 211-213 Reviewers) and Review IDs (201-209) so it
-- runs cleanly alongside 04_seed_sponsor.sql, 07_local_admin.sql, 08_benefits.sql, and 09_seed_paper.sql.
-- Demo password for all seeded accounts below: Convene2026!

-- Research Areas & link seeded conferences
INSERT IGNORE INTO `ResearchArea` (`area_id`, `name`, `description`)
VALUES (1, 'Database Systems', 'Storage engines, query optimization, transactions, and data systems'),
       (2, 'Distributed & Cloud Systems', 'Consensus, replication, and cloud-native infrastructure'),
       (3, 'AI & Data Mining', 'Scalable machine learning systems and graph analytics');

UPDATE `Conference`
SET `area_id` = 1
WHERE `conference_id` IN (1, 2)
  AND `area_id` IS NULL;

-- Authors (201-203) and Program Committee Reviewers (211-213)
-- Reviewer affiliations differ from Author affiliations so there are no unintended affiliation COIs.
INSERT IGNORE INTO `User` (`user_id`, `first_name`, `last_name`, `email`, `password`, `is_admin`, `affiliation`,
                           `title`, `address_country`, `address_city`, `address_zip_code`)
VALUES (201, 'Deniz', 'Arslan', 'deniz.arslan@bilkent.edu.tr',
        'e34f5fab82e056671be9d71351fc74cf6ca65c89987674ef5ae78b6aa8bfc3e632a83f585ceb4578f36f4fceebd151b1', FALSE,
        'Bilkent University', 'PhD Student', 'Turkiye', 'Ankara', '06800'),
       (202, 'Kerem', 'Yilmaz', 'kerem.yilmaz@metu.edu.tr',
        'e34f5fab82e056671be9d71351fc74cf6ca65c89987674ef5ae78b6aa8bfc3e632a83f585ceb4578f36f4fceebd151b1', FALSE,
        'METU', 'Dr.', 'Turkiye', 'Ankara', '06800'),
       (203, 'Elif', 'Demir', 'elif.demir@boun.edu.tr',
        'e34f5fab82e056671be9d71351fc74cf6ca65c89987674ef5ae78b6aa8bfc3e632a83f585ceb4578f36f4fceebd151b1', FALSE,
        'Bogazici University', 'Assoc. Prof.', 'Turkiye', 'Istanbul', '34342'),
       (211, 'Rana', 'Hakem', 'rana.hakem@tum.de',
        'e34f5fab82e056671be9d71351fc74cf6ca65c89987674ef5ae78b6aa8bfc3e632a83f585ceb4578f36f4fceebd151b1', FALSE,
        'TU Munich', 'Prof.', 'Germany', 'Munich', '80333'),
       (212, 'Leo', 'Referee', 'leo.referee@ethz.ch',
        'e34f5fab82e056671be9d71351fc74cf6ca65c89987674ef5ae78b6aa8bfc3e632a83f585ceb4578f36f4fceebd151b1', FALSE,
        'ETH Zurich', 'Prof.', 'Switzerland', 'Zurich', '8092'),
       (213, 'Mina', 'Kaya', 'mina.kaya@epfl.ch',
        'e34f5fab82e056671be9d71351fc74cf6ca65c89987674ef5ae78b6aa8bfc3e632a83f585ceb4578f36f4fceebd151b1', FALSE,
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

-- Venues & Sessions for SIGMOD 2027 (conference_id = 1)
INSERT IGNORE INTO `Venue` (`venue_id`, `room_name`, `capacity`, `building`)
VALUES (1, 'Grand Ballroom A', 300, 'Main Convention Center'),
       (2, 'Hall B-204', 120, 'Science Wing'),
       (3, 'Auditorium C-101', 180, 'Innovation Pavilion');

INSERT IGNORE INTO `Session` (`session_id`, `title`, `session_chair`, `start_time`, `end_time`, `conference_id`,
                              `venue_id`)
VALUES (1, 'Storage & Indexing Innovations', 'Prof. Michael Stonebraker', '2027-06-21 09:00:00',
        '2027-06-21 11:00:00', 1, 1),
       (2, 'Next-Gen Query Optimization', 'Prof. Rana Hakem', '2027-06-21 13:30:00',
        '2027-06-21 15:30:00', 1, 2);

-- Papers for SIGMOD 2027 (Tracks 1..4, Chair = 1; Paper IDs 1..6 do not overlap 09_seed_paper.sql's 101..104)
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
        '2026-12-06 12:00:00', 'Under Review', 2, NULL, 1, NULL);

INSERT IGNORE INTO `Writes` (`author_id`, `paper_id`, `author_order`)
VALUES (201, 1, 1),
       (202, 1, 2),
       (202, 2, 1),
       (203, 2, 2),
       (203, 3, 1),
       (201, 3, 2),
       (201, 4, 1),
       (202, 5, 1),
       (203, 6, 1);

INSERT IGNORE INTO `PaperKeyword` (`paper_id`, `keyword`)
VALUES (1, 'LSM-Tree'),
       (1, 'NVMe Storage'),
       (2, 'Query Optimization'),
       (2, 'Cardinality Estimation'),
       (3, 'Distributed Transactions'),
       (4, 'Graph Partitioning'),
       (5, 'Flash Caching'),
       (6, 'GPU Joins');

-- Reviewer Assignments (Chair = 1; each reviewer assigned 3-4 papers, safely below 5-paper quota)
-- Papers 1, 2, 3: Accepted (all reviews complete)
-- Paper 4: Under Review (2/2 reviews complete with score disagreement -> ready for Chair decision!)
-- Paper 5: Under Review (1/2 reviews complete -> Leo 212 pending; tests check_paper_decision trigger!)
-- Paper 6: Under Review (0/1 reviews complete -> Mina 213 pending; ready for Submit Review testing!)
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
       (6, 213, 1);

-- Completed Reviews (review_id 201..209 avoid 09_seed_paper.sql auto-increment 1..4)
INSERT IGNORE INTO `Review` (`review_id`, `comments`, `score`, `submission_date`, `paper_id`, `reviewer_id`,
                             `originality_score`, `technical_quality_score`, `evaluation_score`, `clarity_score`,
                             `confidence`, `recommendation`, `confidential_comments`)
VALUES (201, 'Strong systems contribution with thorough NVMe benchmarks and clean ablation studies.',
        4.75, '2026-12-12 10:00:00', 1, 211, 5, 5, 5, 4, 'High', 'Strong Accept',
        'Top candidate for Storage Systems Best Paper Award.'),
       (202, 'Very solid experimental design and practical compaction heuristics.',
        4.50, '2026-12-13 11:00:00', 1, 212, 4, 5, 5, 4, 'High', 'Strong Accept',
        'Clearly above SIGMOD bar.'),
       (203, 'Impressive accuracy on skewed multi-join benchmarks with tiny model footprint.',
        4.50, '2026-12-12 14:00:00', 2, 211, 5, 4, 5, 4, 'High', 'Accept',
        'Well-written paper.'),
       (204, 'Compelling evaluation against PostgreSQL and DuckDB optimizers.',
        4.25, '2026-12-13 16:00:00', 2, 213, 4, 4, 5, 4, 'Medium', 'Accept',
        'Minor typos in Section 4.'),
       (205, 'Clean deterministic protocol with strong geo-distributed latency results.',
        4.75, '2026-12-14 09:30:00', 3, 212, 5, 5, 4, 5, 'High', 'Strong Accept',
        'Excellent distributed systems contribution.'),
       (206, 'Great scalability numbers across five regions; proofs are rigorous.',
        4.50, '2026-12-14 15:00:00', 3, 213, 4, 5, 5, 4, 'High', 'Accept',
        'Ready for acceptance.'),
       (207, 'Novel streaming partitioning formulation with impressive throughput on trillion-edge graphs.',
        4.75, '2026-12-15 10:00:00', 4, 211, 5, 5, 4, 5, 'High', 'Strong Accept',
        'Exciting work.'),
       (208, 'Missing comparisons against recent distributed partitioners and unclear memory bounds.',
        2.50, '2026-12-15 18:00:00', 4, 212, 3, 2, 2, 3, 'Medium', 'Weak Reject',
        'Notable disagreement with other reviewer; needs chair discussion.'),
       (209, 'Promising io_uring design, though tail latency under contention needs more analysis.',
        3.75, '2026-12-16 11:00:00', 5, 211, 4, 4, 3, 4, 'Medium', 'Weak Accept',
        'Waiting for second reviewer before final decision.');

-- Pre-seed 1 Sponsor-Funded Award on Track 2 (Query Processing, named & funded by Acme Data Systems, sponsorship_id = 3)
-- Leaves Track 1 (Storage Systems - ASELSAN) and Track 4 (Distributed Systems) open so Chair can create awards live!
INSERT IGNORE INTO `Award` (`award_id`, `name`, `award_date`, `description`, `prize_amount`, `conference_id`,
                            `paper_id`)
VALUES (1, 'Acme Data Systems Best Paper Award in Query Processing', '2027-06-25',
        'Awarded for breakthrough learned cardinality estimation under skewed query workloads.',
        5000.00, 1, 2);

INSERT IGNORE INTO `Funds` (`sponsorship_id`, `award_id`, `funded_amount`)
VALUES (3, 1, 5000.00);
