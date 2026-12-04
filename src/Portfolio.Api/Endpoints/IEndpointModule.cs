namespace Portfolio.Api.Endpoints;

/// <summary>
/// A group of endpoints registered through dependency injection. Later Units add their modules the
/// same way; the integration test host adds endpoints that never exist in a deployed image.
/// </summary>
public interface IEndpointModule
{
    void Map(IEndpointRouteBuilder endpoints);
}
