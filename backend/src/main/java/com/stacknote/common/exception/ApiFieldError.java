package com.stacknote.common.exception;

public record ApiFieldError(
        String field,
        String message
) {
}