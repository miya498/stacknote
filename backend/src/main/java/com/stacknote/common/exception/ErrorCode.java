package com.stacknote.common.exception;
import org.springframework.http.HttpStatus;

public enum ErrorCode {

    BAD_REQUEST(
            HttpStatus.BAD_REQUEST,
            "リクエストが不正です"
    ),

    VALIDATION_ERROR(
            HttpStatus.BAD_REQUEST,
            "入力内容に誤りがあります"
    ),

    UNAUTHENTICATED(
            HttpStatus.UNAUTHORIZED,
            "認証が必要です"
    ),

    ACCESS_DENIED(
            HttpStatus.FORBIDDEN,
            "アクセス権限がありません"
    ),

    CSRF_INVALID(
            HttpStatus.FORBIDDEN,
            "CSRFトークンが無効です"
    ),

    NOT_FOUND(
            HttpStatus.NOT_FOUND,
            "対象のリソースが見つかりません"
    ),

    METHOD_NOT_ALLOWED(
            HttpStatus.METHOD_NOT_ALLOWED,
            "許可されていないHTTPメソッドです"
    ),

    CONFLICT(
            HttpStatus.CONFLICT,
            "データの競合が発生しました"
    ),

    UNSUPPORTED_MEDIA_TYPE(
            HttpStatus.UNSUPPORTED_MEDIA_TYPE,
            "サポートされていないデータ形式です"
    ),

    INTERNAL_ERROR(
            HttpStatus.INTERNAL_SERVER_ERROR,
            "サーバーエラーが発生しました"
    );

    private final HttpStatus status;
    private final String message;

    ErrorCode(HttpStatus status, String message) {
        this.status = status;
        this.message = message;
    }

    public HttpStatus getStatus() {
        return status;
    }

    public String getMessage() {
        return message;
    }
}