using System.Security.Claims;
using AssetManagement.Core.Data;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace AssetManagement.API.Controllers
{
    [ApiController]
    [Route("api/users/me")]
    [Authorize]
    public class ProfileController : ControllerBase
    {
        private readonly AppDbContext _context;
        private readonly PasswordHasher<AssetManagement.Core.Models.User> _passwordHasher = new();

        public ProfileController(AppDbContext context)
        {
            _context = context;
        }

        public class ProfileDto
        {
            public int Id { get; set; }
            public string FullName { get; set; } = string.Empty;
            public string Email { get; set; } = string.Empty;
            public string Role { get; set; } = string.Empty;
        }

        public class UpdateProfileDto
        {
            public string FullName { get; set; } = string.Empty;
        }

        public class ChangePasswordDto
        {
            public string CurrentPassword { get; set; } = string.Empty;
            public string NewPassword { get; set; } = string.Empty;
        }

        private int GetCurrentUserId()
        {
            var idClaim = User.FindFirstValue(ClaimTypes.NameIdentifier);
            return int.Parse(idClaim!);
        }

        [HttpGet]
        public async Task<ActionResult<ProfileDto>> GetMyProfile()
        {
            var user = await _context.Users.FindAsync(GetCurrentUserId());
            if (user == null)
                return NotFound();

            return Ok(new ProfileDto
            {
                Id = user.Id,
                FullName = user.FullName,
                Email = user.Email,
                Role = user.Role.ToString()
            });
        }

        [HttpPut]
        public async Task<IActionResult> UpdateMyProfile(UpdateProfileDto dto)
        {
            var user = await _context.Users.FindAsync(GetCurrentUserId());
            if (user == null)
                return NotFound();

            user.FullName = dto.FullName;
            await _context.SaveChangesAsync();
            return NoContent();
        }

        [HttpPost("change-password")]
        public async Task<IActionResult> ChangePassword(ChangePasswordDto dto)
        {
            var user = await _context.Users.FindAsync(GetCurrentUserId());
            if (user == null)
                return NotFound();

            var verifyResult = _passwordHasher.VerifyHashedPassword(user, user.PasswordHash, dto.CurrentPassword);
            if (verifyResult == PasswordVerificationResult.Failed)
                return BadRequest("Current password is incorrect.");

            user.PasswordHash = _passwordHasher.HashPassword(user, dto.NewPassword);
            await _context.SaveChangesAsync();
            return NoContent();
        }
    }
}