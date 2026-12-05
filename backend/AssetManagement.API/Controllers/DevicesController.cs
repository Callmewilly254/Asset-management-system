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
    [Route("api/devices")]
    [Authorize(Roles = "Admin")]
    public class DevicesController : ControllerBase
    {
        private readonly AppDbContext _context;

        public DevicesController(AppDbContext context)
        {
            _context = context;
        }

        // POST /api/devices
        [HttpPost]
        public async Task<ActionResult<DeviceCreatedDto>> Register(DeviceCreateDto request)
        {
            if (!Enum.TryParse<DeviceType>(request.DeviceType, ignoreCase: true, out var deviceType))
                return BadRequest(new { message = "Invalid device type. Must be 'Phone', 'GpsTracker' or 'BleTag'" });

            var assetExists = await _context.Assets.AnyAsync(a => a.Id == request.AssetId);
            if (!assetExists)
                return BadRequest(new { message = "The specified asset does not exist" });

            foreach (var imei in new[] { request.Imei1, request.Imei2 }.Where(i => i != null))
            {
                if (!DeviceKeyHelper.IsValidImei(imei!))
                    return BadRequest(new { message = $"IMEI {imei} is not valid (failed checksum)" });
            }

            if (request.Imei1 != null && request.Imei1 == request.Imei2)
                return BadRequest(new { message = "IMEI 1 and IMEI 2 must be different" });

            var imeis = new[] { request.Imei1, request.Imei2 }.Where(i => i != null).ToList();
            if (imeis.Count > 0)
            {
                var duplicate = await _context.TrackedDevices.AnyAsync(d =>
                    imeis.Contains(d.RegisteredImei1) || imeis.Contains(d.RegisteredImei2));

                if (duplicate)
                    return Conflict(new { message = "A device with this IMEI is already registered" });
            }

            var device = new TrackedDevice
            {
                AssetId = request.AssetId,
                DeviceType = deviceType,
                RegisteredImei1 = request.Imei1,
                RegisteredImei2 = request.Imei2,
                SerialNumber = request.SerialNumber,
                RegisteredIccid = request.Iccid,
                ApiKeyHash = "pending", // replaced below once the id exists
                Status = DeviceStatus.Active
            };

            _context.TrackedDevices.Add(device);
            await _context.SaveChangesAsync();

            var (fullKey, hash) = DeviceKeyHelper.Generate(device.Id);
            device.ApiKeyHash = hash;
            await _context.SaveChangesAsync();

            await _context.Entry(device).Reference(d => d.Asset).LoadAsync();

            return CreatedAtAction(nameof(GetById), new { id = device.Id }, ToCreatedDto(device, fullKey));
        }

        // GET /api/devices
        [HttpGet]
        public async Task<ActionResult<IEnumerable<DeviceDto>>> GetAll()
        {
            var devices = await _context.TrackedDevices
                .Include(d => d.Asset)
                .OrderByDescending(d => d.CreatedAt)
                .ToListAsync();

            return Ok(devices.Select(ToDto));
        }

        // NEW: GET /api/devices/search?q=  (serial number or IMEI of the device or its asset)
        [HttpGet("search")]
        public async Task<ActionResult<IEnumerable<DeviceDto>>> Search([FromQuery] string q)
        {
            if (string.IsNullOrWhiteSpace(q))
                return BadRequest(new { message = "Enter a serial number or IMEI to search for." });

            q = q.Trim();

            var devices = await _context.TrackedDevices
                .Include(d => d.Asset)
                .Where(d => d.RegisteredImei1 == q
                         || d.RegisteredImei2 == q
                         || d.SerialNumber == q
                         || d.Asset.SerialNumber == q)
                .OrderByDescending(d => d.CreatedAt)
                .ToListAsync();

            return Ok(devices.Select(ToDto));
        }

        // GET /api/devices/{id}
        [HttpGet("{id:int}")]
        public async Task<ActionResult<DeviceDto>> GetById(int id)
        {
            var device = await _context.TrackedDevices
                .Include(d => d.Asset)
                .FirstOrDefaultAsync(d => d.Id == id);

            if (device == null)
                return NotFound(new { message = "Device not found" });

            return Ok(ToDto(device));
        }

        // GET /api/devices/by-asset/{assetId}
        [HttpGet("by-asset/{assetId:int}")]
        public async Task<ActionResult<IEnumerable<DeviceDto>>> GetByAsset(int assetId)
        {
            var devices = await _context.TrackedDevices
                .Include(d => d.Asset)
                .Where(d => d.AssetId == assetId)
                .ToListAsync();

            return Ok(devices.Select(ToDto));
        }

        // POST /api/devices/{id}/rotate-key
        [HttpPost("{id:int}/rotate-key")]
        public async Task<ActionResult<DeviceCreatedDto>> RotateKey(int id)
        {
            var device = await _context.TrackedDevices
                .Include(d => d.Asset)
                .FirstOrDefaultAsync(d => d.Id == id);

            if (device == null)
                return NotFound(new { message = "Device not found" });

            var (fullKey, hash) = DeviceKeyHelper.Generate(device.Id);
            device.ApiKeyHash = hash;
            await _context.SaveChangesAsync();

            return Ok(ToCreatedDto(device, fullKey));
        }

        // GET /api/devices/{id}/locations?from=&to=&limit=
        [HttpGet("{id:int}/locations")]
        public async Task<ActionResult<IEnumerable<LocationPingDto>>> GetLocations(
            int id, DateTime? from, DateTime? to, int limit = 200)
        {
            if (!await _context.TrackedDevices.AnyAsync(d => d.Id == id))
                return NotFound(new { message = "Device not found" });

            limit = Math.Clamp(limit, 1, 1000);

            var query = _context.LocationPings.Where(p => p.DeviceId == id);
            if (from.HasValue) query = query.Where(p => p.RecordedAt >= from.Value);
            if (to.HasValue) query = query.Where(p => p.RecordedAt <= to.Value);

            var pings = await query
                .OrderByDescending(p => p.RecordedAt)
                .Take(limit)
                .Select(p => new LocationPingDto
                {
                    Id = p.Id,
                    Latitude = p.Latitude,
                    Longitude = p.Longitude,
                    AccuracyMeters = p.AccuracyMeters,
                    ReportedImei = p.ReportedImei,
                    ReportedIccid = p.ReportedIccid,
                    AttestationPassed = p.AttestationPassed,
                    RecordedAt = p.RecordedAt
                })
                .ToListAsync();

            return Ok(pings);
        }

        // GET /api/devices/{id}/alerts
        [HttpGet("{id:int}/alerts")]
        public async Task<IActionResult> GetAlerts(int id)
        {
            var alerts = await _context.Alerts
                .Where(a => a.DeviceId == id)
                .OrderByDescending(a => a.CreatedAt)
                .Select(a => new { a.Id, Type = a.Type.ToString(), a.Details, a.CreatedAt, a.ResolvedAt })
                .ToListAsync();

            return Ok(alerts);
        }

        private static DeviceDto ToDto(TrackedDevice d) => new()
        {
            Id = d.Id,
            AssetId = d.AssetId,
            AssetSerialNumber = d.Asset?.SerialNumber ?? string.Empty,
            DeviceType = d.DeviceType.ToString(),
            Imei1 = d.RegisteredImei1,
            Imei2 = d.RegisteredImei2,
            SerialNumber = d.SerialNumber,
            Iccid = d.RegisteredIccid,
            Status = d.Status.ToString(),
            LastSeenAt = d.LastSeenAt,
            CreatedAt = d.CreatedAt
        };

        private static DeviceCreatedDto ToCreatedDto(TrackedDevice d, string apiKey) => new()
        {
            Id = d.Id,
            AssetId = d.AssetId,
            AssetSerialNumber = d.Asset?.SerialNumber ?? string.Empty,
            DeviceType = d.DeviceType.ToString(),
            Imei1 = d.RegisteredImei1,
            Imei2 = d.RegisteredImei2,
            SerialNumber = d.SerialNumber,
            Iccid = d.RegisteredIccid,
            Status = d.Status.ToString(),
            LastSeenAt = d.LastSeenAt,
            CreatedAt = d.CreatedAt,
            ApiKey = apiKey
        };
    }
}