using ManagedAgentBroker.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace ManagedAgentBroker.Infrastructure.Persistence.Configurations
{
    public class ApplicationApprovalTransactionConfiguration : IEntityTypeConfiguration<ApplicationApprovalTransaction>
    {
        public void Configure(EntityTypeBuilder<ApplicationApprovalTransaction> builder)
        {
            builder.ToTable("ApplicationApprovalTransactions");
            builder.HasKey(t => t.Id);

            builder.Property(t => t.StageNumber)
                .IsRequired();

            builder.Property(t => t.ApproverEmail)
                .IsRequired()
                .HasMaxLength(255);

            builder.Property(t => t.ApproverName)
                .IsRequired()
                .HasMaxLength(255);

            builder.Property(t => t.Decision)
                .IsRequired()
                .HasConversion<int>();

            builder.Property(t => t.DecisionNotes)
                .HasMaxLength(2000);

            builder.Property(t => t.TeamsMessageId)
                .IsRequired()
                .HasMaxLength(255);

            builder.Property(t => t.FlowRunId)
                .IsRequired()
                .HasMaxLength(255);

            builder.Property(t => t.ClientIpAddress)
                .HasMaxLength(45);

            builder.Property(t => t.SharePointDocumentUrl)
                .IsRequired()
                .HasMaxLength(2048);

            builder.Property(t => t.DocumentSha256Checksum)
                .IsRequired()
                .HasMaxLength(64)
                .IsFixedLength();

            builder.Property(t => t.DecidedAt)
                .IsRequired();

            builder.Property(t => t.CreatedAt)
                .IsRequired();

            // Foreign Key Relationship (Restricted Delete to maintain audit integrity)
            builder.HasOne<AgentApplication>()
                .WithMany(a => a.ApprovalTransactions)
                .HasForeignKey(t => t.ApplicationId)
                .OnDelete(DeleteBehavior.Restrict);

            // Composite Unique Index: An application cannot have duplicate records for the same approval stage
            builder.HasIndex(t => new { t.ApplicationId, t.StageNumber })
                .IsUnique()
                .HasDatabaseName("IX_ApplicationApprovalTransactions_ApplicationId_StageNumber");

            // Lookup index for Idempotency verification
            builder.HasIndex(t => t.FlowRunId)
                .HasDatabaseName("IX_ApplicationApprovalTransactions_FlowRunId");

            // Chronological timeline index
            builder.HasIndex(t => t.DecidedAt)
                .HasDatabaseName("IX_ApplicationApprovalTransactions_DecidedAt");
        }
    }
}

