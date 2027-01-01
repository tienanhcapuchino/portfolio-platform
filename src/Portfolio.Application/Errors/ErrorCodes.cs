namespace Portfolio.Application.Errors;

/// <summary>
/// Stable error codes of contract C10. Adding a code is an additive change; clients treat an
/// unknown code as a generic error.
/// </summary>
public static class ErrorCodes
{
    public const string ValidationFailed = "validation_failed";
    public const string InvalidCredentials = "invalid_credentials";
    public const string AccountLocked = "account_locked";
    public const string InvalidCode = "invalid_code";
    public const string SessionExpired = "session_expired";
    public const string SlugTaken = "slug_taken";
    public const string VersionConflict = "version_conflict";
    public const string MediaInUse = "media_in_use";
    public const string UnsupportedMediaType = "unsupported_media_type";
    public const string FileTooLarge = "file_too_large";
    public const string TurnstileFailed = "turnstile_failed";
    public const string RateLimited = "rate_limited";
    public const string CvUnavailable = "cv_unavailable";
    public const string ChecklistIncomplete = "checklist_incomplete";
    public const string NotFound = "not_found";
    public const string InternalError = "internal_error";

    // Added by U1 for errors the framework itself produces.
    public const string BadRequest = "bad_request";
    public const string Unauthenticated = "unauthenticated";
    public const string Forbidden = "forbidden";
    public const string MethodNotAllowed = "method_not_allowed";
    public const string RequestTooLarge = "request_too_large";

    // Added by the contact form (u1-contact-api): no trusted address, the bot check could not be made, the message could not be stored.
    public const string UntrustedClient = "untrusted_client";
    public const string VerificationUnavailable = "verification_unavailable";
    public const string StorageUnavailable = "storage_unavailable";

    // Added by the media library (u5-media): an image too big to decode, a project in the trash, the 2 GB ceiling.
    public const string ImageTooLargeToProcess = "image_too_large_to_process";
    public const string ProjectDeleted = "project_deleted";

    // Added by the content screens (u6-admin-content): restore or erase of a project that is not in the trash.
    public const string ProjectNotDeleted = "project_not_deleted";
    public const string StorageQuotaExceeded = "storage_quota_exceeded";

    // Added by U12: a preview found the one PDF renderer busy.
    public const string CvRendererBusy = "cv_renderer_busy";

    public static IReadOnlyList<string> All { get; } =
    [
        ValidationFailed, InvalidCredentials, AccountLocked, InvalidCode, SessionExpired, SlugTaken,
        VersionConflict, MediaInUse, UnsupportedMediaType, FileTooLarge, TurnstileFailed, RateLimited,
        CvUnavailable, ChecklistIncomplete, NotFound, InternalError, BadRequest, Unauthenticated,
        Forbidden, MethodNotAllowed, RequestTooLarge, UntrustedClient, VerificationUnavailable, StorageUnavailable,
        ImageTooLargeToProcess, ProjectDeleted, StorageQuotaExceeded, ProjectNotDeleted, CvRendererBusy,
    ];
}
