package com.convene.paper;

import com.convene.core.RequestUserResolver;
import com.convene.paper.PaperDtos.AuthorReviewsResponse;
import com.convene.paper.PaperDtos.OpenConferenceResponse;
import com.convene.paper.PaperDtos.PaperResponse;
import com.convene.paper.PaperDtos.PaperVersionResponse;
import com.convene.paper.PaperDtos.RegisteredUser;
import com.convene.paper.PaperDtos.SubmissionContext;
import com.convene.paper.PaperDtos.SubmitPaperRequest;
import jakarta.validation.Valid;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.List;

@RestController
@RequestMapping("/api/papers")
public class PaperController {

    private static final String USER_HEADER = "X-User-Id";

    private final PaperService paperService;
    private final RequestUserResolver userResolver;

    public PaperController(PaperService paperService, RequestUserResolver userResolver) {
        this.paperService = paperService;
        this.userResolver = userResolver;
    }

    @GetMapping("/open-conferences")
    public List<OpenConferenceResponse> listOpenConferences(
            @RequestHeader(value = USER_HEADER, required = false) Integer userId) {
        return paperService.listOpenConferences(author(userId));
    }

    @GetMapping("/submission-context")
    public SubmissionContext getSubmissionContext(
            @RequestParam int trackId,
            @RequestHeader(value = USER_HEADER, required = false) Integer userId) {
        return paperService.getSubmissionContext(trackId, author(userId));
    }

    @GetMapping("/co-authors")
    public RegisteredUser findCoAuthor(
            @RequestParam String email,
            @RequestHeader(value = USER_HEADER, required = false) Integer userId) {
        author(userId);
        return paperService.findCoAuthor(email);
    }

    @GetMapping("/mine")
    public List<PaperResponse> listMyPapers(
            @RequestHeader(value = USER_HEADER, required = false) Integer userId) {
        return paperService.listPapers(author(userId));
    }

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    public PaperResponse submitPaper(
            @Valid @RequestPart("metadata") SubmitPaperRequest metadata,
            @RequestPart("file") MultipartFile file,
            @RequestHeader(value = USER_HEADER, required = false) Integer userId) throws IOException {
        return paperService.submitPaper(author(userId), metadata, file.getBytes());
    }

    @GetMapping("/{paperId}/versions")
    public List<PaperVersionResponse> listVersions(
            @PathVariable int paperId,
            @RequestHeader(value = USER_HEADER, required = false) Integer userId) {
        return paperService.listVersions(paperId, author(userId));
    }

    @PostMapping(value = "/{paperId}/versions", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    public PaperResponse uploadVersion(
            @PathVariable int paperId,
            @RequestPart("file") MultipartFile file,
            @RequestParam(required = false) String revisionNote,
            @RequestHeader(value = USER_HEADER, required = false) Integer userId) throws IOException {
        return paperService.uploadVersion(paperId, author(userId), file.getBytes(), revisionNote);
    }

    @GetMapping("/{paperId}/versions/{versionNo}/file")
    public ResponseEntity<byte[]> downloadVersion(
            @PathVariable int paperId,
            @PathVariable int versionNo,
            @RequestHeader(value = USER_HEADER, required = false) Integer userId) {
        byte[] pdf = paperService.getVersionFile(paperId, versionNo,
                userResolver.resolveUserId(null, userId, "User"));
        return ResponseEntity.ok()
                .contentType(MediaType.APPLICATION_PDF)
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        "attachment; filename=\"paper-" + paperId + "-v" + versionNo + ".pdf\"")
                .body(pdf);
    }

    @GetMapping("/{paperId}/reviews")
    public AuthorReviewsResponse getVisibleReviews(
            @PathVariable int paperId,
            @RequestHeader(value = USER_HEADER, required = false) Integer userId) {
        return paperService.getVisibleReviews(paperId, author(userId));
    }

    private int author(Integer headerUserId) {
        return userResolver.resolveUserId(null, headerUserId, "Author");
    }
}
