package com.stacknote.common.exception;

import java.net.URI;
import java.util.Locale;

import org.springframework.http.HttpStatusCode;
import org.springframework.http.ProblemDetail;

public final class ProblemDetailFactory {

    private static final String TYPE_PREFIX =
            "urn:stacknote:problem:";

    private ProblemDetailFactory() {
    }

    public static ProblemDetail create(
            ErrorCode errorCode,
            String detail
    ) {
        return create(
                errorCode.getStatus(),
                errorCode.name(),
                detail
        );
    }

    public static ProblemDetail create(
            HttpStatusCode status,
            String code,
            String detail
    ) {
        ProblemDetail problem =
                ProblemDetail.forStatusAndDetail(
                        status,
                        detail
                );

        problem.setType(
                URI.create(
                        TYPE_PREFIX
                                + code.toLowerCase(Locale.ROOT)
                                      .replace('_', '-')
                )
        );

        problem.setProperty("code", code);

        return problem;
    }
}
