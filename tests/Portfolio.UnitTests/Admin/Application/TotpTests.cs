using System.Text;
using Microsoft.Extensions.Time.Testing;
using Portfolio.Application.Admin.TwoFactor;

namespace Portfolio.UnitTests.Admin.Application;

[Trait("Unit", "u2-two-factor")]
public sealed class Base32Tests
{
    [Theory]
    [InlineData("", "")]
    [InlineData("f", "MY")]
    [InlineData("fo", "MZXQ")]
    [InlineData("foo", "MZXW6")]
    [InlineData("foob", "MZXW6YQ")]
    [InlineData("fooba", "MZXW6YTB")]
    [InlineData("foobar", "MZXW6YTBOI")]
    public void Encode_and_decode_match_the_vectors_of_rfc_4648(string plain, string encoded)
    {
        Assert.Equal(encoded, Base32.Encode(Encoding.ASCII.GetBytes(plain)));
        Assert.Equal(plain, Encoding.ASCII.GetString(Base32.Decode(encoded)!));
    }

    [Fact]
    public void A_character_outside_the_alphabet_cannot_be_decoded()
    {
        Assert.Null(Base32.Decode("MZXW6!"));
        Assert.Null(Base32.Decode("mzxw6"));
    }

    [Fact]
    public void A_random_key_survives_a_round_trip()
    {
        var key = TotpGenerator.NewKey();

        Assert.Equal(TotpGenerator.KeyBytes, key.Length);
        Assert.Equal(key, Base32.Decode(Base32.Encode(key)));
    }
}

[Trait("Unit", "u2-two-factor")]
public sealed class TotpGeneratorTests
{
    private static readonly byte[] Rfc6238Key = Encoding.ASCII.GetBytes("12345678901234567890");

    private static TotpGenerator At(long unixSeconds) =>
        new(new FakeTimeProvider(DateTimeOffset.FromUnixTimeSeconds(unixSeconds)));

    [Theory]
    [InlineData(59L, "287082")]
    [InlineData(1111111109L, "081804")]
    [InlineData(1111111111L, "050471")]
    [InlineData(1234567890L, "005924")]
    [InlineData(2000000000L, "279037")]
    [InlineData(20000000000L, "353130")]
    public void Codes_match_the_vectors_of_rfc_6238_for_sha1(long unixSeconds, string expected)
    {
        Assert.Equal(expected, TotpGenerator.Compute(Rfc6238Key, unixSeconds / 30));
    }

    [Fact]
    public void The_current_code_and_the_codes_of_the_next_and_previous_steps_are_accepted()
    {
        var totp = At(1111111111);
        var step = TotpGenerator.StepOf(DateTimeOffset.FromUnixTimeSeconds(1111111111));

        Assert.Equal(step, totp.Validate(Rfc6238Key, TotpGenerator.Compute(Rfc6238Key, step), null));
        Assert.Equal(step - 1, totp.Validate(Rfc6238Key, TotpGenerator.Compute(Rfc6238Key, step - 1), null));
        Assert.Equal(step + 1, totp.Validate(Rfc6238Key, TotpGenerator.Compute(Rfc6238Key, step + 1), null));
    }

    [Fact]
    public void A_code_two_steps_away_is_refused()
    {
        var totp = At(1111111111);
        var step = TotpGenerator.StepOf(DateTimeOffset.FromUnixTimeSeconds(1111111111));

        Assert.Null(totp.Validate(Rfc6238Key, TotpGenerator.Compute(Rfc6238Key, step - 2), null));
        Assert.Null(totp.Validate(Rfc6238Key, TotpGenerator.Compute(Rfc6238Key, step + 2), null));
    }

    [Fact]
    public void A_step_that_was_already_used_is_refused_but_a_later_one_is_accepted()
    {
        var totp = At(1111111111);
        var step = TotpGenerator.StepOf(DateTimeOffset.FromUnixTimeSeconds(1111111111));
        var code = TotpGenerator.Compute(Rfc6238Key, step);

        Assert.Null(totp.Validate(Rfc6238Key, code, lastUsedStep: step));
        Assert.Null(totp.Validate(Rfc6238Key, code, lastUsedStep: step + 5));
        Assert.Equal(step, totp.Validate(Rfc6238Key, code, lastUsedStep: step - 1));
    }

    [Theory]
    [InlineData("")]
    [InlineData("12345")]
    [InlineData("1234567")]
    [InlineData("abcdef")]
    [InlineData("12 456")]
    public void A_code_of_the_wrong_shape_is_refused_without_an_error(string code)
    {
        Assert.Null(At(1111111111).Validate(Rfc6238Key, code, null));
    }

    [Fact]
    public void The_otpauth_address_carries_the_key_the_issuer_and_the_fixed_parameters()
    {
        var uri = OtpauthUri.Build("owner@example.test", "JBSWY3DP");

        Assert.Equal(
            "otpauth://totp/Portfolio%20Admin:owner%40example.test?secret=JBSWY3DP&issuer=Portfolio%20Admin&algorithm=SHA1&digits=6&period=30",
            uri);
    }
}

[Trait("Unit", "u2-two-factor")]
public sealed class SecretProtectorTests
{
    private static readonly byte[] Key = Enumerable.Range(1, 32).Select(value => (byte)value).ToArray();

    private static readonly Guid Account = Guid.Parse("0193a0aa-0000-7000-8000-000000000001");

