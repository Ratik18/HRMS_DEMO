package com.example.leave.exception;

import org.springframework.http.HttpStatus;

public class LeaveException extends RuntimeException {

    private final HttpStatus status;

    public LeaveException(String message) {
        this(message, HttpStatus.BAD_REQUEST);
    }

    public LeaveException(String message, HttpStatus status) {
        super(message);
        this.status = status;
    }

    public HttpStatus getStatus() {
        return status;
    }
}