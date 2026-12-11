using Microsoft.Extensions.Time.Testing;
using Portfolio.Application.Admin;
using Portfolio.Application.Contact;
using Portfolio.Application.Errors;

namespace Portfolio.UnitTests.Contact;

[Trait("Unit", "u1-contact-api")]
public sealed class ContactSubmissionServiceTests
{
    private static readonly DateTimeOffset Start = new(2026, 12, 11, 9, 0, 0, TimeSpan.Zero);
    private static readonly ContactClient Client = new("203.0.113.9", "203.0.113.9");

    private readonly FakeTimeProvider _clock = new(Start);
    private readonly FakeContactStore _store = new();
    private readonly FakeContactVerifier _verifier = new();
    private readonly ContactRateLimiter _limiter;
    private readonly ContactTurnstileGate _gate = new(10);

    public ContactSubmissionServiceTests() => _limiter = new ContactRateLimiter(3, TimeSpan.FromHours(1), 100_000, _clock);

    private ContactSubmissionService Create(ContactTurnstileGate? gate = null, ContactSettings? settings = null) =>
        new(_limiter, gate ?? _gate, _verifier, _store, settings ?? ContactSettings.Disabled, _clock);

    private static ContactSubmission Valid(string? website = null) =>
        new("test-name-1", "visitor@example.test", "A message of enough length.", "test-token", website);

    private static ContactSubmission Invalid(string? website = null) =>
        new("", "not-an-email", "short", "", website);

    [Fact]
    public async Task A_valid_submission_is_stored_with_a_hash_and_no_address()
    {
        var result = await Create().SubmitAsync(Valid(), Client, CancellationToken.None);

        Assert.Equal(ContactResultKind.Stored, result.Kind);
        Assert.Equal("stored", result.Outcome);
        var message = Assert.Single(_store.Added);
        Assert.Equal("test-name-1", message.Name);
        Assert.Equal(Start, message.ReceivedAt);
        Assert.Equal(Portfolio.Application.Contact.IpHasher.Compute(message.IpSalt, "203.0.113.9"), message.IpHash);
        Assert.DoesNotContain("203.0.113.9", message.IpHash, StringComparison.Ordinal);
        Assert.Equal("test-token", Assert.Single(_verifier.Calls).Token);
    }

    [Fact]
    public async Task The_address_is_never_sent_to_the_bot_check()
    {
        await Create().SubmitAsync(Valid(), Client, CancellationToken.None);

        Assert.Null(Assert.Single(_verifier.Calls).RemoteIp);
    }

    [Fact]
    public async Task The_bot_check_is_asked_to_compare_the_host_name_of_the_form()
    {
        var settings = ContactSettings.Disabled with { ExpectedHostname = "public.example.test" };

        await Create(settings: settings).SubmitAsync(Valid(), Client, CancellationToken.None);

        Assert.Equal("public.example.test", _verifier.ExpectedHostname);
    }

    [Fact]
    public async Task The_fourth_request_of_an_address_is_refused_with_the_time_left_before_anything_else()
    {
        var service = Create();
        for (var index = 0; index < 3; index++)
        {
            await service.SubmitAsync(Valid(), Client, CancellationToken.None);
        }

        _clock.Advance(TimeSpan.FromMinutes(20));
        // Even an invalid submission, or one with the honeypot filled, gets the 429 first (BR2.4).
        var invalid = await service.SubmitAsync(Invalid(), Client, CancellationToken.None);
        var honeypot = await service.SubmitAsync(Valid("http://spam.test"), Client, CancellationToken.None);

        Assert.Equal(ContactResultKind.RateLimited, invalid.Kind);
        Assert.Equal(40 * 60, invalid.RetryAfterSeconds);
        Assert.Equal(ContactResultKind.RateLimited, honeypot.Kind);
        Assert.Equal(3, _store.Added.Count);
    }

    [Fact]
    public async Task The_honeypot_is_checked_before_the_field_rules_and_keeps_and_calls_nothing()
    {
        var result = await Create().SubmitAsync(Invalid(website: "http://spam.test"), Client, CancellationToken.None);

        Assert.Equal(ContactResultKind.Honeypot, result.Kind);
        Assert.Equal("honeypot", result.Outcome);
        Assert.Empty(_store.Added);
        Assert.Empty(_verifier.Calls);
    }

    [Fact]
    public async Task A_honeypot_of_only_blanks_is_not_a_honeypot()
    {
        var result = await Create().SubmitAsync(Valid("   "), Client, CancellationToken.None);

        Assert.Equal(ContactResultKind.Stored, result.Kind);
    }

    [Fact]
    public async Task A_honeypot_request_still_uses_up_one_of_the_three_requests()
    {
        var service = Create();
        await service.SubmitAsync(Valid("x"), Client, CancellationToken.None);
        await service.SubmitAsync(Valid("x"), Client, CancellationToken.None);
        await service.SubmitAsync(Valid("x"), Client, CancellationToken.None);

        var fourth = await service.SubmitAsync(Valid(), Client, CancellationToken.None);

        Assert.Equal(ContactResultKind.RateLimited, fourth.Kind);
    }

    [Fact]
    public async Task Invalid_fields_are_reported_together_and_the_bot_check_is_not_called()
    {
        var result = await Create().SubmitAsync(Invalid(), Client, CancellationToken.None);

        Assert.Equal(ContactResultKind.ValidationFailed, result.Kind);
        Assert.Equal("validation_failed", result.Outcome);
        Assert.Equal(["name", "email", "body", "turnstileToken"], result.Errors!.Select(error => error.Field));
        Assert.Empty(_verifier.Calls);
        Assert.Empty(_store.Added);
    }

