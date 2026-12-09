using Portfolio.Domain.Admin;

namespace Portfolio.UnitTests.Admin.Domain;

[Trait("Unit", "u1-password-login")]
public sealed class AdminSessionTests
{
    private static readonly DateTimeOffset Start = new(2026, 12, 9, 9, 0, 0, TimeSpan.Zero);

    private static AdminSession NewSession() => AdminSession.Start(Guid.CreateVersion7(), "ab12", Start);

    [Fact]
    public void A_new_session_is_valid_and_ends_after_seven_days()
    {
        var session = NewSession();

        Assert.True(session.IsValid(Start));
        Assert.Equal(Start.AddDays(7), session.ExpiresAt);
        Assert.Equal(Start, session.LastSeenAt);
        Assert.Null(session.RevokedAt);
    }

    [Fact]
    public void A_session_is_not_valid_from_its_absolute_end_even_when_it_was_just_seen()
    {
        var session = NewSession();
        session.Touch(Start.AddDays(7).AddMinutes(-1));

        Assert.True(session.IsValid(Start.AddDays(7).AddSeconds(-1)));
        Assert.False(session.IsValid(Start.AddDays(7)));
    }

    [Fact]
    public void A_session_idle_for_eight_hours_is_not_valid()
    {
        var session = NewSession();

        Assert.True(session.IsValid(Start.AddHours(8).AddTicks(-1)));
        Assert.False(session.IsValid(Start.AddHours(8)));
    }

    [Fact]
    public void A_revoked_session_is_not_valid_and_keeps_its_first_revocation_instant()
    {
        var session = NewSession();

        session.Revoke(Start.AddMinutes(5));
        session.Revoke(Start.AddMinutes(9));

        Assert.False(session.IsValid(Start.AddMinutes(6)));
        Assert.Equal(Start.AddMinutes(5), session.RevokedAt);
    }

    [Fact]
    public void The_last_seen_time_is_written_only_when_a_minute_has_passed()
    {
        var session = NewSession();

        Assert.False(session.Touch(Start.AddSeconds(59)));
        Assert.Equal(Start, session.LastSeenAt);

        Assert.True(session.Touch(Start.AddMinutes(1)));
        Assert.Equal(Start.AddMinutes(1), session.LastSeenAt);
        Assert.Equal(Start.AddDays(7), session.ExpiresAt);
    }

    [Fact]
    public void A_clock_that_jumped_back_does_not_end_the_session()
    {
        var session = NewSession();

        Assert.True(session.IsValid(Start.AddHours(-3)));
    }

    [Theory]
    [InlineData(0, false)]
    [InlineData(7 * 24 * 60, true)]
    [InlineData(8 * 60, true)]
    public void A_session_that_is_over_or_idle_too_long_may_be_cleaned_up(int minutes, bool disposable)
    {
        var session = NewSession();

        Assert.Equal(disposable, session.IsDisposable(Start.AddMinutes(minutes)));
    }

    [Fact]
    public void A_revoked_session_may_be_cleaned_up_at_once()
    {
        var session = NewSession();
        session.Revoke(Start);

        Assert.True(session.IsDisposable(Start));
    }

    [Fact]
    public void A_session_without_a_token_hash_is_refused()
    {
        Assert.Throws<ArgumentException>(() => AdminSession.Start(Guid.CreateVersion7(), "", Start));
    }
}
