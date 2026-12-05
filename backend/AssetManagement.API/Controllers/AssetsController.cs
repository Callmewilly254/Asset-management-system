using AssetManagement.Core.Data;
using AssetManagement.Core.DTOs;
using AssetManagement.Core.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace AssetManagement.API.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class AssetsController : ControllerBase
    {
        private readonly AppDbContext _context;

        public AssetsController(AppDbContext context)
        {
            _context = context;
        }

        [Authorize]
        [HttpGet]
        public async Task<ActionResult<IEnumerable<AssetDto>>> GetAssets()
        {
            var assets = await _context.Assets
                .Include(a => a.Category)
                .Select(a => new AssetDto
                {
                    Id = a.Id,
                    Name = a.Name,
                    CategoryId = a.CategoryId,
                    CategoryName = a.Category.Name,
                    SerialNumber = a.SerialNumber,
                    Status = a.Status.ToString(),
                    DateAdded = a.DateAdded
                })
                .ToListAsync();

            return Ok(assets);
        }

        [Authorize]
        [HttpGet("{id}")]
        public async Task<ActionResult<AssetDto>> GetAsset(int id)
        {
            var asset = await _context.Assets
                .Include(a => a.Category)
                .FirstOrDefaultAsync(a => a.Id == id);

            if (asset == null)
                return NotFound();

            return Ok(new AssetDto
            {
                Id = asset.Id,
                Name = asset.Name,
                CategoryId = asset.CategoryId,
                CategoryName = asset.Category.Name,
                SerialNumber = asset.SerialNumber,
                Status = asset.Status.ToString(),
                DateAdded = asset.DateAdded
            });
        }

        [Authorize(Roles = "Admin")]
        [HttpPost]
        public async Task<ActionResult<AssetDto>> CreateAsset(AssetCreateDto dto)
        {
            var category = await _context.Categories.FindAsync(dto.CategoryId);
            if (category == null)
                return BadRequest($"Category {dto.CategoryId} does not exist.");

            var asset = new Asset
            {
                Name = dto.Name,
                CategoryId = dto.CategoryId,
                SerialNumber = dto.SerialNumber,
                Status = AssetStatus.Available,
                IsNew = true,                       // CHANGED: registered as new; the form can mark it "not new"
                DateAdded = DateTime.UtcNow
            };

            _context.Assets.Add(asset);
            await _context.SaveChangesAsync();

            var resultDto = new AssetDto
            {
                Id = asset.Id,
                Name = asset.Name,
                CategoryId = asset.CategoryId,
                CategoryName = category.Name,
                SerialNumber = asset.SerialNumber,
                Status = asset.Status.ToString(),
                DateAdded = asset.DateAdded
            };

            return CreatedAtAction(nameof(GetAsset), new { id = asset.Id }, resultDto);
        }

        [Authorize(Roles = "Admin")]
        [HttpPut("{id}")]
        public async Task<IActionResult> UpdateAsset(int id, AssetCreateDto dto)
        {
            var asset = await _context.Assets.FindAsync(id);
            if (asset == null)
                return NotFound();

            // CHANGED: a disposed asset is a closed record
            if (asset.Status == AssetStatus.Disposed)
                return Conflict("This asset has been disposed of and can no longer be edited.");

            var categoryExists = await _context.Categories.AnyAsync(c => c.Id == dto.CategoryId);
            if (!categoryExists)
                return BadRequest($"Category {dto.CategoryId} does not exist.");

            asset.Name = dto.Name;
            asset.CategoryId = dto.CategoryId;
            asset.SerialNumber = dto.SerialNumber;

            await _context.SaveChangesAsync();

            return NoContent();
        }

        // Only for assets registered by mistake. Normal end of life is Dispose,
        // which keeps every record.
        [Authorize(Roles = "Admin")]
        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteAsset(int id)
        {
            var asset = await _context.Assets.FindAsync(id);
            if (asset == null)
                return NotFound();

            // CHANGED: protect the history of disposed assets
            if (asset.Status == AssetStatus.Disposed)
                return Conflict("Disposed assets are kept for the records and cannot be deleted.");

            _context.Assets.Remove(asset);

            try
            {
                await _context.SaveChangesAsync();
            }
            catch (DbUpdateException)
            {
                return Conflict("This asset has assignment, maintenance or tracking history and cannot be deleted. Use Dispose instead.");
            }

            return NoContent();
        }
    }
}