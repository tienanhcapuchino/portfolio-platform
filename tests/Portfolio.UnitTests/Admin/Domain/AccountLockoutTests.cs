using Portfolio.Domain.Admin;

namespace Portfolio.UnitTests.Admin.Domain;

[Trait("Unit", "u3-lockout-limits")]
public sealed class AccountLockoutTests
{
    private static readonly DateTimeOffset Now = new(2026, 12, 10, 8, 0, 0, TimeSpan.Zero);

    private static AdminAccount NewAccount() => AdminAccount.Create("owner@example.test", "v1.hash");

    [Fact]
    public void A_new_account_has_no_failed_attempts_and_is_not_locked()
    {
        var account = NewAccount();

        Assert.Equal(0, account.FailedAttempts);
        Assert.Null(account.LockedUntil);
        Assert.False(account.IsLocked(Now));
    }

    [Fact]
    public void The_counter_ceiling_is_twenty()
    {
        Assert.Equal(20, AdminAccount.MaxFailedAttemptsLimit);
    }

    [Fact]
    public void ClearLockout_on_an_account_that_is_not_locked_changes_nothing()
    {
        var account = NewAccount();

        account.ClearLockout();

        Assert.Equal(0, account.FailedAttempts);
        Assert.Null(account.LockedUntil);
    }

    [Theory]
    [InlineData(3600, true)]
    [InlineData(1, true)]
    [InlineData(0, false)]
    [InlineData(-1, false)]
    public void IsLocked_is_true_only_while_the_end_of_the_lockout_is_in_the_future(int secondsFromNow, bool expected)
    {
        var account = NewAccount();
        SetLockedUntil(account, Now.AddSeconds(secondsFromNow));

        Assert.Equal(expected, account.IsLocked(Now));
    }

    [Fact]
    public void Security_event_types_are_exactly_the_three_known_values()
    {
        Assert.Equal(["account_locked", "admin_seeded", "two_factor_reset"], SecurityEventTypes.All);
        Assert.All(SecurityEventTypes.All, type => Assert.True(SecurityEventTypes.IsKnown(type)));
        Assert.False(SecurityEventTypes.IsKnown("login_failed"));
        Assert.False(SecurityEventTypes.IsKnown(null));
    }

    [Fact]
    public void A_security_event_keeps_its_type_time_and_account_and_gets_a_version_7_id()
    {
        var accountId = Guid.CreateVersion7();

        var securityEvent = SecurityEvent.Create(SecurityEventTypes.AccountLocked, Now, accountId);

        Assert.Equal("account_locked", securityEvent.Type);
        Assert.Equal(Now, securityEvent.OccurredAt);
        Assert.Equal(accountId, securityEvent.AccountId);
        Assert.Equal(7, securityEvent.Id.Version);
    }

    [Fact]
    public void A_security_event_of_an_unknown_type_is_refused()
    {
        Assert.Throws<ArgumentException>(() => SecurityEvent.Create("free text", Now, Guid.CreateVersion7()));
    }

    // The property has no public setter (only the guard changes it, with SQL), so the test sets it by reflection.
    private static void SetLockedUntil(AdminAccount account, DateTimeOffset value) =>
        typeof(AdminAccount).GetProperty(nameof(AdminAccount.LockedUntil))!.SetValue(account, value);
}
