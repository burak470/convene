package com.convene.paper;

import com.convene.paper.PaperDtos.AuthorReviewsResponse;
import com.convene.paper.PaperDtos.PaperAuthor;
import com.convene.paper.PaperDtos.PaperResponse;
import com.convene.paper.PaperDtos.PaperVersionResponse;
import com.convene.paper.PaperDtos.SubmitPaperRequest;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.function.Executable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertArrayEquals;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

/** Builds its own conference, so the results depend neither on the seed files nor on the current date. */
@SpringBootTest
@Transactional
class PaperIntegrationTest {

    private static final byte[] PDF = "%PDF-1.4 first".getBytes(StandardCharsets.US_ASCII);
    private static final byte[] PDF_2 = "%PDF-1.4 second".getBytes(StandardCharsets.US_ASCII);

    @Autowired
    private PaperService service;

    @Autowired
    private JdbcTemplate jdbc;

    private int chair;
    private int author;
    private int coAuthor;
    private int outsider;
    private int conference;
    private int track;

    @BeforeEach
    void createConference() {
        chair = createUser("chair");
        author = createUser("author");
        coAuthor = createUser("coauthor");
        outsider = createUser("outsider");
        jdbc.update("INSERT INTO `Chair` (user_id) VALUES (?)", chair);
        jdbc.update("""
                INSERT INTO `Conference` (name, start_date, end_date, submission_deadline, chair_id)
                VALUES ('Test Conference', CURDATE() + INTERVAL 90 DAY, CURDATE() + INTERVAL 92 DAY,
                        NOW() + INTERVAL 10 DAY, ?)
                """, chair);
        conference = lastId();
        jdbc.update("INSERT INTO `Track` (name, conference_id) VALUES ('Test Track', ?)", conference);
        track = lastId();
    }

    @Test
    void submissionStoresAuthorsInOrderKeywordsAndFirstVersion() {
        PaperResponse paper = service.submitPaper(author,
                request(List.of("RDMA", "rdma", " storage "), List.of(coAuthor, author)), PDF);

        assertEquals("Submitted", paper.paper().status());
        assertEquals(1, paper.paper().latestVersion());
        assertTrue(paper.paper().canUploadRevision());
        assertEquals(List.of(coAuthor, author), paper.authors().stream().map(PaperAuthor::userId).toList());
        assertEquals(List.of("RDMA", "storage"), paper.keywords());
        assertEquals(chair, jdbc.queryForObject("SELECT decision_chair_id FROM `Paper` WHERE paper_id = ?",
                Integer.class, paper.paper().paperId()));
        assertEquals(1, service.listPapers(coAuthor).size());
    }

    @Test
    void submissionRejectsInvalidAuthorsAndFiles() {
        assertStatus(HttpStatus.BAD_REQUEST, () -> submit(List.of(coAuthor), PDF));
        assertStatus(HttpStatus.BAD_REQUEST, () -> submit(List.of(author, author), PDF));
        assertStatus(HttpStatus.BAD_REQUEST, () -> submit(List.of(author, Integer.MAX_VALUE), PDF));
        assertStatus(HttpStatus.BAD_REQUEST, () -> submit(List.of(author), "not a pdf".getBytes()));
    }

    @Test
    void triggerCheckPaperSubmissionRejectsPaperAfterDeadline() {
        closeSubmissions();

        PaperException ex = assertStatus(HttpStatus.CONFLICT, () -> submit(List.of(author), PDF));
        assertTrue(ex.getMessage().contains("deadline"));
    }

    @Test
    void triggerRequirePublishedConferenceRejectsUnapprovedConference() {
        jdbc.update("UPDATE `Conference` SET approval_status = 'Pending Approval' WHERE conference_id = ?", conference);

        PaperException ex = assertStatus(HttpStatus.CONFLICT, () -> submit(List.of(author), PDF));
        assertTrue(ex.getMessage().contains("not open"));
    }

