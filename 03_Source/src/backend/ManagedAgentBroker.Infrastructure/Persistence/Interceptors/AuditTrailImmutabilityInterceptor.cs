using System;
using System.Threading;
using System.Threading.Tasks;
using ManagedAgentBroker.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Diagnostics;

namespace ManagedAgentBroker.Infrastructure.Persistence.Interceptors
{
    /// <summary>
    /// Enforces strict Write-Once Read-Many (WORM) immutability on ApplicationApprovalTransaction entities
    /// pursuant to ISO 27001 audit logging standards and Electronic Transactions Act B.E. 2544.
    /// Intercepts and strictly prevents any UPDATE or DELETE operations on approval transaction records.
    /// </summary>
    public class AuditTrailImmutabilityInterceptor : SaveChangesInterceptor
    {
        public override InterceptionResult<int> SavingChanges(DbContextEventData eventData, InterceptionResult<int> result)
        {
            ValidateImmutability(eventData.Context);
            return base.SavingChanges(eventData, result);
        }

        public override ValueTask<InterceptionResult<int>> SavingChangesAsync(
            DbContextEventData eventData, 
            InterceptionResult<int> result, 
            CancellationToken cancellationToken = default)
        {
            ValidateImmutability(eventData.Context);
            return base.SavingChangesAsync(eventData, result, cancellationToken);
        }

        private static void ValidateImmutability(DbContext? dbContext)
        {
            if (dbContext == null) return;

            foreach (var entry in dbContext.ChangeTracker.Entries<ApplicationApprovalTransaction>())
            {
                if (entry.State == EntityState.Modified)
                {
                    throw new InvalidOperationException(
                        $"ApplicationApprovalTransaction with ID '{entry.Entity.Id}' is strictly immutable. Update operations are prohibited under ISO 27001.");
                }

                if (entry.State == EntityState.Deleted)
                {
                    throw new InvalidOperationException(
                        $"ApplicationApprovalTransaction with ID '{entry.Entity.Id}' is strictly immutable. Delete operations are prohibited under ISO 27001.");
                }
            }
        }
    }
}

