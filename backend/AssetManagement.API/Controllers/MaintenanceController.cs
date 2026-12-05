using AssetManagement.Core.Data;
using AssetManagement.Core.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace AssetManagement.API.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize(Roles = "Admin")]
    public class MaintenanceController : ControllerBase
    {
        private readonly AppDbContext _context;
        public MaintenanceController(AppDbContext context) => _context = context;

        public record QueueDto(int AssetId, string IssueDescription);
        public record SendDto(string CarrierName, string Destination, DateTime? ExpectedBackAt);
        public record CompleteDto(bool Repaired, string? Notes);
        public record DisposeDto(string Reason);

        // GET /api/Maintenance?status=AwaitingTechnician
        [HttpGet]
        public async Task<IActionResult> GetAll([FromQuery] MaintenanceStatus? status)
        {
            var query = _context.Set<MaintenanceRecord>().Include(m => m.Asset).AsQueryable();
            if (status.HasValue) query = query.Where(m => m.Status == status.Value);

            var list = await query.OrderByDescending(m => m.ReportedAt).Select(m => new
            {
                m.Id, m.AssetId,
                AssetName = m.Asset.Name,
                m.Asset.SerialNumber,
                m.Status, m.IssueDescription, m.ReportedAt,
                m.SentAt, m.CarrierName, m.Destination, m.ExpectedBackAt,
                m.CompletedAt, m.OutcomeNotes
            }).ToListAsync();

            return Ok(list);
        }

        // Set an available asset aside for the technician
        [HttpPost]
        public async Task<IActionResult> Queue(QueueDto dto)
        {
            if (string.IsNullOrWhiteSpace(dto.IssueDescription))
                return BadRequest("Please describe the issue.");

            var asset = await _context.Set<Asset>().FindAsync(dto.AssetId);
            if (asset == null) return NotFound("Asset not found.");
            if (asset.Status != AssetStatus.Available)
                return Conflict("Only an available asset can be set aside. Return it first if someone has it.");

            asset.Status = AssetStatus.AwaitingMaintenance;
            _context.Set<MaintenanceRecord>().Add(new MaintenanceRecord
            {
                AssetId = asset.Id,
                IssueDescription = dto.IssueDescription.Trim()
            });
            await _context.SaveChangesAsync();
            return Ok();
        }

        // Sent to the technician: record the carrier and where it went
        [HttpPut("{id:int}/send")]
        public async Task<IActionResult> Send(int id, SendDto dto)
        {
            if (string.IsNullOrWhiteSpace(dto.CarrierName) || string.IsNullOrWhiteSpace(dto.Destination))
                return BadRequest("Carrier and destination are required.");

            var record = await _context.Set<MaintenanceRecord>().Include(m => m.Asset)
                .FirstOrDefaultAsync(m => m.Id == id);
            if (record == null) return NotFound();
            if (record.Status != MaintenanceStatus.AwaitingTechnician)
                return Conflict("This asset is not waiting for the technician.");

            record.Status = MaintenanceStatus.WithTechnician;
            record.SentAt = DateTime.UtcNow;
            record.CarrierName = dto.CarrierName.Trim();
            record.Destination = dto.Destination.Trim();
            record.ExpectedBackAt = dto.ExpectedBackAt;
            record.Asset.Status = AssetStatus.UnderMaintenance;

            await _context.SaveChangesAsync();
            return Ok();
        }

        // Back from the technician: repaired, or cannot be repaired (disposed)
        [HttpPut("{id:int}/complete")]
        public async Task<IActionResult> Complete(int id, CompleteDto dto)
        {
            var record = await _context.Set<MaintenanceRecord>().Include(m => m.Asset)
                .FirstOrDefaultAsync(m => m.Id == id);
            if (record == null) return NotFound();
            if (record.Status != MaintenanceStatus.WithTechnician)
                return Conflict("This asset has not been sent to the technician yet.");

            record.CompletedAt = DateTime.UtcNow;
            record.OutcomeNotes = dto.Notes?.Trim();

            if (dto.Repaired)
            {
                record.Status = MaintenanceStatus.Repaired;
                record.Asset.Status = AssetStatus.Available;
                record.Asset.IsNew = false;   // a repaired asset is no longer new
            }
            else
            {
                record.Status = MaintenanceStatus.CannotBeRepaired;
                record.Asset.Status = AssetStatus.Disposed;
                record.Asset.DisposedAt = DateTime.UtcNow;
                record.Asset.DisposalReason = "Could not be repaired" +
                    (string.IsNullOrWhiteSpace(dto.Notes) ? "" : $": {dto.Notes.Trim()}");
            }

            await _context.SaveChangesAsync();
            return Ok();
        }

        // Dispose of an asset directly (history is kept)
        [HttpPost("/api/Assets/{id:int}/dispose")]
        public async Task<IActionResult> Dispose(int id, DisposeDto dto)
        {
            if (string.IsNullOrWhiteSpace(dto.Reason))
                return BadRequest("Please give a reason for disposal.");

            var asset = await _context.Set<Asset>().FindAsync(id);
            if (asset == null) return NotFound();
            if (asset.Status == AssetStatus.Disposed)
                return Conflict("This asset is already disposed.");
            if (asset.Status == AssetStatus.Assigned)
                return Conflict("This asset is assigned. Return it first.");

            // Close any open maintenance record so it cannot bring the asset back
            var open = await _context.Set<MaintenanceRecord>()
                .Where(m => m.AssetId == id &&
                    (m.Status == MaintenanceStatus.AwaitingTechnician ||
                     m.Status == MaintenanceStatus.WithTechnician))
                .ToListAsync();
            foreach (var m in open)
            {
                m.Status = MaintenanceStatus.CannotBeRepaired;
                m.CompletedAt = DateTime.UtcNow;
                m.OutcomeNotes = "Disposed: " + dto.Reason.Trim();
            }

            asset.Status = AssetStatus.Disposed;
            asset.DisposedAt = DateTime.UtcNow;
            asset.DisposalReason = dto.Reason.Trim();
            await _context.SaveChangesAsync();
            return Ok();
        }
    }
}