    @Test
    void triggerCheckAuthorQuotaRejectsSixthPaperEvenAsCoAuthor() {
        int defaultLimit = 5;
        for (int i = 0; i < defaultLimit; i++) {
            submit(List.of(author), PDF);
        }
        assertEquals(defaultLimit, service.listPapers(author).size());

        PaperException ex = assertStatus(HttpStatus.CONFLICT, () -> submit(coAuthor, List.of(coAuthor, author), PDF));
        assertTrue(ex.getMessage().contains("author Test"));
    }

    @Test
    void revisionsKeepPreviousVersionsAndFiles() {
        int paperId = submit(List.of(author), PDF);

        PaperResponse revised = service.uploadVersion(paperId, author, PDF_2, " Fixed proofs ");

        assertEquals(2, revised.paper().latestVersion());
        List<PaperVersionResponse> versions = service.listVersions(paperId, author);
        assertEquals(List.of(2, 1), versions.stream().map(PaperVersionResponse::versionNo).toList());
        assertEquals("Fixed proofs", versions.getFirst().revisionNote());
        assertArrayEquals(PDF, service.getVersionFile(paperId, 1, author));
        assertArrayEquals(PDF_2, service.getVersionFile(paperId, 2, author));
    }

    @Test
    void triggerCheckVersionUploadRejectsRevisionAfterDeadlineOrDuringReview() {
        int paperId = submit(List.of(author), PDF);

        setStatus(paperId, "Under Review");
        assertStatus(HttpStatus.CONFLICT, () -> service.uploadVersion(paperId, author, PDF_2, null));

        setStatus(paperId, "Submitted");
        closeSubmissions();
        assertStatus(HttpStatus.CONFLICT, () -> service.uploadVersion(paperId, author, PDF_2, null));
        assertEquals(1, service.listVersions(paperId, author).size());
    }

    @Test
    void acceptedPaperTakesCameraReadyVersionAfterDeadline() {
        int paperId = submit(List.of(author), PDF);
        closeSubmissions();
        addReview(paperId, 9); // feat/review-award only lets fully reviewed papers be decided
        setStatus(paperId, "Accepted");
        assertTrue(service.getPaper(paperId, author).paper().canUploadCameraReady());
        assertFalse(service.getPaper(paperId, author).paper().cameraReadyUploaded());

        PaperResponse paper = service.uploadVersion(paperId, author, PDF_2, "ACM template");

        assertTrue(paper.paper().cameraReadyUploaded());
        assertEquals("Camera-ready version: ACM template",
                service.listVersions(paperId, author).getFirst().revisionNote());
    }

    @Test
    void papersAreHiddenFromOtherUsers() {
        int paperId = submit(List.of(author), PDF);

        assertStatus(HttpStatus.NOT_FOUND, () -> service.listVersions(paperId, outsider));
        assertStatus(HttpStatus.NOT_FOUND, () -> service.uploadVersion(paperId, outsider, PDF_2, null));
        assertStatus(HttpStatus.NOT_FOUND, () -> service.getVersionFile(paperId, 1, outsider));
        assertStatus(HttpStatus.NOT_FOUND, () -> service.getVisibleReviews(paperId, outsider));
        assertArrayEquals(PDF, service.getVersionFile(paperId, 1, chair));
    }

    @Test
    void reviewsAppearAnonymouslyOnlyAfterTheDecision() {
        int paperId = submit(List.of(author), PDF);
        closeSubmissions(); // reviews are accepted only after the submission deadline
        addReview(paperId, 8);
        addReview(paperId, 9);
        setStatus(paperId, "Under Review");
        assertStatus(HttpStatus.CONFLICT, () -> service.getVisibleReviews(paperId, author));
        assertEquals(0, service.getPaper(paperId, author).paper().visibleReviewCount());

        setStatus(paperId, "Rejected");
        AuthorReviewsResponse reviews = service.getVisibleReviews(paperId, author);

        assertEquals(List.of("Reviewer 1", "Reviewer 2"),
                reviews.reviews().stream().map(PaperDtos.AnonymousReview::reviewerLabel).toList());
        assertEquals(0, reviews.decision().compositeScore().compareTo(new java.math.BigDecimal("8.5")));
        assertFalse(reviews.toString().contains("secret"));
    }

