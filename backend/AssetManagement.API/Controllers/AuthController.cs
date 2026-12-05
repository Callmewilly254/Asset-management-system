using AssetManagement.Core.Data;
using AssetManagement.Core.DTOs;
using AssetManagement.Core.Models;
using AssetManagement.Core.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace AssetManagement.API.Controllers
{
    [ApiController]
    [Route("api/auth")]
    public class AuthController : ControllerBase
    {
        private readonly AppDbContext _context;
        private readonly ITokenService _tokenService;
        private readonly PasswordHasher<User> _passwordHasher = new();

        public AuthController(AppDbContext context, ITokenService tokenService)
        {
            _context = context;
            _tokenService = tokenService;
        }

        // POST /api/auth/login
        [AllowAnonymous]
        [HttpPost("login")]
        public async Task<ActionResult<LoginResponseDto>> Login(LoginRequestDto request)
        {
            var user = await _context.Users
                .FirstOrDefaultAsync(u => u.Email == request.Email);

            if (user == null)
                return Unauthorized(new { message = "Invalid email or password" });

            // Check the password first so the response never reveals
            // whether an email exists or is deactivated.
            var result = _passwordHasher.VerifyHashedPassword(user, user.PasswordHash, request.Password);

            if (result == PasswordVerificationResult.Failed)
                return Unauthorized(new { message = "Invalid email or password" });

            if (!user.IsActive)
                return Unauthorized(new { message = "This account has been deactivated" });

            var token = _tokenService.GenerateToken(user);

            return Ok(new LoginResponseDto
            {
                Token = token,
                Email = user.Email,
                FullName = user.FullName,
                Role = user.Role.ToString()
            });
        }

        // POST /api/auth/register
        // NORMAL STATE: Admin-only. Accounts are created by an administrator.
        // BOOTSTRAP: [AllowAnonymous] below is TEMPORARY, only to create the first Admin.
        // After creating it, delete [AllowAnonymous] and uncomment the [Authorize] line.
        //[AllowAnonymous]
               [Authorize(Roles = "Admin")]
        [HttpPost("register")]
        public async Task<ActionResult<UserDto>> Register(UserCreateDto request)
        {
            var existingUser = await _context.Users
                .FirstOrDefaultAsync(u => u.Email == request.Email);

            if (existingUser != null)
                return Conflict(new { message = "A user with this email already exists" });

            if (!Enum.TryParse<UserRole>(request.Role, ignoreCase: true, out var role))
                return BadRequest(new { message = "Invalid role. Must be 'Admin' or 'Staff'" });

            if (request.DepartmentId.HasValue)
            {
                var departmentExists = await _context.Departments
                    .AnyAsync(d => d.Id == request.DepartmentId.Value);

                if (!departmentExists)
                    return BadRequest(new { message = "The specified department does not exist" });
            }

            var user = new User
            {
                FullName = request.FullName,
                Email = request.Email,
                Role = role,
                DepartmentId = request.DepartmentId,
                IsActive = true
            };

            user.PasswordHash = _passwordHasher.HashPassword(user, request.Password);

            _context.Users.Add(user);
            await _context.SaveChangesAsync();

            return CreatedAtAction(nameof(Register), new UserDto
            {
                Id = user.Id,
                FullName = user.FullName,
                Email = user.Email,
                Role = user.Role.ToString(),
                IsActive = user.IsActive,
                DepartmentId = user.DepartmentId,
                CreatedAt = user.CreatedAt
            });
        }

        // POST /api/auth/logout
        [HttpPost("logout")]
        [Authorize]
        public IActionResult Logout()
        {
            return Ok(new { message = "Logged out successfully" });
        }
    }
}