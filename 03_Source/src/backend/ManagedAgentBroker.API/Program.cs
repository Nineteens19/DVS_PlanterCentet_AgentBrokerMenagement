using System.Text;
using System.Threading.RateLimiting;
using ManagedAgentBroker.API.Middleware;
using ManagedAgentBroker.Infrastructure;
using ManagedAgentBroker.Infrastructure.Persistence;
using ManagedAgentBroker.Infrastructure.Persistence.Seeding;
using ManagedAgentBroker.Infrastructure.Services;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.IdentityModel.Tokens;

var builder = WebApplication.CreateBuilder(args);

// SECURITY-09 / SECURITY-12: Fail fast if secrets are missing in non-Development/non-Test environments
if (!builder.Environment.IsDevelopment() && !builder.Environment.IsEnvironment("Testing"))
{
    var jwtSecret = builder.Configuration["JwtSettings:SigningKey"];
    var encKey = builder.Configuration["SecuritySettings:MasterEncryptionKey"];
    if (string.IsNullOrWhiteSpace(jwtSecret) || string.IsNullOrWhiteSpace(encKey))
    {
        throw new InvalidOperationException("SECURITY-09/12: JwtSettings:SigningKey and SecuritySettings:MasterEncryptionKey environment variables are required in non-development environments.");
    }
}

builder.Services.AddControllers();
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();
builder.Services.AddProblemDetails();

// Explicit CORS Allowlist (SECURITY-08)
var allowedOrigins = builder.Configuration.GetSection("Cors:AllowedOrigins").Get<string[]>()
    ?? new[] { "http://localhost:3000" };
builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowFrontend", policy =>
    {
        policy.WithOrigins(allowedOrigins)
              .AllowAnyHeader()
              .AllowAnyMethod()
              .AllowCredentials();
    });
});

// Rate Limiting (SECURITY-11 / SECURITY-12)
builder.Services.AddRateLimiter(options =>
{
    options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    options.AddFixedWindowLimiter("auth-limit", opt =>
    {
        opt.Window = TimeSpan.FromMinutes(1);
        opt.PermitLimit = 20;
        opt.QueueLimit = 0;
    });
});

// JWT Bearer Authentication (SECURITY-08) — configure via DI after all configuration providers (incl. WebApplicationFactory overrides) load
builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer();

builder.Services.AddOptions<JwtBearerOptions>(JwtBearerDefaults.AuthenticationScheme)
    .Configure<IConfiguration>((options, config) =>
    {
        var configuredJwtKey = config["JwtSettings:SigningKey"];
        if (string.IsNullOrWhiteSpace(configuredJwtKey))
        {
            configuredJwtKey = "DEV-ONLY-32-BYTE-MINIMUM-SECRET-KEY-FOR-MAB-NET10!";
        }
        var jwtBytes = Encoding.UTF8.GetBytes(configuredJwtKey);
        if (jwtBytes.Length < 32)
        {
            jwtBytes = System.Security.Cryptography.SHA256.HashData(jwtBytes);
        }

        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidIssuer = config["JwtSettings:Issuer"] ?? "ManagedAgentBroker.API",
            ValidateAudience = true,
            ValidAudience = config["JwtSettings:Audience"] ?? "ManagedAgentBroker.Portal",
            ValidateIssuerSigningKey = true,
            IssuerSigningKey = new SymmetricSecurityKey(jwtBytes),
            ValidateLifetime = true,
            ClockSkew = TimeSpan.FromMinutes(1)
        };
    });

builder.Services.AddAuthorization();

// Register infrastructure (EF Core 10, Security, Intake, Compliance, Provisioning, SLA Daemon, Role Matrix)
builder.Services.AddInfrastructure(builder.Configuration);

var app = builder.Build();

app.UseMiddleware<CorrelationIdMiddleware>();
if (!app.Environment.IsDevelopment())
{
    app.UseExceptionHandler();
}
app.UseMiddleware<SecurityHeadersMiddleware>();

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

app.UseCors("AllowFrontend");
app.UseRateLimiter();
app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();

app.MapGet("/healthz", () => Results.Ok(new { status = "Healthy", runtime = ".NET 10", timestamp = DateTime.UtcNow }));

// Auto-initialize and seed database
using (var scope = app.Services.CreateScope())
{
    var services = scope.ServiceProvider;
    var logger = services.GetRequiredService<ILogger<Program>>();
    try
    {
        var context = services.GetRequiredService<ApplicationDbContext>();
        var seeder = services.GetRequiredService<DatabaseSeeder>();
        var roleMatrix = services.GetRequiredService<IRoleMatrixService>();

        await context.Database.EnsureCreatedAsync();
        await seeder.SeedAsync();
        await roleMatrix.EnsureSeededDefaultsAsync();
    }
    catch (Exception ex)
    {
        logger.LogWarning(ex, "Database auto-initialization skipped or deferred.");
    }
}

app.Run();

public partial class Program { }
