using System.Net;
using System.Text.Json;
using Portfolio.IntegrationTests.Admin.Api;
using Portfolio.IntegrationTests.Support;

namespace Portfolio.IntegrationTests.PublicSite;

/// <summary>U12: the colour sets of the CV. Two come with the code; the others belong to the owner.</summary>
[Trait("Unit", "u12-cv-studio")]
[Collection(PostgresCollection.Name)]
public sealed class CvPaletteApiTests(PostgresFixture postgres)
{
    private const string Path = "/api/admin/cv-palettes";

    private sealed record Started(AdminApiHost Host, string Cookie) : IAsyncDisposable
    {
        public ValueTask DisposeAsync() => Host.DisposeAsync();

        public async Task<(HttpStatusCode Status, JsonElement Json)> SendAsync(
            HttpMethod method, string path, string? json = null, string? ifMatch = null, bool signal = true)
        {
            var request = AdminApiHost.Post(path, json, signal, AdminApiHost.AllowedOrigin, Cookie);
            request.Method = method;
            if (ifMatch is not null)
            {
                request.Headers.TryAddWithoutValidation("If-Match", ifMatch);
            }

            var response = await Host.Client.SendAsync(request);
            var text = await response.Content.ReadAsStringAsync();
            return (response.StatusCode, text.Length == 0 ? default : JsonDocument.Parse(text).RootElement.Clone());
        }

        public async Task<List<JsonElement>> ListAsync() =>
            [.. (await SendAsync(HttpMethod.Get, Path)).Json.GetProperty("items").EnumerateArray()];
    }

    private async Task<Started> StartAsync()
    {
        var host = await AdminApiHost.StartAsync(postgres);
        return new Started(host, await host.LoginAsync());
    }

    private static string Body(string name, string heading = "#0F5257") =>
        JsonSerializer.Serialize(new
        {
            name,
            colors = new { heading, body = "#1B1B1B", secondary = "#4F5B5D", link = "#0B6E75", divider = "#9CC5C8" },
        });

    private static string Name(JsonElement item) => item.GetProperty("name").GetString()!;

    private static string Id(JsonElement item) => item.GetProperty("id").GetString()!;

    private static string[] Errors(JsonElement problem) =>
        [.. problem.GetProperty("errors").EnumerateArray().Select(error => error.GetProperty("field").GetString() + ":" + error.GetProperty("code").GetString())];

    [Fact]
    public async Task The_two_sets_of_the_templates_come_first_and_two_more_are_there_from_the_start()
    {
        await using var started = await StartAsync();

        var items = await started.ListAsync();

        Assert.Equal(["Classic xám", "Navy công sở", "Graphite đơn sắc", "Xanh rêu kỹ thuật"], items.Select(Name));
        Assert.Equal([true, true, false, false], items.Select(item => item.GetProperty("builtin").GetBoolean()));
        Assert.Equal("classic", items[0].GetProperty("template").GetString());
        Assert.Equal("professional", items[1].GetProperty("template").GetString());
        Assert.Equal("#1F3A5F", items[1].GetProperty("colors").GetProperty("heading").GetString());
        Assert.Equal("#111827", items[2].GetProperty("colors").GetProperty("heading").GetString());
        Assert.Equal("#9CC5C8", items[3].GetProperty("colors").GetProperty("divider").GetString());
    }

    [Fact]
    public async Task A_set_is_added_renamed_overwritten_and_removed_under_its_version()
    {
        await using var started = await StartAsync();

        var (created, item) = await started.SendAsync(HttpMethod.Post, Path, Body("  Của tôi "));
        var one = Path + "/" + Id(item);
        var (renamed, second) = await started.SendAsync(HttpMethod.Put, one, Body("Tên mới", "#111111"), "1");
        var (stale, conflict) = await started.SendAsync(HttpMethod.Put, one, Body("Khác"), "1");
        var (staleDelete, _) = await started.SendAsync(HttpMethod.Delete, one, ifMatch: "1");
        var (deleted, _) = await started.SendAsync(HttpMethod.Delete, one, ifMatch: "2");
        var (gone, _) = await started.SendAsync(HttpMethod.Delete, one, ifMatch: "2");

        Assert.Equal(HttpStatusCode.Created, created);
        Assert.Equal("Của tôi", Name(item));
        Assert.Equal(1, item.GetProperty("version").GetInt32());
        Assert.Equal(HttpStatusCode.OK, renamed);
        Assert.Equal("#111111", second.GetProperty("colors").GetProperty("heading").GetString());
        Assert.Equal(2, second.GetProperty("version").GetInt32());
        Assert.Equal(HttpStatusCode.Conflict, stale);
        Assert.Equal("version_conflict", conflict.GetProperty("code").GetString());
        Assert.Equal("Tên mới", Name(conflict.GetProperty("current")));
        Assert.Equal(HttpStatusCode.Conflict, staleDelete);
        Assert.Equal(HttpStatusCode.NoContent, deleted);
        Assert.Equal(HttpStatusCode.NotFound, gone);
        Assert.Equal(4, (await started.ListAsync()).Count);
    }

    [Fact]
    public async Task A_wrong_name_or_a_faint_colour_is_refused_field_by_field()
    {
        await using var started = await StartAsync();

        var (empty, missing) = await started.SendAsync(HttpMethod.Post, Path, Body("  "));
        var (_, tooLong) = await started.SendAsync(HttpMethod.Post, Path, Body(new string('a', 41)));
        var (_, taken) = await started.SendAsync(HttpMethod.Post, Path, Body("GRAPHITE ĐƠN SẮC"));
        var (_, builtinName) = await started.SendAsync(HttpMethod.Post, Path, Body("Navy công sở"));
        var (_, faint) = await started.SendAsync(HttpMethod.Post, Path, Body("Nhạt", "#999999"));

        Assert.Equal(HttpStatusCode.UnprocessableEntity, empty);
        Assert.Equal(["name:missing_field"], Errors(missing));
        Assert.Equal(["name:too_long"], Errors(tooLong));
        Assert.Equal(["name:taken"], Errors(taken));
        Assert.Equal(["name:taken"], Errors(builtinName));
        Assert.Equal(["colors.heading:invalid"], Errors(faint));
        Assert.Equal(4, (await started.ListAsync()).Count);
    }

    [Fact]
    public async Task A_set_of_a_template_cannot_be_changed_or_removed()
    {
        await using var started = await StartAsync();
        var one = Path + "/" + Id((await started.ListAsync())[0]);

        var (changed, change) = await started.SendAsync(HttpMethod.Put, one, Body("Mới"), "1");
        var (removed, removal) = await started.SendAsync(HttpMethod.Delete, one, ifMatch: "1");

        Assert.Equal(HttpStatusCode.UnprocessableEntity, changed);
        Assert.Equal(["id:builtin"], Errors(change));
        Assert.Equal(HttpStatusCode.UnprocessableEntity, removed);
        Assert.Equal(["id:builtin"], Errors(removal));
    }

    [Fact]
    public async Task Without_a_session_401_and_without_the_csrf_header_403()
    {
        await using var started = await StartAsync();

        var anonymous = await started.Host.Client.GetAsync(Path);
        var (unsigned, _) = await started.SendAsync(HttpMethod.Post, Path, Body("Của tôi"), signal: false);

        Assert.Equal(HttpStatusCode.Unauthorized, anonymous.StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, unsigned);
    }
}
