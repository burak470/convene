package com.convene.review;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.context.WebApplicationContext;

import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.List;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@Transactional
class ReviewCriteriaIntegrationTest {

    private static final String HEADER = "X-Requested-With";
    private static final String AJAX = "XMLHttpRequest";

    @Autowired WebApplicationContext context;
    @Autowired JdbcTemplate db;

    private MockMvc mvc;
    private int chairId;
    private int reviewerId;
    private int authorId;
    private String chairEmail;
    private String reviewerEmail;
    private final String password = "Example-password-42";

    @BeforeEach
    void setUp() throws Exception {
        mvc = MockMvcBuilders.webAppContextSetup(context).build();
        chairEmail = "chair-" + UUID.randomUUID() + "@example.test";
        reviewerEmail = "reviewer-" + UUID.randomUUID() + "@example.test";
        String authorEmail = "author-" + UUID.randomUUID() + "@example.test";

        chairId = registerUser("Custom", "Chair", chairEmail, "Bilkent", "Prof.");
        reviewerId = registerUser("Custom", "Reviewer", reviewerEmail, "ETH Zurich", "Dr.");
        authorId = registerUser("Custom", "Author", authorEmail, "MIT", "Dr.");

        db.update("INSERT IGNORE INTO Chair VALUES (?)", chairId);
        db.update("INSERT IGNORE INTO Reviewer VALUES (?)", reviewerId);
        db.update("INSERT IGNORE INTO Author VALUES (?)", authorId);
    }

