package com.convene.paper;

import com.convene.auth.AccessControl;
import com.convene.auth.AuthModels.AccountType;
import com.convene.auth.AuthModels.Role;
import com.convene.paper.PaperDtos.AuthorReviewsResponse;
import com.convene.paper.PaperDtos.PaperResponse;
import com.convene.paper.PaperDtos.PaperVersionResponse;
import com.convene.paper.PaperDtos.SubmitPaperRequest;
import jakarta.validation.Valid;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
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

    private final PaperService paperService;
    private final AccessControl access;

    public PaperController(PaperService paperService, AccessControl access) {
        this.paperService = paperService;
        this.access = access;
    }

    @GetMapping("/mine")
    public List<PaperResponse> listMyPapers() {
        return paperService.listPapers(author());
    }

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    public PaperResponse submitPaper(
            @Valid @RequestPart("metadata") SubmitPaperRequest metadata,
            @RequestPart("file") MultipartFile file) throws IOException {
        return paperService.submitPaper(author(), metadata, file.getBytes());
    }

    @GetMapping("/{paperId}/versions")
    public List<PaperVersionResponse> listVersions(
            @PathVariable int paperId) {
        return paperService.listVersions(paperId, author());
    }

    @PostMapping(value = "/{paperId}/versions", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    public PaperResponse uploadVersion(
            @PathVariable int paperId,
            @RequestPart("file") MultipartFile file,
            @RequestParam(required = false) String revisionNote) throws IOException {
        return paperService.uploadVersion(paperId, author(), file.getBytes(), revisionNote);
    }

    @GetMapping("/{paperId}/versions/{versionNo}/file")
    public ResponseEntity<byte[]> downloadVersion(
            @PathVariable int paperId,
            @PathVariable int versionNo) {
        var session = access.requireSession();
        var user = session.user();
        if (user == null) {
            throw new PaperException(HttpStatus.FORBIDDEN, "Access denied.");
        }
        boolean isAdmin = session.accountType() == AccountType.admin && user.is_admin();
        byte[] pdf = paperService.getVersionFile(paperId, versionNo, user.user_id(), isAdmin);
        return ResponseEntity.ok()
                .contentType(MediaType.APPLICATION_PDF)
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        "attachment; filename=\"paper-" + paperId + "-v" + versionNo + ".pdf\"")
                .body(pdf);
    }

    @GetMapping("/{paperId}/reviews")
    public AuthorReviewsResponse getVisibleReviews(
            @PathVariable int paperId) {
        return paperService.getVisibleReviews(paperId, author());
    }

    private int author() {
        return access.requireRole(Role.Author);
    }

    /** Any academic user; the service checks that they are an author, the decision chair or a reviewer. */
    private int academicUser() {
        var user = access.requireSession().user();
        if (user == null) {
            throw new PaperException(HttpStatus.FORBIDDEN, "Access denied.");
        }
        return user.user_id();
    }
}
