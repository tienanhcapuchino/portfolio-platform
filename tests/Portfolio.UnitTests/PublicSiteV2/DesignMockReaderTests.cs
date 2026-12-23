using Portfolio.Domain.Content;
using Portfolio.Infrastructure.Content.Seeding.DesignMock;

namespace Portfolio.UnitTests.PublicSiteV2;

/// <summary>The design mock of the redesign (U15, v7): the seed read from the prototype is valid content and keeps the words as they are.</summary>
[Trait("Unit", "u15-public-site-v2")]
public sealed class DesignMockReaderTests
{
    private static readonly DateTimeOffset Now = new(2026, 12, 23, 9, 0, 0, TimeSpan.Zero);

    private static string SeedPath()
    {
        for (var folder = new DirectoryInfo(AppContext.BaseDirectory); folder is not null; folder = folder.Parent)
        {
            var path = Path.Combine(folder.FullName, "docs", "public-site-redesign", "v2", "mock", "seed-v7.json");
            if (File.Exists(path))
            {
                return path;
            }
        }

        throw new FileNotFoundException("docs/public-site-redesign/v2/mock/seed-v7.json was not found above the test folder.");
    }

    private static DesignMockSet Read() => DesignMockReader.Read(File.ReadAllText(SeedPath()), Now);

    [Fact]
    public void The_seed_gives_seven_projects_and_every_script_and_showcase_follows_the_rules()
    {
        var set = Read();

        Assert.Equal(7, set.Projects.Count);
        foreach (var project in set.Projects)
        {
            Assert.Empty(FlowScenarioRules.Validate(project.FlowScenario));
            Assert.Empty(ProjectShowcase.Validate(project.Showcase, "showcase"));
            Assert.NotNull(project.FlowScenario);
        }

        Assert.Empty(ProfileShowcase.Validate(set.Profile.Showcase, "showcase"));
        Assert.Empty(Profile.Validate(set.Profile));
    }

    [Fact]
    public void The_scripts_keep_the_prototype_structure_of_the_three_systems_scenes()
    {
        var set = Read();
        var factory = set.Projects.Single(project => project.Slug == "factory-order-integration-server").FlowScenario!;
        var nvr = set.Projects.Single(project => project.Slug == "nvr-camera-alert-platform").FlowScenario!;
        var curricula = set.Projects.Single(project => project.Slug == "curricula-corporate-learning").FlowScenario!;

        Assert.Equal(("systems", "factory", 9, 2), (factory.Renderer, factory.Scene, factory.Steps.Count, factory.Hold!.Before));
        Assert.Equal(("systems", "nvr", 10, 7), (nvr.Renderer, nvr.Scene, nvr.Steps.Count, nvr.Hold!.Before));
        Assert.Equal(("systems", "lanes", 6), (curricula.Renderer, curricula.Scene, curricula.Steps.Count));
        Assert.Equal("One order across five systems, step by step", factory.Title.En);
        Assert.Equal("Một đơn hàng qua năm hệ thống, từng bước", factory.Title.Vi);
        Assert.Equal(["cust-erp", "screen-erp"], factory.Steps[0].Run[0]);
        Assert.Equal(["-erp-wms"], factory.Steps[1].Run[1]);
        Assert.Equal("/projects/nvr-camera-alert-platform", factory.Steps[8].Link!.Href);
        Assert.Equal("err", factory.Hold.Log[1].Status);
        Assert.Null(factory.Steps[0].Log[0].Status);
        Assert.Equal("db-down", nvr.Hold.Cls);
        Assert.True(nvr.Hold.Count);
        Assert.Contains("{n}", nvr.Hold.Text.En, StringComparison.Ordinal);
    }

    [Fact]
    public void The_cabinet_has_five_steps_with_a_button_each_and_the_token_renderers_have_positions()
    {
        var set = Read();
        var cabinet = set.Projects.Single(project => project.Slug == "smart-cabinet").FlowScenario!;
        var envelope = set.Projects.Single(project => project.Slug == "portfolio-platform").FlowScenario!;

        Assert.Equal("cabinet-stepper", cabinet.Renderer);
        Assert.Equal(5, cabinet.Steps.Count);
        Assert.All(cabinet.Steps.Take(4), step => Assert.False(step.Button.IsEmpty));
        Assert.Equal(new FlowPoint { X = 55, Y = 70 }, envelope.Steps[0].Position);
    }

