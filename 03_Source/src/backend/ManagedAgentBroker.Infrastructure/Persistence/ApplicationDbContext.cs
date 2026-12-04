using System;
using System.Linq.Expressions;
using System.Threading;
using System.Threading.Tasks;
using ManagedAgentBroker.Domain.Common;
using ManagedAgentBroker.Domain.Entities;
using ManagedAgentBroker.Infrastructure.Persistence.Configurations;
using ManagedAgentBroker.Infrastructure.Persistence.Converters;
using ManagedAgentBroker.Infrastructure.Security.Cryptography;
using Microsoft.EntityFrameworkCore;

namespace ManagedAgentBroker.Infrastructure.Persistence
{
    public interface IApplicationDbContext
    {
        DbSet<AgentApplication> AgentApplications { get; }
        DbSet<AgentProfile> AgentProfiles { get; }
        DbSet<Guarantor> Guarantors { get; }
        DbSet<Collateral> Collaterals { get; }
        DbSet<ComplianceRecord> ComplianceRecords { get; }
        DbSet<PhysicalContractRecord> PhysicalContractRecords { get; }
        DbSet<CoreSyncTransaction> CoreSyncTransactions { get; }
        DbSet<ApplicationAttachment> ApplicationAttachments { get; }
        DbSet<RejectChecklistItem> RejectChecklistItems { get; }
        DbSet<ApplicationApprovalTransaction> ApplicationApprovalTransactions { get; }
        DbSet<User> Users { get; }
        DbSet<Role> Roles { get; }
        DbSet<UserRole> UserRoles { get; }
        DbSet<Branch> Branches { get; }
        DbSet<RefreshToken> RefreshTokens { get; }
        DbSet<RoleDefinition> RoleDefinitions { get; }
        DbSet<RoleCapabilityEntry> RoleCapabilityEntries { get; }
        DbSet<BranchSharingPolicy> BranchSharingPolicies { get; }

        Task<int> SaveChangesAsync(CancellationToken cancellationToken = default);
    }

    public class ApplicationDbContext : DbContext, IApplicationDbContext
    {
        private readonly IDataProtectionProvider _dataProtectionProvider;

        public ApplicationDbContext(
            DbContextOptions<ApplicationDbContext> options,
            IDataProtectionProvider dataProtectionProvider)
            : base(options)
        {
            _dataProtectionProvider = dataProtectionProvider;
        }

        public DbSet<AgentApplication> AgentApplications => Set<AgentApplication>();
        public DbSet<AgentProfile> AgentProfiles => Set<AgentProfile>();
        public DbSet<Guarantor> Guarantors => Set<Guarantor>();
        public DbSet<Collateral> Collaterals => Set<Collateral>();
        public DbSet<ComplianceRecord> ComplianceRecords => Set<ComplianceRecord>();
        public DbSet<PhysicalContractRecord> PhysicalContractRecords => Set<PhysicalContractRecord>();
        public DbSet<CoreSyncTransaction> CoreSyncTransactions => Set<CoreSyncTransaction>();
        public DbSet<ApplicationAttachment> ApplicationAttachments => Set<ApplicationAttachment>();
        public DbSet<RejectChecklistItem> RejectChecklistItems => Set<RejectChecklistItem>();
        public DbSet<ApplicationApprovalTransaction> ApplicationApprovalTransactions => Set<ApplicationApprovalTransaction>();
        public DbSet<User> Users => Set<User>();
        public DbSet<Role> Roles => Set<Role>();
        public DbSet<UserRole> UserRoles => Set<UserRole>();
        public DbSet<Branch> Branches => Set<Branch>();
        public DbSet<RefreshToken> RefreshTokens => Set<RefreshToken>();
        public DbSet<RoleDefinition> RoleDefinitions => Set<RoleDefinition>();
        public DbSet<RoleCapabilityEntry> RoleCapabilityEntries => Set<RoleCapabilityEntry>();
        public DbSet<BranchSharingPolicy> BranchSharingPolicies => Set<BranchSharingPolicy>();

        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            base.OnModelCreating(modelBuilder);

            var encryptionConverter = new Aes256GcmValueConverter(_dataProtectionProvider);

            modelBuilder.ApplyConfiguration(new AgentApplicationConfiguration());
            modelBuilder.ApplyConfiguration(new AgentProfileConfiguration(encryptionConverter));
            modelBuilder.ApplyConfiguration(new GuarantorConfiguration(encryptionConverter));
            modelBuilder.ApplyConfiguration(new UserConfiguration());
            modelBuilder.ApplyConfiguration(new RoleConfiguration());
            modelBuilder.ApplyConfiguration(new UserRoleConfiguration());
            modelBuilder.ApplyConfiguration(new BranchConfiguration());
            modelBuilder.ApplyConfiguration(new RefreshTokenConfiguration());
            modelBuilder.ApplyConfiguration(new RoleDefinitionConfiguration());
            modelBuilder.ApplyConfiguration(new RoleCapabilityEntryConfiguration());
            modelBuilder.ApplyConfiguration(new BranchSharingPolicyConfiguration());
            modelBuilder.ApplyConfiguration(new ApplicationApprovalTransactionConfiguration());

            // Apply Global Query Filter for Soft Delete across all entities inheriting BaseEntity<Guid>
            foreach (var entityType in modelBuilder.Model.GetEntityTypes())
            {
                if (typeof(BaseEntity<Guid>).IsAssignableFrom(entityType.ClrType))
                {
                    var parameter = Expression.Parameter(entityType.ClrType, "e");
                    var filter = Expression.Lambda(
                        Expression.Equal(
                            Expression.Property(parameter, nameof(BaseEntity<Guid>.IsDeleted)),
                            Expression.Constant(false)),
                        parameter);

                    entityType.SetQueryFilter(filter);
                }
            }
        }
    }
}