    private int registerUser(String first, String last, String email, String affiliation, String title) throws Exception {
        mvc.perform(post("/api/auth/register")
                        .header(HEADER, AJAX)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "name": {"first_name": "%s", "last_name": "%s"},
                                  "email": "%s",
                                  "password": "%s",
                                  "phone_numbers": ["123456"],
                                  "affiliation": "%s",
                                  "title": "%s",
                                  "address": {"country": "TR", "city": "Ankara", "zip_code": "06800"}
                                }
                                """.formatted(first, last, email, password, affiliation, title)))
                .andExpect(status().isCreated());
        return db.queryForObject("SELECT user_id FROM `User` WHERE email = ?", Integer.class, email);
    }

    private MockHttpSession login(String email) throws Exception {
        return (MockHttpSession) mvc.perform(post("/api/auth/login")
                        .header(HEADER, AJAX)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email":"%s","password":"%s","accountType":"academic"}
                                """.formatted(email, password)))
                .andExpect(status().isOk())
                .andReturn().getRequest().getSession(false);
    }

    @Test
    void automaticallyAssignsOneToTenRangeForAllCriteria() throws Exception {
        var chairSession = login(chairEmail);
        var today = LocalDate.now(ZoneOffset.UTC);

        String payload = """
                {
                  "name": "Auto Range Conf",
                  "startDate": "%s",
                  "endDate": "%s",
                  "submissionDeadline": "%sT12:00:00",
                  "reviewDeadline": "%sT12:00:00",
                  "cameraReadyDeadline": "%sT12:00:00",
                  "maxSubmissionsPerAuthor": 3,
                  "maxPapersPerReviewer": 4,
                  "reviewCriteria": [
                    "Originality",
                    {"name": "Clarity"},
                    {"name": "Reproducibility", "minScore": 0, "maxScore": 5}
                  ],
                  "tracks": [{"name": "Systems"}],
                  "reviewerIds": [%d]
                }
                """.formatted(
                today.plusDays(30), today.plusDays(31),
                today.plusDays(7), today.plusDays(14), today.plusDays(21),
                reviewerId
        );

        mvc.perform(post("/api/conferences")
                        .session(chairSession)
                        .header(HEADER, AJAX)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payload))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.reviewCriteria.length()").value(3))
                .andExpect(jsonPath("$.reviewCriteria[0].minScore").value(1))
                .andExpect(jsonPath("$.reviewCriteria[0].maxScore").value(10))
                .andExpect(jsonPath("$.reviewCriteria[1].minScore").value(1))
                .andExpect(jsonPath("$.reviewCriteria[1].maxScore").value(10))
                .andExpect(jsonPath("$.reviewCriteria[2].minScore").value(1))
                .andExpect(jsonPath("$.reviewCriteria[2].maxScore").value(10));
    }

    @Test
    void endToEndCriteriaFromChairCreationToReviewerAndChairDecisions() throws Exception {
        var chairSession = login(chairEmail);
        var reviewerSession = login(reviewerEmail);
        var today = LocalDate.now(ZoneOffset.UTC);

        String createConferencePayload = """
                {
                  "name": "Dynamic Criteria Conf",
                  "startDate": "%s",
                  "endDate": "%s",
                  "submissionDeadline": "%sT12:00:00",
                  "reviewDeadline": "%sT12:00:00",
                  "cameraReadyDeadline": "%sT12:00:00",
                  "maxSubmissionsPerAuthor": 3,
                  "maxPapersPerReviewer": 4,
                  "reviewCriteria": [
                    {"name": "Originality"},
                    {"name": "Reproducibility"},
                    {"name": "Methodology"}
                  ],
                  "tracks": [{"name": "Databases"}],
                  "reviewerIds": [%d]
                }
                """.formatted(
                today.plusDays(30), today.plusDays(31),
                today.plusDays(7), today.plusDays(14), today.plusDays(21),
                reviewerId
        );

        mvc.perform(post("/api/conferences")
                        .session(chairSession)
                        .header(HEADER, AJAX)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(createConferencePayload))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.reviewCriteria.length()").value(3))
                .andExpect(jsonPath("$.reviewCriteria[0].name").value("Originality"))
                .andExpect(jsonPath("$.reviewCriteria[0].minScore").value(1))
                .andExpect(jsonPath("$.reviewCriteria[0].maxScore").value(10))
                .andExpect(jsonPath("$.reviewCriteria[1].name").value("Reproducibility"))
                .andExpect(jsonPath("$.reviewCriteria[1].minScore").value(1))
                .andExpect(jsonPath("$.reviewCriteria[1].maxScore").value(10));

        int conferenceId = db.queryForObject(
                "SELECT conference_id FROM Conference WHERE chair_id = ? AND name = 'Dynamic Criteria Conf'",
                Integer.class, chairId
        );
        db.update("UPDATE Conference SET approval_status = 'Approved' WHERE conference_id = ?", conferenceId);
        mvc.perform(patch("/api/conferences/" + conferenceId + "/invitation")
                        .session(reviewerSession)
                        .header(HEADER, AJAX)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"decision\":\"Accepted\"}"))
                .andExpect(status().isNoContent());
        int trackId = db.queryForObject(
                "SELECT track_id FROM Track WHERE conference_id = ?",
                Integer.class, conferenceId
        );

        List<Integer> criterionIds = db.queryForList(
                "SELECT criterion_id FROM Review_Criterion WHERE conference_id = ? ORDER BY criterion_id",
                Integer.class, conferenceId
        );
        assertEquals(3, criterionIds.size());
        int origId = criterionIds.get(0);
        int reproId = criterionIds.get(1);
        int methId = criterionIds.get(2);

        db.update("""
                INSERT INTO Paper (title, abstract, submission_date, status, track_id, decision_chair_id)
                VALUES ('Custom Criteria Paper', 'Paper abstract', NOW(), 'Under Review', ?, ?)
                """, trackId, chairId);
        int paperId = db.queryForObject(
                "SELECT paper_id FROM Paper WHERE track_id = ? AND title = 'Custom Criteria Paper'",
                Integer.class, trackId
        );
        db.update("INSERT INTO Writes (author_id, paper_id) VALUES (?, ?)", authorId, paperId);
        db.update("INSERT INTO Assigned (paper_id, reviewer_id, chair_id) VALUES (?, ?, ?)", paperId, reviewerId, chairId);
        // Reviews are accepted only after the submission deadline (16_review_after_submission.sql)
        db.update("UPDATE Conference SET submission_deadline = NOW() - INTERVAL 1 DAY WHERE conference_id = ?", conferenceId);

        // 1. Reviewer sees conference-specific criteria automatically bounded to 1..10
        mvc.perform(get("/api/conferences/" + conferenceId + "/reviewer/assignments")
                        .param("reviewerId", String.valueOf(reviewerId))
                        .session(reviewerSession))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].criteria.length()").value(3))
                .andExpect(jsonPath("$[0].criteria[0].criterionId").value(origId))
                .andExpect(jsonPath("$[0].criteria[0].minScore").value(1))
                .andExpect(jsonPath("$[0].criteria[0].maxScore").value(10))
                .andExpect(jsonPath("$[0].criteria[1].minScore").value(1))
                .andExpect(jsonPath("$[0].criteria[1].maxScore").value(10));

        // 2. Out-of-range score rejected (sending 11 > 10)
        String outOfRangePayload = """
                {
                  "reviewerId": %d,
                  "criterionScores": [
                    {"criterionId": %d, "score": 9},
                    {"criterionId": %d, "score": 11},
                    {"criterionId": %d, "score": 8}
                  ],
                  "confidence": "High",
                  "recommendation": "Accept",
                  "comments": "Out of range test"
                }
                """.formatted(reviewerId, origId, reproId, methId);

        mvc.perform(post("/api/papers/" + paperId + "/reviews")
                        .session(reviewerSession)
                        .header(HEADER, AJAX)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(outOfRangePayload))
                .andExpect(status().isBadRequest());

        // 3. Save draft with 1..10 scores (9, 6, 7)
        String draftPayload = """
                {
                  "reviewerId": %d,
                  "criterionScores": [
                    {"criterionId": %d, "score": 9},
                    {"criterionId": %d, "score": 6},
                    {"criterionId": %d, "score": 7}
                  ],
                  "confidence": "High",
                  "recommendation": "Accept",
                  "comments": "Draft evaluation"
                }
                """.formatted(reviewerId, origId, reproId, methId);

        mvc.perform(put("/api/papers/" + paperId + "/reviews/draft")
                        .session(reviewerSession)
                        .header(HEADER, AJAX)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(draftPayload))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("Draft Saved"));

        mvc.perform(get("/api/conferences/" + conferenceId + "/reviewer/assignments")
                        .param("reviewerId", String.valueOf(reviewerId))
                        .session(reviewerSession))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].reviewStatus").value("Draft Saved"))
                .andExpect(jsonPath("$[0].criterionScores.length()").value(3))
                .andExpect(jsonPath("$[0].criterionScores[0].score").value(9))
                .andExpect(jsonPath("$[0].criterionScores[1].score").value(6))
                .andExpect(jsonPath("$[0].criterionScores[2].score").value(7));

        // 4. Submit final review with 1..10 scores (10, 8, 9 -> composite 9.00)
        String finalPayload = """
                {
                  "reviewerId": %d,
                  "criterionScores": [
                    {"criterionId": %d, "score": 10},
                    {"criterionId": %d, "score": 8},
                    {"criterionId": %d, "score": 9}
                  ],
                  "confidence": "Expert",
                  "recommendation": "Strong Accept",
                  "comments": "Strong rubric review",
                  "confidentialComments": "Recommend for best paper"
                }
                """.formatted(reviewerId, origId, reproId, methId);

        mvc.perform(post("/api/papers/" + paperId + "/reviews")
                        .session(reviewerSession)
                        .header(HEADER, AJAX)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(finalPayload))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.score").value(9.0))
                .andExpect(jsonPath("$.criterionScores.length()").value(3))
                .andExpect(jsonPath("$.criterionScores[0].name").value("Originality"))
                .andExpect(jsonPath("$.criterionScores[0].score").value(10))
                .andExpect(jsonPath("$.criterionScores[0].maxScore").value(10))
                .andExpect(jsonPath("$.criterionScores[1].name").value("Reproducibility"))
                .andExpect(jsonPath("$.criterionScores[1].score").value(8))
                .andExpect(jsonPath("$.criterionScores[1].maxScore").value(10))
                .andExpect(jsonPath("$.criterionScores[2].name").value("Methodology"))
                .andExpect(jsonPath("$.criterionScores[2].score").value(9))
                .andExpect(jsonPath("$.criterionScores[2].maxScore").value(10));

        assertEquals(0, db.queryForObject(
                "SELECT COUNT(*) FROM ReviewDraft_Criterion_Score WHERE paper_id = ? AND reviewer_id = ?",
                Integer.class, paperId, reviewerId
        ));
        assertEquals(3, db.queryForObject(
                "SELECT COUNT(*) FROM Review_Criterion_Score rcs JOIN Review r ON r.review_id = rcs.review_id WHERE r.paper_id = ? AND r.reviewer_id = ?",
                Integer.class, paperId, reviewerId
        ));

        // 5. Chair Decisions endpoint returns identical criteria & criterionScores
        mvc.perform(get("/api/conferences/" + conferenceId + "/papers")
                        .param("chairId", String.valueOf(chairId))
                        .session(chairSession))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].criteria.length()").value(3))
                .andExpect(jsonPath("$[0].reviews.length()").value(1))
                .andExpect(jsonPath("$[0].reviews[0].score").value(9.0))
                .andExpect(jsonPath("$[0].reviews[0].criterionScores.length()").value(3))
                .andExpect(jsonPath("$[0].reviews[0].criterionScores[0].name").value("Originality"))
                .andExpect(jsonPath("$[0].reviews[0].criterionScores[0].score").value(10))
                .andExpect(jsonPath("$[0].reviews[0].criterionScores[0].maxScore").value(10))
                .andExpect(jsonPath("$[0].reviews[0].criterionScores[1].name").value("Reproducibility"))
                .andExpect(jsonPath("$[0].reviews[0].criterionScores[1].score").value(8))
                .andExpect(jsonPath("$[0].reviews[0].criterionScores[1].maxScore").value(10))
                .andExpect(jsonPath("$[0].reviews[0].criterionScores[2].name").value("Methodology"))
                .andExpect(jsonPath("$[0].reviews[0].criterionScores[2].score").value(9))
                .andExpect(jsonPath("$[0].reviews[0].criterionScores[2].maxScore").value(10));
    }
}
