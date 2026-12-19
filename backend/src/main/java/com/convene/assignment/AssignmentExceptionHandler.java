package com.convene.assignment;

import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import java.util.Map;

@Order(Ordered.HIGHEST_PRECEDENCE)
@RestControllerAdvice(basePackages = "com.convene.assignment")
public class AssignmentExceptionHandler {

    @ExceptionHandler(AssignmentException.class)
    public ResponseEntity<Map<String, String>> handleAssignmentException(AssignmentException ex) {
        return ResponseEntity.status(ex.getStatus())
                .body(Map.of(
                        "error", ex.getStatus().name(),
                        "message", ex.getMessage()
                ));
    }

}