    [Fact]
    public void Words_numbers_and_no_break_spaces_are_kept_as_in_the_prototype()
    {
        var set = Read();
        var factory = set.Projects.Single(project => project.Slug == "factory-order-integration-server");
        var pc = set.Projects.Single(project => project.Slug == "pc-quality-check-platform");
        var nhg = set.Projects.Single(project => project.Slug == "nhg-learning-management-cluster");

        Assert.Equal("Một đơn hàng, năm hệ\u00a0thống, một server tại chỗ", factory.CaseTitle.Vi);
        Assert.Equal("5,070", pc.Showcase!.Proof!.Value);
        Assert.Equal("40,000", nhg.Showcase!.Proof!.Value);
        Assert.Equal("I build .NET back ends that have to work with real hardware.", set.Profile.Statement!.En);
        Assert.Equal(["Nguyễn Hữu", "Tiến Anh"], set.Profile.Showcase!.CvNameLines);
    }

    [Fact]
    public void The_order_fields_of_the_two_lists_differ_as_in_the_prototype()
    {
        var set = Read();
        string[] Order(Func<ProjectShowcase, int?> pick) =>
            set.Projects.Where(project => pick(project.Showcase!) is not null).OrderBy(project => pick(project.Showcase!)).Select(project => project.Slug).ToArray();

        Assert.Equal(["smart-cabinet", "nvr-camera-alert-platform", "curricula-corporate-learning"], Order(showcase => showcase.FeaturedOrder));
        Assert.Equal(["smart-cabinet", "nvr-camera-alert-platform", "factory-order-integration-server"], Order(showcase => showcase.HomeCaseOrder));
        Assert.Equal(["mqtt", "nvr", "factory"], set.Projects.Where(project => project.Showcase!.CaseFigure is not null).OrderBy(project => project.Showcase!.HomeCaseOrder).Select(project => project.Showcase!.CaseFigure!));
    }

    [Fact]
    public void The_case_study_is_written_as_the_markdown_sections_the_site_reads_in_both_languages()
    {
        var nvr = Read().Projects.Single(project => project.Slug == "nvr-camera-alert-platform");

        Assert.StartsWith("## Problem\n\n", nvr.Body.En, StringComparison.Ordinal);
        Assert.StartsWith("## Bài toán\n\n", nvr.Body.Vi, StringComparison.Ordinal);
        Assert.Contains("\n\n## Key decisions\n\n### Keep the device side thin\n\n", nvr.Body.En, StringComparison.Ordinal);
        Assert.Contains("\n\n## What I did\n\n- ", nvr.Body.En, StringComparison.Ordinal);
        Assert.Contains("\n\n## Results\n\n- ", nvr.Body.En, StringComparison.Ordinal);
    }

    [Fact]
    public void The_images_are_the_files_of_the_prototype_and_the_ids_are_the_guids_in_their_names()
    {
        var set = Read();

        Assert.Equal(3, set.Images.Count);
        Assert.All(set.Images, image => Assert.Equal(image.FileName, image.Id.ToString("D") + ".webp"));
        Assert.Equal(set.Images.Single(image => image.Owner == "profile").Id, set.Profile.AvatarMediaId);
        Assert.Equal(2, set.ProjectCovers.Count);
    }

    [Fact]
    public void The_experiences_and_skills_keep_their_keys_between_runs_and_the_dates_come_from_the_text()
    {
        var first = Read();
        var second = Read();

        Assert.Equal(first.Experiences.Select(item => item.Id), second.Experiences.Select(item => item.Id));
        Assert.Equal(first.Skills.Select(item => item.Id), second.Skills.Select(item => item.Id));
        Assert.Equal(first.Skills.Count, first.Skills.Select(item => item.Id).Distinct().Count());
        var current = first.Experiences.First(item => item.Kind == ExperienceKind.Work);
        Assert.Equal(new DateOnly(2026, 4, 1), current.StartMonth);
        Assert.Null(current.EndMonth);
        Assert.Contains(first.Experiences, item => item.Kind == ExperienceKind.Education);
    }
}
