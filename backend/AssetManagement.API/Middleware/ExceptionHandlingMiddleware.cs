using System.Net;
using System.Text.Json;
using Microsoft.EntityFrameworkCore;

namespace AssetManagement.API.Middleware
{
    public class ExceptionHandlingMiddleware
    {
        private readonly RequestDelegate _next;
        private readonly ILogger<ExceptionHandlingMiddleware> _logger;

        public ExceptionHandlingMiddleware(RequestDelegate next, ILogger<ExceptionHandlingMiddleware> logger)
        {
            _next = next;
            _logger = logger;
        }

        public async Task InvokeAsync(HttpContext context)
        {
            try
            {
                await _next(context);
            }
            catch (Exception ex)
            {
                // Log the full details server-side only — never sent to the client.
                _logger.LogError(ex, "Unhandled exception on {Method} {Path}", context.Request.Method, context.Request.Path);

                var (statusCode, message) = MapException(ex);

                context.Response.ContentType = "application/json";
                context.Response.StatusCode = statusCode;

                var payload = JsonSerializer.Serialize(new { message });
                await context.Response.WriteAsync(payload);
            }
        }

        private static (int statusCode, string message) MapException(Exception ex)
        {
            // A duplicate key / unique constraint violation (e.g. serial number already exists)
            if (ex is DbUpdateException && ex.InnerException?.Message.Contains("duplicate key", StringComparison.OrdinalIgnoreCase) == true)
            {
                return ((int)HttpStatusCode.Conflict, "A record with this value already exists.");
            }

            // Any other database save failure
            if (ex is DbUpdateException)
            {
                return ((int)HttpStatusCode.BadRequest, "Could not save changes. Please check your input and try again.");
            }

            // Fallback for anything unexpected
            return ((int)HttpStatusCode.InternalServerError, "Something went wrong. Please try again later.");
        }
    }
}