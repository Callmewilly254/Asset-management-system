using AssetManagement.Core.Data;
using AssetManagement.Core.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace AssetManagement.API.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize]
    public class LifecycleController : ControllerBase
    {
        private readonly AppDbContext _context;
        public LifecycleController(AppDbContext context) => _context = context;

        public record ReturnDto(string Reason, bool Working, string? IssueDescription, int? ReplacementAssetId);
        public record ConditionDto(bool IsNew);

        // Return an asset: working fine or has an issue, with an optional replacement
        [HttpPut("assignments/{id:int}/return")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> ReturnAssignment(int id, ReturnDto dto)
        {
            if (string.IsNullOrWhiteSpace(dto.Reason))
                return BadRequest("Please choose a reason for the return.");
            if (!dto.Working && string.IsNullOrWhiteSpace(dto.IssueDescription))
                return BadRequest("Please describe the issue.");

            var assignment = await _context.AssetAssignments
                .Include(a => a.Asset)
                .FirstOrDefaultAsync(a => a.Id == id);
            if (assignment == null) return NotFound("Assignment not found.");
            if (assignment.ReturnedDate != null) return Conflict("This asset has already been returned.");

            Asset? replacement = null;
            if (dto.ReplacementAssetId.HasValue)
            {
                replacement = await _context.Assets.FirstOrDefaultAsync(a => a.Id == dto.ReplacementAssetId.Value);
                if (replacement == null) return NotFound("Replacement asset not found.");
                if (replacement.Id == assignment.AssetId) return BadRequest("The replacement must be a different asset.");
                if (replacement.Status != AssetStatus.Available) return Conflict("The replacement asset is not available.");
            }

            await using var tx = await _context.Database.BeginTransactionAsync();

            assignment.ReturnedDate = DateTime.UtcNow;
            assignment.ReturnReason = dto.Reason.Trim();
            assignment.ReturnedWorking = dto.Working;
            assignment.ReturnIssueDescription = dto.Working ? null : dto.IssueDescription!.Trim();

            if (dto.Working)
            {
                assignment.Asset.Status = AssetStatus.Available;
            }
            else
            {
                // Set aside so it is easy to find until it goes to the technician
                assignment.Asset.Status = AssetStatus.AwaitingMaintenance;
                _context.MaintenanceRecords.Add(new MaintenanceRecord
                {
                    AssetId = assignment.AssetId,
                    AssignmentId = assignment.Id,
                    IssueDescription = dto.IssueDescription!.Trim()
                });
            }
            await _context.SaveChangesAsync();

            int? replacementAssignmentId = null;
            if (replacement != null)
            {
                var next = new AssetAssignment
                {
                    AssetId = replacement.Id,
                    UserId = assignment.UserId,
                    AssignedDate = DateTime.UtcNow
                };
                replacement.Status = AssetStatus.Assigned;
                _context.AssetAssignments.Add(next);
                await _context.SaveChangesAsync();   // records New / Not new for the replacement

                assignment.ReplacementAssignmentId = next.Id;
                await _context.SaveChangesAsync();
                replacementAssignmentId = next.Id;
            }

            await tx.CommitAsync();
            return Ok(new { replacementAssignmentId });
        }

        // Mark an asset as new or not new (used when registering or editing)
        [HttpPut("assets/{id:int}/condition")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> SetCondition(int id, ConditionDto dto)
        {
            var asset = await _context.Assets.FindAsync(id);
            if (asset == null) return NotFound();

            asset.IsNew = dto.IsNew;
            await _context.SaveChangesAsync();
            return NoContent();
        }

        // New / not new and disposal info for every asset (the Assets list uses this)
        [HttpGet("assets/flags")]
        public async Task<IActionResult> Flags()
        {
            var list = await _context.Assets
                .Select(a => new { a.Id, a.IsNew, a.DisposedAt, a.DisposalReason })
                .ToListAsync();
            return Ok(list);
        }

        // Full life of one asset: who had it, returns, issues, maintenance
        [HttpGet("assets/{id:int}/history")]
        public async Task<IActionResult> History(int id)
        {
            var asset = await _context.Assets.FirstOrDefaultAsync(a => a.Id == id);
            if (asset == null) return NotFound();

            var assignments = await _context.AssetAssignments
                .Where(a => a.AssetId == id)
                .OrderByDescending(a => a.AssignedDate)
                .Select(a => new
                {
                    a.Id,
                    UserName = a.User.FullName,
                    a.AssignedDate,
                    a.ReturnedDate,
                    a.AssetWasNewWhenIssued,
                    a.ReturnReason,
                    a.ReturnedWorking,
                    a.ReturnIssueDescription,
                    a.ReplacementAssignmentId
                })
                .ToListAsync();

            var maintenanceRows = await _context.MaintenanceRecords
                .Where(m => m.AssetId == id)
                .OrderByDescending(m => m.ReportedAt)
                .ToListAsync();

            var maintenance = maintenanceRows.Select(m => new
            {
                m.Id,
                Status = m.Status.ToString(),
                m.IssueDescription,
                m.ReportedAt,
                m.SentAt,
                m.CarrierName,
                m.Destination,
                m.ExpectedBackAt,
                m.CompletedAt,
                m.OutcomeNotes
            });

            return Ok(new
            {
                asset = new
                {
                    asset.Id,
                    asset.Name,
                    asset.SerialNumber,
                    Status = asset.Status.ToString(),
                    asset.IsNew,
                    asset.DateAdded,
                    asset.DisposedAt,
                    asset.DisposalReason
                },
                assignments,
                maintenance
            });
        }
    }
}