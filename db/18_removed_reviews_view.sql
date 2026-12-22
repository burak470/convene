-- Keep anonymous reviews visible to authors after an accepted paper misses the
-- camera-ready deadline and transitions to Removed. Idempotent.

CREATE OR REPLACE VIEW AuthorVisibleReviews AS
SELECT rv.paper_id,
       CONCAT('Reviewer ', ROW_NUMBER() OVER (PARTITION BY rv.paper_id ORDER BY rv.review_id)) AS reviewer_label,
       rv.originality_score,
       rv.technical_quality_score,
       rv.evaluation_score,
       rv.clarity_score,
       rv.confidence,
       rv.recommendation,
       rv.score,
       rv.comments,
       rv.submission_date
FROM `Review` rv
         JOIN `Paper` p ON p.paper_id = rv.paper_id
WHERE p.status IN ('Accepted', 'Rejected', 'Removed');
