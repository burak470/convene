package com.convene.paper;

import org.springframework.http.HttpStatus;

public class PaperException extends RuntimeException {

    private final HttpStatus status;

    public PaperException(HttpStatus status, String message) {
        super(message);
        this.status = status;
    }

    public HttpStatus getStatus() {
        return status;
    }
}
