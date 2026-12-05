using System.Security.Cryptography;
using System.Text;
using AssetManagement.Core.Data;
using AssetManagement.Core.DTOs;
using AssetManagement.Core.Models;
using AssetManagement.Core.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace AssetManagement.API.Controllers
{
    [ApiController]
    [Route("api/telemetry")]
    [AllowAnonymous] // trackers use a device key, not a user JWT
    public class TelemetryController : ControllerBase
    {
        private readonly AppDbContext _context;

        public TelemetryController(AppDbContext context)
        {
            _context = context;
        }

        // POST /api/telemetry
        [HttpPost]
        public async Task<IActionResult> Ingest(
            [FromHeader(Name = "X-Device-Key")] string? deviceKey,
            TelemetryDto request)
        {
            var device = await AuthenticateDeviceAsync(deviceKey);
            if (device == null)
                return Unauthorized(new { message = "Invalid device key" });

            if (device.Status == DeviceStatus.Retired)
                return StatusCode(403, new { message = "Device is retired" });

            var now = DateTime.UtcNow;

            _context.LocationPings.Add(new LocationPing
            {
                DeviceId = device.Id,
                Latitude = request.Latitude,
                Longitude = request.Longitude,
                AccuracyMeters = request.AccuracyMeters,
                ReportedImei = request.Imei,
                ReportedIccid = request.Iccid,
                AttestationPassed = request.AttestationPassed,
                RecordedAt = now
            });

            device.LastSeenAt = now;

            await CheckTamperAsync(device, request);
            await _context.SaveChangesAsync();

            return Accepted();
        }

        // Finds the device from "{id}.{secret}" and checks the secret's hash
        private async Task<TrackedDevice?> AuthenticateDeviceAsync(string? deviceKey)
        {
            if (string.IsNullOrWhiteSpace(deviceKey)) return null;

            var parts = deviceKey.Split('.', 2);
            if (parts.Length != 2 || !int.TryParse(parts[0], out var deviceId)) return null;

            var device = await _context.TrackedDevices.FirstOrDefaultAsync(d => d.Id == deviceId);
            if (device == null) return null;

            var expected = Encoding.UTF8.GetBytes(device.ApiKeyHash);
            var actual = Encoding.UTF8.GetBytes(DeviceKeyHelper.HashSecret(parts[1]));

            // Constant-time comparison avoids leaking how much of the hash matched
            return CryptographicOperations.FixedTimeEquals(expected, actual) ? device : null;
        }

        private async Task CheckTamperAsync(TrackedDevice device, TelemetryDto request)
        {
            // IMEI: the reported one must match either registered slot
            if (request.Imei != null &&
                (device.RegisteredImei1 != null || device.RegisteredImei2 != null) &&
                request.Imei != device.RegisteredImei1 &&
                request.Imei != device.RegisteredImei2)
            {
                await RaiseAlertAsync(device, AlertType.ImeiMismatch,
                    $"Reported IMEI {request.Imei} does not match the registered IMEI(s)");
            }

            // SIM swap: reported ICCID differs from the registered one
            if (request.Iccid != null &&
                device.RegisteredIccid != null &&
                request.Iccid != device.RegisteredIccid)
            {
                await RaiseAlertAsync(device, AlertType.SimChange,
                    $"Reported ICCID {request.Iccid} does not match the registered SIM");
            }

            // Failed hardware attestation: firmware may be modified
            if (request.AttestationPassed == false)
            {
                await RaiseAlertAsync(device, AlertType.AttestationFailed,
                    "Device failed hardware attestation");
            }
        }

        // One open alert per type per device, so a tampered device doesn't flood the table
        private async Task RaiseAlertAsync(TrackedDevice device, AlertType type, string details)
        {
            var alreadyOpen = await _context.Alerts.AnyAsync(a =>
                a.DeviceId == device.Id && a.Type == type && a.ResolvedAt == null);

            if (alreadyOpen) return;

            _context.Alerts.Add(new Alert
            {
                DeviceId = device.Id,
                Type = type,
                Details = details
            });
        }
    }
}