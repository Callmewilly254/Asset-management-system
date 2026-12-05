using AssetManagement.Core.Data;
using AssetManagement.Core.DTOs;
using AssetManagement.Core.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;

namespace AssetManagement.API.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize]
    public class AssignmentsController : ControllerBase
    {
        private readonly AppDbContext _context;

        public AssignmentsController(AppDbContext context)
        {
            _context = context;
        }

        private IQueryable<AssignmentDto> ProjectToDto()
        {
            return _context.AssetAssignments
                .Include(aa => aa.Asset)
                .Include(aa => aa.User)
                .Select(aa => new AssignmentDto
                {
                    Id = aa.Id,
                    AssetId = aa.AssetId,
                    AssetName = aa.Asset.Name,
                    UserId = aa.UserId,
                    UserName = aa.User.FullName,
                    AssignedDate = aa.AssignedDate,
                    ReturnedDate = aa.ReturnedDate,
                    IsActive = aa.ReturnedDate == null
                });
        }

        private int CurrentUserId =>
            int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)
                ?? throw new InvalidOperationException("User id claim missing."));

        private bool IsAdmin => User.IsInRole("Admin");

        [Authorize(Roles = "Admin")]
        [HttpGet]
        public async Task<ActionResult<IEnumerable<AssignmentDto>>> GetAssignments()
        {
            var assignments = await ProjectToDto()
                .OrderByDescending(a => a.AssignedDate)
                .ToListAsync();
            return Ok(assignments);
        }

        [Authorize(Roles = "Admin")]
        [HttpGet("active")]
        public async Task<ActionResult<IEnumerable<AssignmentDto>>> GetActiveAssignments()
        {
            var assignments = await ProjectToDto()
                .Where(a => a.IsActive)
                .OrderByDescending(a => a.AssignedDate)
                .ToListAsync();
            return Ok(assignments);
        }

        [Authorize(Roles = "Admin")]
        [HttpGet("asset/{assetId}")]
        public async Task<ActionResult<IEnumerable<AssignmentDto>>> GetAssignmentsForAsset(int assetId)
        {
            var assignments = await ProjectToDto()
                .Where(a => a.AssetId == assetId)
                .OrderByDescending(a => a.AssignedDate)
                .ToListAsync();
            return Ok(assignments);
        }

        [HttpGet("my")]
        public async Task<ActionResult<IEnumerable<AssignmentDto>>> GetMyAssignments()
        {
            var assignments = await ProjectToDto()
                .Where(a => a.UserId == CurrentUserId)
                .OrderByDescending(a => a.AssignedDate)
                .ToListAsync();
            return Ok(assignments);
        }

        [HttpGet("user/{userId}")]
        public async Task<ActionResult<IEnumerable<AssignmentDto>>> GetAssignmentsForUser(int userId)
        {
            if (!IsAdmin && userId != CurrentUserId)
                return Forbid();

            var assignments = await ProjectToDto()
                .Where(a => a.UserId == userId)
                .OrderByDescending(a => a.AssignedDate)
                .ToListAsync();
            return Ok(assignments);
        }

        [Authorize(Roles = "Admin")]
        [HttpPost]
        public async Task<ActionResult<AssignmentDto>> CreateAssignment(AssignmentCreateDto dto)
        {
            // Wrap the check-then-act sequence in a transaction so two concurrent
            // requests for the same asset can't both pass the "is it free?" check.
            using var transaction = await _context.Database.BeginTransactionAsync();

            var asset = await _context.Assets.FindAsync(dto.AssetId);
            if (asset == null)
                return NotFound($"Asset {dto.AssetId} not found.");

            var user = await _context.Users.FindAsync(dto.UserId);
            if (user == null)
                return NotFound($"User {dto.UserId} not found.");

            // Asset must actually be available - blocks assigning something
            // that's under repair, retired, lost, etc.
            if (asset.Status != AssetStatus.Available)
                return Conflict($"Asset '{asset.Name}' is not available for assignment (current status: {asset.Status}).");

            var alreadyActive = await _context.AssetAssignments
                .AnyAsync(aa => aa.AssetId == dto.AssetId && aa.ReturnedDate == null);
            if (alreadyActive)
                return Conflict("This asset is already assigned to someone and hasn't been returned yet.");

            var assignment = new AssetAssignment
            {
                AssetId = dto.AssetId,
                UserId = dto.UserId,
                AssignedDate = DateTime.UtcNow,
                ReturnedDate = null
            };

            _context.AssetAssignments.Add(assignment);
            asset.Status = AssetStatus.Assigned;

            await _context.SaveChangesAsync();
            await transaction.CommitAsync();

            var resultDto = new AssignmentDto
            {
                Id = assignment.Id,
                AssetId = asset.Id,
                AssetName = asset.Name,
                UserId = user.Id,
                UserName = user.FullName,
                AssignedDate = assignment.AssignedDate,
                ReturnedDate = null,
                IsActive = true
            };

            return CreatedAtAction(nameof(GetAssignmentsForAsset), new { assetId = asset.Id }, resultDto);
        }

        [HttpPut("{id}/return")]
        public async Task<IActionResult> ReturnAssignment(int id)
        {
            var assignment = await _context.AssetAssignments
                .Include(aa => aa.Asset)
                .FirstOrDefaultAsync(aa => aa.Id == id);

            if (assignment == null)
                return NotFound();

            if (!IsAdmin && assignment.UserId != CurrentUserId)
                return Forbid();

            if (assignment.ReturnedDate != null)
                return BadRequest("This assignment was already marked as returned.");

            assignment.ReturnedDate = DateTime.UtcNow;

            // Only reset to Available if it wasn't flagged as damaged/lost while out.
            // Otherwise a return would silently erase that flag.
            if (assignment.Asset.Status == AssetStatus.Assigned)
                assignment.Asset.Status = AssetStatus.Available;

            await _context.SaveChangesAsync();
            return NoContent();
        }
    }
}