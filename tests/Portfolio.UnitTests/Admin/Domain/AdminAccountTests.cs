using Portfolio.Domain.Admin;

namespace Portfolio.UnitTests.Admin.Domain;

[Trait("Unit", "u1-password-login")]
public sealed class AdminAccountTests
{
    [Fact]
    public void An_account_stores_the_email_in_its_normalized_form()
    {
        var account = AdminAccount.Create("  Owner@Example.TEST ", "v1.hash");

        Assert.Equal("owner@example.test", account.Email);
        Assert.Equal("v1.hash", account.PasswordHash);
        Assert.NotEqual(Guid.Empty, account.Id);
    }

    [Fact]
    public void Changing_the_password_replaces_only_the_hash()
    {
        var account = AdminAccount.Create("owner@example.test", "v1.old");
        var id = account.Id;

        account.ChangePassword("v1.new");

        Assert.Equal("v1.new", account.PasswordHash);
        Assert.Equal("owner@example.test", account.Email);
        Assert.Equal(id, account.Id);
    }

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("   ")]
    public void An_empty_email_is_refused(string? email)
    {
        Assert.Throws<ArgumentException>(() => AdminAccount.NormalizeEmail(email));
    }

    [Fact]
    public void An_email_of_254_characters_is_accepted_and_one_more_is_refused()
    {
        var limit = new string('a', AdminAccount.EmailMaxLength - 5) + "@x.io";

        Assert.Equal(limit, AdminAccount.NormalizeEmail(limit));
        Assert.Throws<ArgumentException>(() => AdminAccount.NormalizeEmail("a" + limit));
    }

    [Fact]
    public void An_empty_hash_is_refused_when_creating_and_when_changing()
    {
        Assert.Throws<ArgumentException>(() => AdminAccount.Create("owner@example.test", ""));

        var account = AdminAccount.Create("owner@example.test", "v1.old");
        Assert.Throws<ArgumentException>(() => account.ChangePassword(""));
    }
}
