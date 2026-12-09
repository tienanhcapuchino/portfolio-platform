using Portfolio.Application.Admin.Sessions;

namespace Portfolio.UnitTests.Admin.Application;

[Trait("Unit", "u1-password-login")]
public sealed class SessionTokenTests
{
    [Fact]
    public void A_token_is_32_random_bytes_in_url_safe_text()
    {
        var token = SessionToken.Generate();

        Assert.Equal(SessionToken.TextLength, token.Length);
        Assert.True(SessionToken.IsWellFormed(token));
        Assert.DoesNotContain('+', token);
        Assert.DoesNotContain('/', token);
        Assert.DoesNotContain('=', token);
    }

    [Fact]
    public void Two_hundred_tokens_are_all_different()
    {
        var tokens = Enumerable.Range(0, 200).Select(_ => SessionToken.Generate()).ToHashSet(StringComparer.Ordinal);

        Assert.Equal(200, tokens.Count);
    }

    [Fact]
    public void The_hash_is_stable_lower_case_hex_and_is_not_the_token()
    {
        var token = SessionToken.Generate();

        var hash = SessionToken.Hash(token);

        Assert.Equal(hash, SessionToken.Hash(token));
        Assert.Equal(64, hash.Length);
        Assert.Matches("^[0-9a-f]{64}$", hash);
        Assert.NotEqual(hash, SessionToken.Hash(SessionToken.Generate()));
        Assert.DoesNotContain(token, hash);
    }

    [Fact]
    public void The_hash_of_a_known_text_is_the_standard_sha256()
    {
        Assert.Equal(
            "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
            SessionToken.Hash("abc"));
    }

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("short")]
    [InlineData("AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA")]
    [InlineData("AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA!")]
    public void A_cookie_value_that_cannot_be_a_token_is_not_well_formed(string? value)
    {
        Assert.False(SessionToken.IsWellFormed(value));
    }
}