    @Test
    void removesAcceptedPaperFromProgramWhenCameraReadyDeadlineMissed() {
        int missedPaper = submit(List.of(author), PDF);
        int submittedCameraReadyPaper = submit(List.of(author), PDF);
        closeSubmissions();
        addReview(missedPaper, 9);
        addReview(submittedCameraReadyPaper, 9);
        setStatus(missedPaper, "Accepted");
        setStatus(submittedCameraReadyPaper, "Accepted");

        // Upload camera-ready for the second paper before deadline passes
        service.uploadVersion(submittedCameraReadyPaper, author, PDF_2, "Final");

        // Assign missed paper to a session, then expire camera_ready_deadline
        jdbc.update("INSERT INTO `Venue` (room_name, capacity) VALUES ('Test Room CR', 100)");
        int venueId = lastId();
        jdbc.update("""
                INSERT INTO `Session` (title, start_time, end_time, conference_id, venue_id)
                VALUES ('CR Session', CURDATE() + INTERVAL 90 DAY, CURDATE() + INTERVAL 90 DAY + INTERVAL 2 HOUR, ?, ?)
                """, conference, venueId);
        int sessionId = lastId();
        jdbc.update("UPDATE `Paper` SET session_id = ? WHERE paper_id = ?", sessionId, missedPaper);
        jdbc.update("""
                UPDATE `Conference`
                SET submission_deadline   = NOW() - INTERVAL 10 DAY,
                    review_deadline       = NOW() - INTERVAL 5 DAY,
                    camera_ready_deadline = NOW() - INTERVAL 1 HOUR
                WHERE conference_id = ?
                """, conference);

        PaperResponse afterMissed = service.getPaper(missedPaper, author);
        PaperResponse afterUploaded = service.getPaper(submittedCameraReadyPaper, author);

        assertEquals("Removed", afterMissed.paper().status());
        assertEquals(null, jdbc.queryForObject("SELECT session_id FROM `Paper` WHERE paper_id = ?", Integer.class, missedPaper));
        assertEquals("Accepted", afterUploaded.paper().status());
        assertStatus(HttpStatus.CONFLICT, () -> service.uploadVersion(missedPaper, author, PDF_2, "Too late"));
    }

    private int createUser(String name) {
        jdbc.update("INSERT INTO `User` (first_name, last_name, email, password) VALUES (?, 'Test', ?, 'x')",
                name, name + System.nanoTime() + "@test.invalid");
        return lastId();
    }

    private int lastId() {
        return jdbc.queryForObject("SELECT LAST_INSERT_ID()", Integer.class);
    }

    private void addReview(int paperId, int score) {
        int reviewer = createUser("secret");
        jdbc.update("INSERT INTO `Reviewer` (user_id) VALUES (?)", reviewer);
        jdbc.update("INSERT INTO `Assigned` (paper_id, reviewer_id, chair_id) VALUES (?, ?, ?)",
                paperId, reviewer, chair);
        jdbc.update("""
                INSERT INTO `Review` (paper_id, reviewer_id, score, comments, confidential_comments, submission_date)
                VALUES (?, ?, ?, 'visible', 'secret', NOW())
                """, paperId, reviewer, score);
    }

    private void closeSubmissions() {
        jdbc.update("UPDATE `Conference` SET submission_deadline = NOW() - INTERVAL 1 DAY WHERE conference_id = ?",
                conference);
    }

    /** decision_chair_id is set at submission, so a plain status change stands in for the chair's decision. */
    private void setStatus(int paperId, String status) {
        jdbc.update("UPDATE `Paper` SET status = ? WHERE paper_id = ?", status, paperId);
    }

    private SubmitPaperRequest request(List<String> keywords, List<Integer> authorIds) {
        return new SubmitPaperRequest(track, "A Paper", "An abstract", keywords, authorIds);
    }

    private int submit(List<Integer> authorIds, byte[] pdf) {
        return submit(author, authorIds, pdf);
    }

    private int submit(int submitter, List<Integer> authorIds, byte[] pdf) {
        return service.submitPaper(submitter, request(List.of("testing"), authorIds), pdf).paper().paperId();
    }

    private static PaperException assertStatus(HttpStatus status, Executable action) {
        PaperException ex = assertThrows(PaperException.class, action);
        assertEquals(status, ex.getStatus());
        return ex;
    }
}
