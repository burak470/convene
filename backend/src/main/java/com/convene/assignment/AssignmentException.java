package com.convene.assignment;

import org.springframework.http.HttpStatus;

public class AssignmentException extends RuntimeException {

    private final HttpStatus status;

    public AssignmentException(HttpStatus status, String message) {
        super(message);
        this.status = status;
    }

    public HttpStatus getStatus() {
        return status;
    }

}
