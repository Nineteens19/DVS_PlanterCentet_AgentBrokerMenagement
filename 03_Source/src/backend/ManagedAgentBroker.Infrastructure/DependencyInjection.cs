using ManagedAgentBroker.Infrastructure.Persistence;
using ManagedAgentBroker.Infrastructure.Persistence.Interceptors;
using ManagedAgentBroker.Infrastructure.Persistence.Seeding;
using ManagedAgentBroker.Infrastructure.Security.Cryptography;
using ManagedAgentBroker.Infrastructure.Security.KeyVault;
using ManagedAgentBroker.Infrastructure.Services;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace ManagedAgentBroker.Infrastructure
{
    public static class DependencyInjection
    {
        public static IServiceCollection AddInfrastructure(
            this IServiceCollection services,
            IConfiguration configuration)
        {
            // Security & Cryptography
            services.AddSingleton<IKeyVaultProvider, ConfigurationKeyVaultProvider>();
            services.AddSingleton<IDataProtectionProvider, Aes256GcmDataProtectionProvider>();
            // Unit 2 Identity & Directory Services
            services.AddSingleton<IPasswordHashService, PasswordHashService>();
            services.AddSingleton<ITokenService, JwtTokenService>();
            services.AddScoped<IBranchScopeEvaluator, BranchScopeEvaluator>();
            services.AddScoped<IIdentityService, IdentityService>();
            services.AddSingleton<ICurrentUserService, SystemCurrentUserService>();
            services.AddScoped<AuditSaveChangesInterceptor>();
            services.AddScoped<Persistence.Interceptors.AuditTrailImmutabilityInterceptor>();
            services.AddScoped<DatabaseSeeder>();

            // Unit 3 Application Intake & Document Management Services
            services.AddSingleton<IFileSignatureValidator, FileSignatureValidator>();
            services.AddScoped<IFileStorageService, LocalDiskFileStorageService>();
            services.AddScoped<IApplicationNumberGenerator, ApplicationNumberGenerator>();
            services.AddScoped<IApplicationIntakeService, ApplicationIntakeService>();

            // Unit 4 Compliance Screening, Approval Workflow & Email Notification Services
            services.Configure<Configuration.EmailSettings>(options =>
                configuration.GetSection(Configuration.EmailSettings.SectionName).Bind(options));
            services.AddSingleton<InMemoryEmailNotificationService>();
            services.AddScoped<IEmailNotificationService>(sp =>
            {
                var settings = sp.GetRequiredService<Microsoft.Extensions.Options.IOptions<Configuration.EmailSettings>>().Value;
                if (settings.UseInMemoryFallback)
                {
                    return sp.GetRequiredService<InMemoryEmailNotificationService>();
                }
                return new SmtpEmailNotificationService(
                    sp.GetRequiredService<Microsoft.Extensions.Options.IOptions<Configuration.EmailSettings>>(),
                    sp.GetRequiredService<Microsoft.Extensions.Logging.ILogger<SmtpEmailNotificationService>>());
            });
            services.AddScoped<IComplianceScreeningService, ComplianceScreeningService>();
            services.AddScoped<IApprovalWorkflowService, ApprovalWorkflowService>();

            // Enhancement Unit 2: Teams & Power Automate Webhook Engine
            services.Configure<Domain.DTOs.TeamsApprovalSettings>(options =>
                configuration.GetSection("TeamsApproval").Bind(options));
            services.AddHttpClient<IPowerAutomateWebhookClient, PowerAutomateWebhookClient>();
            services.AddScoped<ITeamsApprovalWorkflowService, TeamsApprovalWorkflowService>();

            // Enhancement Unit 3: SharePoint Integration & Contract Service
            services.Configure<Configuration.SharePointSettings>(options =>
                configuration.GetSection(Configuration.SharePointSettings.SectionName).Bind(options));
            services.AddHttpClient<ISharePointGraphConnector, SharePointGraphConnector>();
            services.AddScoped<ISharePointDocumentService, SharePointDocumentService>();

            // Enhancement Unit 5: QuestPDF Digital Audit Exporter
            services.AddScoped<IQuestPdfAuditExporter, QuestPdfAuditExporter>();

            // Unit 5 Automated Provisioning & Background SLA Daemon
            services.Configure<Configuration.ProvisioningSettings>(options =>
                configuration.GetSection(Configuration.ProvisioningSettings.SectionName).Bind(options));
            services.AddScoped<IDevesMasterApiClient, DevesMasterApiClient>();
            services.AddScoped<ICoreProvisioningService, CoreProvisioningService>();
            services.AddScoped<ISlaMonitoringService, SlaMonitoringService>();
            services.AddScoped<IHardCopyArchiveService, HardCopyArchiveService>();
            services.AddHostedService<SlaMonitoringBackgroundService>();

            // Persistence
            services.AddMemoryCache();
            services.AddScoped<IRoleMatrixService, RoleMatrixService>();

            services.AddDbContext<ApplicationDbContext>((sp, options) =>
            {
                var auditInterceptor = sp.GetRequiredService<AuditSaveChangesInterceptor>();
                var immutabilityInterceptor = sp.GetRequiredService<Persistence.Interceptors.AuditTrailImmutabilityInterceptor>();
                var connectionString = configuration.GetConnectionString("DefaultConnection");
                if (string.IsNullOrWhiteSpace(connectionString))
                {
                    connectionString = "Server=localhost,1433;Database=ManagedAgentBrokerDb;User Id=sa;Password=DevPassword123!;TrustServerCertificate=True;";
                }

                options.UseSqlServer(connectionString, sqlOptions =>
                {
                    sqlOptions.EnableRetryOnFailure(
                        maxRetryCount: 5,
                        maxRetryDelay: System.TimeSpan.FromSeconds(30),
                        errorNumbersToAdd: null);
                    sqlOptions.MigrationsAssembly(typeof(ApplicationDbContext).Assembly.FullName);
                })
                .AddInterceptors(auditInterceptor, immutabilityInterceptor);
            });

            services.AddScoped<IApplicationDbContext>(sp => sp.GetRequiredService<ApplicationDbContext>());

            return services;
        }
    }
}
