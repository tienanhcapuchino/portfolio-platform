using Portfolio.Application.Contact;
using Portfolio.Application.Errors;

namespace Portfolio.UnitTests.Contact;

[Trait("Unit", "u1-contact-api")]
public sealed class ContactRequestValidatorTests
{
    private static ContactSubmission Valid(
        string? name = "test-name-1",
        string? email = "visitor@example.test",
        string? body = "A message of enough length.",
        string? token = "test-token") =>
        new(name, email, body, token, null);

    private static IReadOnlyList<FieldError> ErrorsOf(ContactSubmission submission) =>
        ContactRequestValidator.Validate(submission).Errors;

    [Fact]
    public void A_valid_submission_is_trimmed_and_has_no_errors()
    {
        var result = ContactRequestValidator.Validate(Valid(name: "  test-name-1 ", email: " visitor@example.test", body: " A message of enough length. ", token: " tok "));

        Assert.True(result.IsValid);
        Assert.Empty(result.Errors);
        Assert.Equal(new ValidContactRequest("test-name-1", "visitor@example.test", "A message of enough length.", "tok"), result.Request);
    }

    [Fact]
    public void Every_error_of_a_request_comes_back_at_once()
    {
        var errors = ErrorsOf(new ContactSubmission(null, "no-at-sign", "short", "", null));

        Assert.Equal(
            [
                new FieldError("name", "required"),
                new FieldError("email", "invalid_format"),
                new FieldError("body", "too_short"),
                new FieldError("turnstileToken", "required"),
            ],
            errors);
    }

    [Theory]
    [InlineData("a@b.co", true)]
    [InlineData("a@b", false)]
    [InlineData("a b@c.co", false)]
    [InlineData("@c.co", false)]
    [InlineData("a@@c.co", false)]
    [InlineData("a@b@c.co", false)]
    [InlineData("a@c.", false)]
    [InlineData("a@.co", false)]
    [InlineData("a@c.co ", false)]
    [InlineData("a@b.c.o", true)]
    [InlineData("a@", false)]
    public void The_email_rule_gives_the_listed_answers(string email, bool valid)
    {
        Assert.Equal(valid, ContactEmailRule.IsValid(email));
    }

    [Fact]
    public void An_email_is_trimmed_before_it_is_checked()
    {
        Assert.Empty(ErrorsOf(Valid(email: "  a@b.co  ")));
        Assert.Equal([new FieldError("email", "invalid_format")], ErrorsOf(Valid(email: "a@b")));
        Assert.Equal([new FieldError("email", "required")], ErrorsOf(Valid(email: "   ")));
    }

    [Theory]
    [InlineData(1, true)]
    [InlineData(100, true)]
    [InlineData(101, false)]
    public void A_name_has_from_1_to_100_characters(int length, bool valid) =>
        Assert.Equal(valid, ErrorsOf(Valid(name: new string('n', length))).Count == 0);

    [Theory]
    [InlineData(9, false)]
    [InlineData(10, true)]
    [InlineData(5000, true)]
    [InlineData(5001, false)]
    public void A_body_has_from_10_to_5000_characters(int length, bool valid) =>
        Assert.Equal(valid, ErrorsOf(Valid(body: new string('b', length))).Count == 0);

    [Fact]
    public void The_email_length_limit_is_254_characters()
    {
        var local = new string('e', 242);
        Assert.Empty(ErrorsOf(Valid(email: local[1..] + "@example.test")));
        Assert.Equal([new FieldError("email", "too_long")], ErrorsOf(Valid(email: local + "@example.test")));
    }

    [Fact]
    public void The_token_may_have_2048_characters_and_not_2049()
    {
        Assert.Empty(ErrorsOf(Valid(token: new string('t', 2048))));
        Assert.Equal([new FieldError("turnstileToken", "too_long")], ErrorsOf(Valid(token: new string('t', 2049))));
    }

    [Fact]
    public void Vietnamese_text_with_marks_counts_code_points_in_both_forms()
    {
        // 100 letters in composed and in decomposed form: the decomposed form has twice the code points.
        var composed = new string('ệ', 100);
        var decomposed = string.Concat(Enumerable.Repeat("ệ", 100));
        Assert.Empty(ErrorsOf(Valid(name: composed)));
        Assert.True(decomposed.Length > 100);
        Assert.Equal([new FieldError("name", "too_long")], ErrorsOf(Valid(name: decomposed)));
    }

    [Fact]
    public void A_body_of_5000_vietnamese_characters_with_the_longest_token_is_valid()
    {
        var body = string.Concat(Enumerable.Repeat("Xin chào, tôi muốn liên hệ. ", 200))[..5000];

        Assert.Empty(ErrorsOf(Valid(body: body, token: new string('t', 2048))));
    }

    [Theory]
    [InlineData('\0')]
    [InlineData('\u0001')]
    [InlineData('\b')]
    [InlineData('\u001b')]
    [InlineData('\u007f')]
    [InlineData('\u009f')]
    public void A_control_character_inside_a_field_is_an_invalid_format(char control)
    {
        var errors = ErrorsOf(Valid(
            name: $"test{control}name",
            email: $"vis{control}itor@example.test",
            body: $"A message{control} of enough length."));

        Assert.Equal(
            [
                new FieldError("name", "invalid_format"),
                new FieldError("email", "invalid_format"),
                new FieldError("body", "invalid_format"),
            ],
            errors);
    }

    [Fact]
    public void A_nul_at_the_end_of_a_field_is_not_trimmed_away() =>
        Assert.Equal([new FieldError("body", "invalid_format")], ErrorsOf(Valid(body: "A message of enough length.\0")));

    [Fact]
    public void Line_breaks_and_tabs_stay_allowed_in_a_message()
    {
        var result = ContactRequestValidator.Validate(Valid(body: "First line.\r\nSecond\tline.\nThird."));

        Assert.True(result.IsValid);
        Assert.Equal("First line.\r\nSecond\tline.\nThird.", result.Request!.Body);
    }

    [Fact]
    public void An_emoji_counts_as_one_character()
    {
        Assert.Empty(ErrorsOf(Valid(name: string.Concat(Enumerable.Repeat("😀", 100)))));
        Assert.Single(ErrorsOf(Valid(name: string.Concat(Enumerable.Repeat("😀", 101)))));
    }
}
