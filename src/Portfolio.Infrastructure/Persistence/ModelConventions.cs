using System.Linq.Expressions;
using Microsoft.EntityFrameworkCore;
using Portfolio.Domain.Common;

namespace Portfolio.Infrastructure.Persistence;

/// <summary>
/// Conventions every persisted entity follows: application assigned GUID v7 keys and a query
/// filter hiding soft deleted rows. snake_case names come from the naming convention plugin and
/// timestamps from <see cref="AuditingInterceptor"/>.
/// </summary>
public static class ModelConventions
{
    public const string SoftDeleteFilter = "soft-delete";

    public static ModelBuilder ApplyPortfolioConventions(this ModelBuilder modelBuilder)
    {
        foreach (var entityType in modelBuilder.Model.GetEntityTypes().ToList())
        {
            var clrType = entityType.ClrType;

            if (typeof(Entity).IsAssignableFrom(clrType) && entityType.BaseType is null)
            {
                modelBuilder.Entity(clrType).Property(nameof(Entity.Id)).ValueGeneratedNever();
            }

            if (typeof(ISoftDeletable).IsAssignableFrom(clrType) && entityType.BaseType is null)
            {
                modelBuilder.Entity(clrType).HasQueryFilter(SoftDeleteFilter, NotDeleted(clrType));
            }
        }

        return modelBuilder;
    }

    private static LambdaExpression NotDeleted(Type clrType)
    {
        var entity = Expression.Parameter(clrType, "entity");
        var deletedAt = Expression.Property(entity, nameof(ISoftDeletable.DeletedAt));
        var isNull = Expression.Equal(deletedAt, Expression.Constant(null, typeof(DateTimeOffset?)));

        return Expression.Lambda(isNull, entity);
    }
}
