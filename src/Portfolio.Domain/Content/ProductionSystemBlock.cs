namespace Portfolio.Domain.Content;

/// <summary>The "running system" block of a case study. Every part is optional Markdown.</summary>
public sealed record ProductionSystemBlock
{
    public const int PartMaxLength = 20_000;

    public ProductionSystemBlock(
        LocalizedText? scale,
        LocalizedText? architecture,
        LocalizedText? tradeOffs,
        LocalizedText? measuredResults)
    {
        Scale = ContentRules.Localized(scale, PartMaxLength, "productionSystemBlock.scale");
        Architecture = ContentRules.Localized(architecture, PartMaxLength, "productionSystemBlock.architecture");
        TradeOffs = ContentRules.Localized(tradeOffs, PartMaxLength, "productionSystemBlock.tradeOffs");
        MeasuredResults = ContentRules.Localized(measuredResults, PartMaxLength, "productionSystemBlock.measuredResults");
    }

    // Used by the persistence layer only.
    private ProductionSystemBlock()
    {
    }

    public static ProductionSystemBlock Empty => new(null, null, null, null);

    public LocalizedText Scale { get; private set; } = LocalizedText.Empty;

    public LocalizedText Architecture { get; private set; } = LocalizedText.Empty;

    public LocalizedText TradeOffs { get; private set; } = LocalizedText.Empty;

    public LocalizedText MeasuredResults { get; private set; } = LocalizedText.Empty;
}
