package com.convene.paper;

import com.convene.paper.PaperDtos.AuthorReviewsResponse;
import com.convene.paper.PaperDtos.DecisionSummary;
import com.convene.paper.PaperDtos.PaperResponse;
import com.convene.paper.PaperDtos.PaperStatusRow;
import com.convene.paper.PaperDtos.PaperVersionResponse;
import com.convene.paper.PaperDtos.RegisteredUser;
import com.convene.paper.PaperDtos.SubmitPaperRequest;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.util.Arrays;
import java.util.HashSet;
import java.util.List;
import java.util.TreeSet;

@Service
public class PaperService {

    private static final byte[] PDF_SIGNATURE = "%PDF-".getBytes(StandardCharsets.US_ASCII);

    private final PaperRepository repository;

    public PaperService(PaperRepository repository) {
        this.repository = repository;
    }

    public List<PaperResponse> listPapers(int authorId) {
        repository.removeMissedCameraReadyPapers();
        return repository.findPapersOfAuthor(authorId).stream().map(this::withDetails).toList();
    }

    public PaperResponse getPaper(int paperId, int authorId) {
        repository.removeMissedCameraReadyPapers();
        return withDetails(requirePaper(paperId, authorId));
    }

    @Transactional
    public PaperResponse submitPaper(int submitterId, SubmitPaperRequest request, byte[] pdf) {
        requirePdf(pdf);
        List<Integer> authorIds = request.authorIds();
        if (new HashSet<>(authorIds).size() != authorIds.size()) {
            throw badRequest("An author can be listed only once.");
        }
        if (!authorIds.contains(submitterId)) {
            throw badRequest("The submitting user must be one of the authors.");
        }
        authorIds.forEach(this::requireUser);
        if (!repository.trackExists(request.trackId())) {
            throw notFound("Track not found.");
        }

        int paperId = insertPaper(request);
        for (int i = 0; i < authorIds.size(); i++) {
            linkAuthor(authorIds.get(i), paperId, i + 1);
        }
        // The primary key compares keywords case-insensitively, so "RDMA" and "rdma" are one keyword
        TreeSet<String> keywords = new TreeSet<>(String.CASE_INSENSITIVE_ORDER);
        request.keywords().forEach(k -> keywords.add(k.trim()));
        keywords.forEach(k -> repository.insertKeyword(paperId, k));
        repository.insertFirstVersion(paperId, pdf);
        return getPaper(paperId, submitterId);
    }

    /** Stores a revision while the paper is Submitted, or the camera-ready version once it is Accepted. */
    @Transactional
    public PaperResponse uploadVersion(int paperId, int authorId, byte[] pdf, String revisionNote) {
        repository.removeMissedCameraReadyPapers();
        PaperStatusRow paper = requirePaper(paperId, authorId);
        requirePdf(pdf);
        String note = revisionNote == null || revisionNote.isBlank() ? null : revisionNote.trim();
        if ("Removed".equals(paper.status())) {
            throw conflict("The camera-ready deadline has passed and this paper has been removed from the program.");
        }
        if ("Accepted".equals(paper.status()) && !paper.canUploadCameraReady()) {
            throw conflict("The camera-ready deadline has passed.");
        }
        if (paper.canUploadCameraReady()) {
            note = note == null
                    ? PaperRepository.CAMERA_READY_NOTE
                    : PaperRepository.CAMERA_READY_NOTE + ": " + note;
        } else if (note != null && note.toLowerCase().startsWith(PaperRepository.CAMERA_READY_NOTE.toLowerCase())) {
            throw badRequest("Revision note cannot use the reserved camera-ready prefix before acceptance.");
        }
        try {
            repository.insertNextVersion(paperId, authorId, pdf, note);
        } catch (DuplicateKeyException ex) {
            throw conflict("Another version was uploaded at the same time. Please try again.");
        } catch (DataIntegrityViolationException ex) {
            throw translate(ex, "submitted_at",
                    "The upload deadline has passed or the review has started.");
        }
        return getPaper(paperId, authorId);
    }

    public List<PaperVersionResponse> listVersions(int paperId, int authorId) {
        requirePaper(paperId, authorId);
        return repository.findVersions(paperId, authorId);
    }

