using System;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Http;

namespace ManagedAgentBroker.API.Middleware;

/// <summary>
/// Enforces SECURITY-04 HTTP security response headers on all ASP.NET Core MVC Web API endpoints.
/// </summary>
public class SecurityHeadersMiddleware
{
    private readonly RequestDelegate _next;

    public SecurityHeadersMiddleware(RequestDelegate next)
    {
        _next = next;
    }

    public async Task InvokeAsync(HttpContext context)
    {
        context.Response.OnStarting(() =>
        {
            var headers = context.Response.Headers;
            headers["X-Content-Type-Options"] = "nosniff";
            headers["X-Frame-Options"] = "DENY";
            headers["Referrer-Policy"] = "strict-origin-when-cross-origin";
            headers["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains";
            if (!headers.ContainsKey("Content-Security-Policy"))
            {
                headers["Content-Security-Policy"] = "default-src 'none'; frame-ancestors 'none'";
            }
            return Task.CompletedTask;
        });

        await _next(context);
    }
}
