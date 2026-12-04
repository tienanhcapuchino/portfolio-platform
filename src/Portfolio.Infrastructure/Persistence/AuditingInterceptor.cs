using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.ChangeTracking;
using Microsoft.EntityFrameworkCore.Diagnostics;
using Portfolio.Domain.Common;

namespace Portfolio.Infrastructure.Persistence;

/// <summary>Assigns created_at/updated_at and turns deletes of soft deletable entities into marks.</summary>
public sealed class AuditingInterceptor(TimeProvider timeProvider) : SaveChangesInterceptor
{
    public override InterceptionResult<int> SavingChanges(DbContextEventData eventData, InterceptionResult<int> result)
    {
        Stamp(eventData.Context);
        return base.SavingChanges(eventData, result);
    }

    public override ValueTask<InterceptionResult<int>> SavingChangesAsync(
        DbContextEventData eventData,
        InterceptionResult<int> result,
        CancellationToken cancellationToken = default)
    {
        Stamp(eventData.Context);
        return base.SavingChangesAsync(eventData, result, cancellationToken);
    }

    private void Stamp(DbContext? context)
    {
        if (context is null)
        {
            return;
        }

        var now = timeProvider.GetUtcNow();
        foreach (var entry in context.ChangeTracker.Entries().ToList())
        {
            MarkSoftDelete(entry, now);
            StampTimes(entry, now);
        }
    }

    private static void MarkSoftDelete(EntityEntry entry, DateTimeOffset now)
    {
        if (entry.State == EntityState.Deleted && entry.Entity is ISoftDeletable deletable)
        {
            entry.State = EntityState.Modified;
            deletable.DeletedAt = now;
        }
    }

    private static void StampTimes(EntityEntry entry, DateTimeOffset now)
    {
        if (entry.Entity is not IAuditable auditable)
        {
            return;
        }

        if (entry.State == EntityState.Added)
        {
            auditable.CreatedAt = now;
            auditable.UpdatedAt = now;
        }
        else if (entry.State == EntityState.Modified)
        {
            auditable.UpdatedAt = now;
            entry.Property(nameof(IAuditable.CreatedAt)).IsModified = false;
        }
    }
}