    [Fact]
    public void A_protected_secret_is_read_back_and_stored_with_the_version_prefix()
    {
        var protector = new SecretProtector(Key);
        var plain = TotpGenerator.NewKey();

        var stored = protector.Protect(plain, Account);

        Assert.StartsWith("v1.", stored, StringComparison.Ordinal);
        Assert.Equal(plain, protector.Unprotect(stored, Account));
    }

    [Fact]
    public void The_same_secret_is_stored_differently_each_time()
    {
        var protector = new SecretProtector(Key);
        var plain = TotpGenerator.NewKey();

        Assert.NotEqual(protector.Protect(plain, Account), protector.Protect(plain, Account));
    }

    [Fact]
    public void Another_account_cannot_read_the_value()
    {
        var protector = new SecretProtector(Key);
        var stored = protector.Protect(TotpGenerator.NewKey(), Account);

        Assert.Throws<SecretProtectionException>(() => protector.Unprotect(stored, Guid.CreateVersion7()));
    }

    [Fact]
    public void Changed_data_an_unknown_prefix_and_garbage_are_refused()
    {
        var protector = new SecretProtector(Key);
        var stored = protector.Protect(TotpGenerator.NewKey(), Account);
        var bytes = Convert.FromBase64String(stored["v1.".Length..]);
        bytes[14] ^= 0x01;

        Assert.Throws<SecretProtectionException>(() => protector.Unprotect("v1." + Convert.ToBase64String(bytes), Account));
        Assert.Throws<SecretProtectionException>(() => protector.Unprotect("v2." + stored["v1.".Length..], Account));
        Assert.Throws<SecretProtectionException>(() => protector.Unprotect("v1.not base64!", Account));
        Assert.Throws<SecretProtectionException>(() => protector.Unprotect("v1.AAAA", Account));
    }

    [Fact]
    public void Another_encryption_key_cannot_read_the_value()
    {
        var stored = new SecretProtector(Key).Protect(TotpGenerator.NewKey(), Account);
        var other = Key.Select(value => (byte)(value + 1)).ToArray();

        Assert.Throws<SecretProtectionException>(() => new SecretProtector(other).Unprotect(stored, Account));
    }

    [Fact]
    public void The_failure_message_names_nothing_and_the_key_must_have_32_bytes()
    {
        var failure = new SecretProtectionException();

        Assert.DoesNotContain(Account.ToString(), failure.Message, StringComparison.Ordinal);
        Assert.Null(failure.InnerException);
        Assert.Throws<ArgumentException>(() => new SecretProtector(new byte[16]));
    }
}

[Trait("Unit", "u2-two-factor")]
public sealed class RecoveryCodeTests
{
    private static readonly byte[] Key = Enumerable.Range(1, 32).Select(value => (byte)value).ToArray();

    [Fact]
    public void A_set_has_ten_different_codes_of_the_documented_shape()
    {
        var codes = RecoveryCodeGenerator.NewSet(10);

        Assert.Equal(10, codes.Count);
        Assert.Equal(10, codes.Distinct().Count());
        Assert.All(codes, code =>
        {
            Assert.Matches("^[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{5}-[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{5}$", code);
        });
    }

    [Theory]
    [InlineData("abcde-fghjk", "ABCDEFGHJK")]
    [InlineData("  ABCDE FGHJK ", "ABCDEFGHJK")]
    [InlineData("23456-789AB", "23456789AB")]
    public void A_typed_code_is_normalized_before_it_is_compared(string typed, string expected)
    {
        Assert.Equal(expected, RecoveryCodeHasher.Normalize(typed));
    }

    [Theory]
    [InlineData("")]
    [InlineData("ABCDE-FGHJ")]
    [InlineData("ABCDE-FGHJKM")]
    [InlineData("ABCDE-FGHJ0")]
    [InlineData("ABCDE-FGHJI")]
    public void A_code_that_cannot_exist_is_refused_before_any_query(string typed)
    {
        Assert.Null(RecoveryCodeHasher.Normalize(typed));
        Assert.Null(RecoveryCodeHasher.Normalize(null));
    }

    [Fact]
    public void The_hash_is_stable_depends_on_the_key_and_is_not_a_plain_sha256()
    {
        var hasher = new RecoveryCodeHasher(Key);
        var other = new RecoveryCodeHasher(Key.Select(value => (byte)(value + 1)).ToArray());

        var hash = hasher.Hash("ABCDEFGHJK");

        Assert.Equal(hash, hasher.Hash("ABCDEFGHJK"));
        Assert.NotEqual(hash, other.Hash("ABCDEFGHJK"));
        Assert.Matches("^[0-9a-f]{64}$", hash);
        Assert.NotEqual(Convert.ToHexStringLower(System.Security.Cryptography.SHA256.HashData(Encoding.UTF8.GetBytes("ABCDEFGHJK"))), hash);
    }

    [Fact]
    public void A_ticket_token_has_43_url_safe_characters_and_a_stable_hash()
    {
        var token = PendingTicketCodec.NewToken();

        Assert.True(PendingTicketCodec.IsWellFormed(token));
        Assert.NotEqual(token, PendingTicketCodec.NewToken());
        Assert.Equal(PendingTicketCodec.Hash(token), PendingTicketCodec.Hash(token));
        Assert.Matches("^[0-9a-f]{64}$", PendingTicketCodec.Hash(token));
        Assert.False(PendingTicketCodec.IsWellFormed("short"));
        Assert.False(PendingTicketCodec.IsWellFormed(new string('+', PendingTicketCodec.TokenLength)));
        Assert.False(PendingTicketCodec.IsWellFormed(null));
    }
}
