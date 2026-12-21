package com.convene.sponsorship;

import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import java.util.Map;

@Order(Ordered.HIGHEST_PRECEDENCE)
@RestControllerAdvice(basePackages = "com.convene.sponsorship")
public class SponsorshipExceptionHandler {

    @ExceptionHandler(SponsorshipException.class)
    public ResponseEntity<Map<String, String>> handleSponsorshipException(SponsorshipException ex) {
        return ResponseEntity.status(ex.getStatus())
                .body(Map.of(
                        "error", ex.getStatus().name(),
                        "message", ex.getMessage()
                ));
    }

}