using Portfolio.Application.Errors;
using Portfolio.Domain.Contact;

namespace Portfolio.Application.Contact;

/// <summary>
/// What the visitor sent. Every field is nullable because the body may be JSON of the right kind with a field
/// missing or not a string; the validator reports that (BR1.3, BR4.1). <see cref="Website"/> is the honeypot.
/// </summary>
public sealed record ContactSubmission(string? Name, string? Email, string? Body, string? TurnstileToken, string? Website);

/// <summary>The trimmed values of a valid submission.</summary>
public sealed record ValidContactRequest(string Name, string Email, string Body, string TurnstileToken);

/// <summary>The result of the validation: either the trimmed values or every field error at once (BR4.1).</summary>
public sealed record ContactValidation(ValidContactRequest? Request, IReadOnlyList<FieldError> Errors)
{
    public bool IsValid => Request is not null;
}

/// <summary>
/// The field rules of the form (BR4.1): the values are trimmed, lengths count Unicode code points, and all the
/// errors of one request are reported together. The browser applies the same rules (Unit u3).
/// </summary>
public static class ContactRequestValidator
{
    public const string FieldName = "name";
    public const string FieldEmail = "email";
    public const string FieldBody = "body";
    public const string FieldTurnstileToken = "turnstileToken";

    public const string CodeRequired = "required";
    public const string CodeTooShort = "too_short";
    public const string CodeTooLong = "too_long";
    public const string CodeInvalidFormat = "invalid_format";

    /// <summary>The longest Turnstile token the form accepts, as the admin login does.</summary>
    public const int TurnstileTokenMaxLength = 2048;

    public static ContactValidation Validate(ContactSubmission submission)
    {
        ArgumentNullException.ThrowIfNull(submission);

        var errors = new List<FieldError>();
        var name = submission.Name?.Trim();
        var email = submission.Email?.Trim();
        var body = submission.Body?.Trim();
        var token = submission.TurnstileToken?.Trim();

        if (CheckLength(errors, FieldName, name, 1, ContactMessage.NameMaxLength) && HasForbiddenControl(name!))
        {
            errors.Add(new FieldError(FieldName, CodeInvalidFormat));
        }

        if (CheckLength(errors, FieldEmail, email, 1, ContactMessage.EmailMaxLength)
            && (HasForbiddenControl(email!) || !ContactEmailRule.IsValid(email)))
        {
            errors.Add(new FieldError(FieldEmail, CodeInvalidFormat));
        }

        if (CheckLength(errors, FieldBody, body, ContactMessage.BodyMinLength, ContactMessage.BodyMaxLength) && HasForbiddenControl(body!))
        {
            errors.Add(new FieldError(FieldBody, CodeInvalidFormat));
        }

        CheckLength(errors, FieldTurnstileToken, token, 1, TurnstileTokenMaxLength);

        return errors.Count > 0
            ? new ContactValidation(null, errors)
            : new ContactValidation(new ValidContactRequest(name!, email!, body!, token!), errors);
    }

    /// <summary>
    /// Control characters other than a line break and a tab. PostgreSQL cannot store a NUL at all, and none of
    /// the others is something a person types in a form.
    /// </summary>
    private static bool HasForbiddenControl(string value) =>
        value.Any(character => char.IsControl(character) && character is not ('\n' or '\r' or '\t'));

    /// <summary>Adds the error of a field that is missing, too short or too long; true when the length is right.</summary>
    private static bool CheckLength(List<FieldError> errors, string field, string? value, int min, int max)
    {
        if (string.IsNullOrEmpty(value))
        {
            errors.Add(new FieldError(field, CodeRequired));
            return false;
        }

        var length = ContactMessage.LengthOf(value);
        if (length < min)
        {
            errors.Add(new FieldError(field, CodeTooShort));
            return false;
        }

        if (length > max)
        {
            errors.Add(new FieldError(field, CodeTooLong));
            return false;
        }

        return true;
    }
}

/// <summary>
/// The email rule of the form (BR4.2), the same in the browser and in the API: exactly one <c>@</c>, text on
/// both sides, a dot in the domain that is not its first or last character, and no blank anywhere.
/// </summary>
public static class ContactEmailRule
{
    public static bool IsValid(string? email)
    {
        if (string.IsNullOrEmpty(email) || email.Any(char.IsWhiteSpace))
        {
            return false;
        }

        var at = email.IndexOf('@', StringComparison.Ordinal);
        if (at <= 0 || at != email.LastIndexOf('@') || at == email.Length - 1)
        {
            return false;
        }

        var domain = email[(at + 1)..];
        return domain.Contains('.', StringComparison.Ordinal)
            && !domain.StartsWith('.')
            && !domain.EndsWith('.');
    }
}