    [Fact]
    public async Task A_rejected_token_is_turnstile_rejected_and_nothing_is_stored()
    {
        _verifier.Next = TurnstileResult.Rejected;

        var result = await Create().SubmitAsync(Valid(), Client, CancellationToken.None);

        Assert.Equal(ContactResultKind.TurnstileRejected, result.Kind);
        Assert.Equal("turnstile_rejected", result.Outcome);
        Assert.Empty(_store.Added);
    }

    [Fact]
    public async Task An_unavailable_bot_check_is_turnstile_unavailable_and_the_request_stays_counted()
    {
        _verifier.Next = TurnstileResult.Unavailable;
        var service = Create();

        var result = await service.SubmitAsync(Valid(), Client, CancellationToken.None);
        await service.SubmitAsync(Valid(), Client, CancellationToken.None);
        await service.SubmitAsync(Valid(), Client, CancellationToken.None);
        var fourth = await service.SubmitAsync(Valid(), Client, CancellationToken.None);

        Assert.Equal(ContactResultKind.TurnstileUnavailable, result.Kind);
        Assert.Equal("turnstile_unavailable", result.Outcome);
        Assert.Equal(ContactResultKind.RateLimited, fourth.Kind);
        Assert.Empty(_store.Added);
    }

    [Fact]
    public async Task A_full_verifier_gives_the_counted_request_back()
    {
        _verifier.Next = TurnstileResult.Capacity;
        var service = Create();
        for (var index = 0; index < 10; index++)
        {
            var result = await service.SubmitAsync(Valid(), Client, CancellationToken.None);
            Assert.Equal(ContactResultKind.TurnstileCapacity, result.Kind);
        }

        _verifier.Next = TurnstileResult.Passed;
        // Ten refused requests used none of the three: three valid ones still pass.
        for (var index = 0; index < 3; index++)
        {
            Assert.Equal(ContactResultKind.Stored, (await service.SubmitAsync(Valid(), Client, CancellationToken.None)).Kind);
        }

        Assert.Equal(ContactResultKind.RateLimited, (await service.SubmitAsync(Valid(), Client, CancellationToken.None)).Kind);
    }

    [Fact]
    public async Task A_full_gate_of_the_form_is_capacity_without_calling_the_verifier_and_gives_the_request_back()
    {
        using var smallGate = new ContactTurnstileGate(1);
        var release = new TaskCompletionSource();
        _verifier.Hold = release.Task;
        var service = Create(smallGate);
        var holding = service.SubmitAsync(Valid(), new ContactClient("198.51.100.1", "198.51.100.1"), CancellationToken.None);
        await WaitForCallsAsync(1);

        var refused = await service.SubmitAsync(Valid(), Client, CancellationToken.None);

        Assert.Equal(ContactResultKind.TurnstileCapacity, refused.Kind);
        Assert.Single(_verifier.Calls);
        release.SetResult();
        Assert.Equal(ContactResultKind.Stored, (await holding).Kind);
        // The refused request was given back, and the place of the gate came back after the holder finished.
        for (var index = 0; index < 3; index++)
        {
            Assert.Equal(ContactResultKind.Stored, (await service.SubmitAsync(Valid(), Client, CancellationToken.None)).Kind);
        }
    }

    [Fact]
    public async Task A_failed_storage_is_storage_unavailable_and_the_gate_place_is_back()
    {
        _store.AddFailure = new ContactStorageException();
        var service = Create();

        var result = await service.SubmitAsync(Valid(), Client, CancellationToken.None);

        Assert.Equal(ContactResultKind.StorageUnavailable, result.Kind);
        Assert.Equal("storage_unavailable", result.Outcome);
        Assert.Empty(_store.Added);
        // All ten places of the gate can be taken at once: none was left behind.
        var leases = Enumerable.Range(0, 10).Select(_ => _gate.TryEnter()).ToList();
        Assert.All(leases, Assert.NotNull);
        foreach (var lease in leases)
        {
            lease!.Dispose();
        }
    }

    [Fact]
    public async Task The_verifier_place_comes_back_when_the_bot_check_throws()
    {
        using var smallGate = new ContactTurnstileGate(1);
        _verifier.Hold = Task.FromException(new InvalidOperationException("boom"));
        var service = Create(smallGate);

        await Assert.ThrowsAsync<InvalidOperationException>(() => service.SubmitAsync(Valid(), Client, CancellationToken.None));

        using var lease = smallGate.TryEnter();
        Assert.NotNull(lease);
    }

    [Fact]
    public void Every_result_kind_has_its_own_fixed_outcome_word()
    {
        var words = Enum.GetValues<ContactResultKind>().Select(kind => new ContactResult(kind).Outcome).ToList();

        Assert.Equal(words.Count, words.Distinct().Count());
        Assert.All(words, word => Assert.Matches("^[a-z_]+$", word));
    }

    [Fact]
    public void The_new_error_codes_of_the_unit_are_in_the_list_of_all_codes()
    {
        Assert.Contains(ErrorCodes.UntrustedClient, ErrorCodes.All);
        Assert.Contains(ErrorCodes.VerificationUnavailable, ErrorCodes.All);
        Assert.Contains(ErrorCodes.StorageUnavailable, ErrorCodes.All);
        Assert.Equal(ErrorCodes.All.Count, ErrorCodes.All.Distinct().Count());
    }

    private async Task WaitForCallsAsync(int count)
    {
        var deadline = DateTime.UtcNow.AddSeconds(10);
        while (_verifier.Calls.Count < count)
        {
            Assert.True(DateTime.UtcNow < deadline, "The verifier did not get the call.");
            await Task.Delay(5);
        }
    }
}
