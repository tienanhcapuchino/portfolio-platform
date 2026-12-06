namespace Portfolio.Application.Cv;

/// <summary>Which languages a CV can be made in (PS36); the web reads it instead of repeating PS14.</summary>
public sealed record CvAvailabilityResponse(bool En, bool Vi);
