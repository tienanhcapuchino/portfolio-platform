using Microsoft.EntityFrameworkCore;
using Portfolio.Domain.Content;
using Portfolio.IntegrationTests.Content;
using Portfolio.IntegrationTests.Support;

namespace Portfolio.IntegrationTests.PublicSite;

/// <summary>U12: the table of the CV layouts.</summary>
[Trait("Unit", "u12-cv-studio")]
[Collection(PostgresCollection.Name)]
public sealed class CvLayoutSchemaTests(PostgresFixture postgres)
{
    [Fact]
    public async Task The_model_has_no_change_without_a_migration()
    {
        var db = await ContentDb.CreateAsync(postgres);
        await using var context = db.NewContext();

        Assert.False(context.Database.HasPendingModelChanges());
    }

    [Fact]
    public async Task A_layout_is_stored_and_read_back_whole_and_only_for_the_two_languages()
    {
        var db = await ContentDb.CreateAsync(postgres);
        var draft = CvLayout.Preset(CvTemplate.Professional) with { ProjectMode = CvProjectMode.Manual, ProjectIds = [Guid.NewGuid()] };
        await db.SaveAsync(CvLayoutRecord.Create("vi", draft));

        await using var context = db.NewContext();
        var stored = await context.CvLayouts.FindAsync("vi");

        Assert.Equal(CvTemplate.Professional, stored!.Draft.Template);
        Assert.Equal(draft.Colors, stored.Draft.Colors);
        Assert.Equal(draft.ProjectIds, stored.Draft.ProjectIds);
        Assert.Null(stored.Published);
        Assert.Equal(1, stored.Version);
        Assert.Equal("23514", (await db.RefusedAsync(CvLayoutRecord.Create("fr", draft))).SqlState);
    }
}
