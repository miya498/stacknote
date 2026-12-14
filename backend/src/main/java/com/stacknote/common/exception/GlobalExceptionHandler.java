package com.stacknote.common.exception;
import java.util.List;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.context.request.WebRequest;
import org.springframework.web.servlet.mvc.method.annotation.ResponseEntityExceptionHandler;

@RestControllerAdvice
public class GlobalExceptionHandler
        extends ResponseEntityExceptionHandler {

    private static final Logger log =
            LoggerFactory.getLogger(
                    GlobalExceptionHandler.class
            );

    @ExceptionHandler(BusinessException.class)
    public ProblemDetail handleBusinessException(
            BusinessException ex
    ) {
        return ProblemDetailFactory.create(
                ex.getErrorCode(),
                ex.getMessage()
        );
    }

    @Override
    protected ResponseEntity<Object>
            handleMethodArgumentNotValid(
                    MethodArgumentNotValidException ex,
                    HttpHeaders headers,
                    HttpStatusCode status,
                    WebRequest request
            ) {

        List<ApiFieldError> errors =
                ex.getBindingResult()
                        .getFieldErrors()
                        .stream()
                        .map(error -> new ApiFieldError(
                                error.getField(),
                                "入力値が不正です"
                        ))
                        .toList();

        ProblemDetail problem =
                ProblemDetailFactory.create(
                        ErrorCode.VALIDATION_ERROR,
                        ErrorCode.VALIDATION_ERROR.getMessage()
                );

        problem.setProperty("errors", errors);

        return handleExceptionInternal(
                ex,
                problem,
                headers,
                status,
                request
        );
    }

    @Override
    protected ResponseEntity<Object> handleExceptionInternal(
            Exception ex,
            Object body,
            HttpHeaders headers,
            HttpStatusCode status,
            WebRequest request
    ) {
        if (status.is5xxServerError()) {
            log.error("Unexpected MVC exception", ex);
        }

        if (body instanceof ProblemDetail problem
                && problem.getProperties() != null
                && problem.getProperties().containsKey("code")) {

            return super.handleExceptionInternal(
                    ex, problem, headers, status, request
            );
        }

        String code = switch (status.value()) {
            case 400 -> "BAD_REQUEST";
            case 401 -> "UNAUTHENTICATED";
            case 403 -> "ACCESS_DENIED";
            case 404 -> "NOT_FOUND";
            case 405 -> "METHOD_NOT_ALLOWED";
            case 409 -> "CONFLICT";
            case 415 -> "UNSUPPORTED_MEDIA_TYPE";
            default -> status.is5xxServerError()
                    ? "INTERNAL_ERROR"
                    : "HTTP_ERROR";
        };

        String detail = status.is5xxServerError()
                ? "サーバーエラーが発生しました"
                : "リクエストを処理できませんでした";

        ProblemDetail problem =
                ProblemDetailFactory.create(
                        status, code, detail
                );

        return super.handleExceptionInternal(
                ex, problem, headers, status, request
        );
    }

    @ExceptionHandler(Exception.class)
    public ProblemDetail handleUnexpectedException(
            Exception ex
    ) throws Exception {

        if (ex instanceof
                org.springframework.web.ErrorResponse) {
            throw ex;
        }

        log.error("Unexpected application exception", ex);

        return ProblemDetailFactory.create(
                ErrorCode.INTERNAL_ERROR,
                ErrorCode.INTERNAL_ERROR.getMessage()
        );
    }
}