    public byte[] getVersionFile(int paperId, int versionNo, int userId) {
        return getVersionFile(paperId, versionNo, userId, false);
    }

    public byte[] getVersionFile(int paperId, int versionNo, int userId, boolean isAdmin) {
        return repository.findVersionFile(paperId, versionNo, userId, isAdmin).orElseThrow(() -> {
            // Explain the reviewer rule instead of a bare 404 (see PaperRepository.findVersionFile).
            var reviewer = repository.findReviewerManuscriptState(paperId, userId);
            if (reviewer.isPresent() && !reviewer.get().deadlinePassed()) {
                return new PaperException(HttpStatus.FORBIDDEN,
                        "The manuscript becomes available to reviewers after the submission deadline ("
                                + reviewer.get().submissionDeadline().toString().replace('T', ' ') + ").");
            }
            if (reviewer.isPresent() && versionNo != reviewer.get().latestVersion()) {
                return new PaperException(HttpStatus.FORBIDDEN,
                        "Reviewers can open only the latest version (v" + reviewer.get().latestVersion() + ").");
            }
            return notFound("Paper version not found.");
        });
    }

    public AuthorReviewsResponse getVisibleReviews(int paperId, int authorId) {
        requirePaper(paperId, authorId);
        DecisionSummary decision = repository.findDecision(paperId, authorId)
                .orElseThrow(() -> conflict("Reviews become visible after the final decision."));
        return new AuthorReviewsResponse(decision, repository.findVisibleReviews(paperId, authorId));
    }

    private int insertPaper(SubmitPaperRequest request) {
        try {
            return repository.insertPaper(request.title().trim(), request.abstractText().trim(), request.trackId());
        } catch (DataIntegrityViolationException ex) {
            // check_paper_submission and require_published_conference reject a paper the same way
            throw translate(ex, "track_id", repository.submissionDeadlinePassed(request.trackId())
                    ? "The submission deadline of this conference has passed."
                    : "This conference is not open for submissions yet.");
        }
    }

    private void linkAuthor(int authorId, int paperId, int authorOrder) {
        repository.ensureAuthorRole(authorId);
        try {
            repository.insertWrites(authorId, paperId, authorOrder);
        } catch (DataIntegrityViolationException ex) {
            RegisteredUser author = requireUser(authorId);
            throw translate(ex, "author_id", author.firstName() + " " + author.lastName()
                    + " has reached the submission limit for this conference.");
        }
    }

    private PaperResponse withDetails(PaperStatusRow paper) {
        return new PaperResponse(paper, repository.findKeywords(paper.paperId()),
                repository.findAuthors(paper.paperId()));
    }

    private PaperStatusRow requirePaper(int paperId, int authorId) {
        return repository.findPaperOfAuthor(paperId, authorId)
                .orElseThrow(() -> notFound("Paper not found among your papers."));
    }

    private RegisteredUser requireUser(int userId) {
        return repository.findUserById(userId)
                .orElseThrow(() -> badRequest("User " + userId + " is not registered."));
    }

    private static void requirePdf(byte[] pdf) {
        if (pdf.length < PDF_SIGNATURE.length
                || !Arrays.equals(pdf, 0, PDF_SIGNATURE.length, PDF_SIGNATURE, 0, PDF_SIGNATURE.length)) {
            throw badRequest("The manuscript must be a PDF file.");
        }
    }

    /** The triggers reject a row by setting a NOT NULL column to NULL, which names that column in the error. */
    private static RuntimeException translate(DataIntegrityViolationException ex, String column, String message) {
        String cause = ex.getMostSpecificCause().getMessage();
        return cause != null && cause.contains("'" + column + "' cannot be null") ? conflict(message) : ex;
    }

    private static PaperException badRequest(String message) {
        return new PaperException(HttpStatus.BAD_REQUEST, message);
    }

    private static PaperException notFound(String message) {
        return new PaperException(HttpStatus.NOT_FOUND, message);
    }

    private static PaperException conflict(String message) {
        return new PaperException(HttpStatus.CONFLICT, message);
    }
}
