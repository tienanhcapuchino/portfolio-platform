namespace Portfolio.Application.Admin.TwoFactor;

/// <summary>The <c>otpauth</c> address an authenticator app reads from a QR code (BR14.1).</summary>
public static class OtpauthUri
{
    public const string Issuer = "Portfolio Admin";

    public static string Build(string email, string base32Secret)
    {
        ArgumentException.ThrowIfNullOrEmpty(email);
        ArgumentException.ThrowIfNullOrEmpty(base32Secret);

        var issuer = Uri.EscapeDataString(Issuer);
        return $"otpauth://totp/{issuer}:{Uri.EscapeDataString(email)}"
            + $"?secret={base32Secret}&issuer={issuer}&algorithm=SHA1&digits={TotpGenerator.Digits}&period={TotpGenerator.StepSeconds}";
    }
}
