using Portfolio.Application.Admin;
using Portfolio.Application.Admin.Identity;

namespace Portfolio.UnitTests.Admin.Application;

[Trait("Unit", "u1-password-login")]
public sealed class PasswordHasherTests
{
    // The smallest valid number of rounds keeps the tests quick; the real hash still has the floor.
    private static readonly PasswordHasher Hasher = new(AdminAuthSettings.MinPasswordIterations);

    private const string FakePassword = "not-a-real-password-1";

    [Fact]
    public void A_hash_describes_itself_and_never_contains_the_password()
    {
        var hash = Hasher.Hash(FakePassword);

        var parts = hash.Split('.');
        Assert.Equal(4, parts.Length);
        Assert.Equal("v1", parts[0]);
        Assert.Equal("210000", parts[1]);
        Assert.Equal(16, Convert.FromBase64String(parts[2]).Length);
        Assert.Equal(64, Convert.FromBase64String(parts[3]).Length);
        Assert.DoesNotContain(FakePassword, hash);
    }

    [Fact]
    public void The_right_password_matches_and_a_wrong_one_does_not()
    {
        var hash = Hasher.Hash(FakePassword);

        Assert.Equal(PasswordCheck.Match, Hasher.Verify(FakePassword, hash));
        Assert.Equal(PasswordCheck.Mismatch, Hasher.Verify(FakePassword + "x", hash));
        Assert.Equal(PasswordCheck.Mismatch, Hasher.Verify(string.Empty, hash));
    }

    [Fact]
    public void The_same_password_gives_a_different_hash_every_time()
    {
        Assert.NotEqual(Hasher.Hash(FakePassword), Hasher.Hash(FakePassword));
    }

    [Fact]
    public void A_password_is_hashed_as_it_is_without_trimming_or_normalizing()
    {
        var hash = Hasher.Hash("  spaced é  ");

        Assert.Equal(PasswordCheck.Match, Hasher.Verify("  spaced é  ", hash));
        Assert.Equal(PasswordCheck.Mismatch, Hasher.Verify("spaced é", hash));
    }

    [Fact]
    public void A_hash_made_with_other_rounds_is_checked_with_the_rounds_it_carries()
    {
        var stronger = new PasswordHasher(AdminAuthSettings.MinPasswordIterations + 1_000).Hash(FakePassword);

        Assert.Equal(PasswordCheck.Match, Hasher.Verify(FakePassword, stronger));
    }

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("plain-text-password")]
    [InlineData("v2.210000.AAAAAAAAAAAAAAAAAAAAAA==.AAAA")]
    [InlineData("v1.209999.AAAAAAAAAAAAAAAAAAAAAA==.AAAA")]
    [InlineData("v1.5000001.AAAAAAAAAAAAAAAAAAAAAA==.AAAA")]
    [InlineData("v1.notanumber.AAAAAAAAAAAAAAAAAAAAAA==.AAAA")]
    [InlineData("v1.210000.not*base64.AAAA")]
    [InlineData("v1.210000.AAAAAAAAAAAAAAAAAAAAAA==.AAAA")]
    [InlineData("v1.210000.AAAAAAAAAAAAAAAAAAAAAA==.AAAA.extra")]
    public void A_stored_text_that_is_not_a_valid_hash_is_malformed(string? stored)
    {
        Assert.Equal(PasswordCheck.Malformed, Hasher.Verify(FakePassword, stored));
    }

    [Theory]
    [InlineData(209_999)]
    [InlineData(5_000_001)]
    [InlineData(0)]
    [InlineData(-1)]
    public void Rounds_outside_the_range_are_refused(int iterations)
    {
        Assert.Throws<ArgumentOutOfRangeException>(() => new PasswordHasher(iterations));
    }

    [Fact]
    public void The_boundary_rounds_are_accepted()
    {
        Assert.NotNull(new PasswordHasher(AdminAuthSettings.MinPasswordIterations));
        Assert.NotNull(new PasswordHasher(AdminAuthSettings.MaxPasswordIterations));
    }

    [Fact]
    public void The_dummy_work_takes_about_as_long_as_a_real_check()
    {
        var hash = Hasher.Hash(FakePassword);
        _ = Hasher.Verify(FakePassword, hash);

        var real = System.Diagnostics.Stopwatch.StartNew();
        _ = Hasher.Verify(FakePassword, hash);
        real.Stop();

        var dummy = System.Diagnostics.Stopwatch.StartNew();
        Hasher.SpendVerificationTime(FakePassword);
        dummy.Stop();

        // Both run the same derivation; allow generous scheduler noise.
        Assert.InRange(dummy.Elapsed.TotalMilliseconds, real.Elapsed.TotalMilliseconds / 4, real.Elapsed.TotalMilliseconds * 4);
    }
}
