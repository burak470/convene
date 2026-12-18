package com.convene.sponsorship;

import org.springframework.http.HttpStatus;

public class SponsorshipException extends RuntimeException {

    private final HttpStatus status;

    public SponsorshipException(HttpStatus status, String message) {
        super(message);
        this.status = status;
    }

    public HttpStatus getStatus() {
        return status;
    }

}