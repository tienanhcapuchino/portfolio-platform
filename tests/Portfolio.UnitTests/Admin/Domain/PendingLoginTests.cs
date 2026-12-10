using Portfolio.Domain.Admin;

namespace Portfolio.UnitTests.Admin.Domain;

[Trait("Unit", "u2-two-factor")]
public sealed class PendingLoginTests
{
    private static readonly DateTimeOffset Start = new(2026, 12, 9, 9, 0, 0, TimeSpan.Zero);

    private static PendingLogin NewTicket(PendingPurpose purpose) =>
        PendingLogin.Start(Guid.CreateVersion7(), "ab12", purpose, Start);

    [Fact]
    public void A_verify_ticket_ends_after_five_minutes_and_a_setup_ticket_after_fifteen()
    {
        Assert.Equal(Start.AddMinutes(5), NewTicket(PendingPurpose.Verify).ExpiresAt);
        Assert.Equal(Start.AddMinutes(15), NewTicket(PendingPurpose.Setup).ExpiresAt);
    }

    [Fact]
    public void A_ticket_is_valid_only_before_its_end_and_for_its_purpose()
    {
        var ticket = NewTicket(PendingPurpose.Verify);

        Assert.True(ticket.IsValid(Start.AddMinutes(5).AddTicks(-1), PendingPurpose.Verify));
        Assert.False(ticket.IsValid(Start.AddMinutes(5), PendingPurpose.Verify));
        Assert.False(ticket.IsValid(Start, PendingPurpose.Setup));
    }

    [Fact]
    public void A_ticket_needs_a_token_hash()
    {
        Assert.Throws<ArgumentException>(() => PendingLogin.Start(Guid.CreateVersion7(), "", PendingPurpose.Verify, Start));
    }

    [Fact]
    public void A_setup_goes_from_started_to_confirmed_and_a_new_start_forgets_the_confirmation()
    {
        var ticket = NewTicket(PendingPurpose.Setup);
        Assert.False(ticket.IsConfirmed);

        ticket.StartSetup("v1.key");
        ticket.Confirm("[\"h\"]", 42);
        Assert.True(ticket.IsConfirmed);
        Assert.Equal(42, ticket.ConfirmedStep);

        ticket.StartSetup("v1.other");
        Assert.False(ticket.IsConfirmed);
        Assert.Null(ticket.PendingRecoveryCodeHashes);
        Assert.Null(ticket.ConfirmedStep);
    }

    [Fact]
    public void A_setup_cannot_be_confirmed_before_it_starts_or_twice()
    {
        var ticket = NewTicket(PendingPurpose.Setup);
        Assert.Throws<InvalidOperationException>(() => ticket.Confirm("[]", 1));

        ticket.StartSetup("v1.key");
        ticket.Confirm("[]", 1);
        Assert.Throws<InvalidOperationException>(() => ticket.Confirm("[]", 2));
    }

    [Fact]
    public void A_verify_ticket_cannot_start_a_setup()
    {
        Assert.Throws<InvalidOperationException>(() => NewTicket(PendingPurpose.Verify).StartSetup("v1.key"));
    }

    [Fact]
    public void A_session_remembers_whether_a_recovery_code_opened_it()
    {
        var normal = AdminSession.Start(Guid.CreateVersion7(), "ab12", Start);
        var recovered = AdminSession.Start(Guid.CreateVersion7(), "cd34", Start, usedRecoveryCode: true);

        Assert.False(normal.UsedRecoveryCode);
        Assert.True(recovered.UsedRecoveryCode);
    }

    [Fact]
    public void The_credential_and_the_recovery_code_need_their_secret_values()
    {
        Assert.Throws<ArgumentException>(() => TotpCredential.Create(Guid.CreateVersion7(), "", Start, 1));
        Assert.Throws<ArgumentException>(() => RecoveryCode.Create(Guid.CreateVersion7(), ""));

        var credential = TotpCredential.Create(Guid.CreateVersion7(), "v1.x", Start, 7);
        var code = RecoveryCode.Create(credential.AccountId, "abcd");
        Assert.Equal(7, credential.LastUsedStep);
        Assert.Null(code.UsedAt);
    }
}
