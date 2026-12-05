using AssetManagement.Core.Models;

namespace AssetManagement.Core.Services
{
    public interface ITokenService
    {
        // Issues a signed JWT containing the user's id, email, and role.
        // Call this from the Login endpoint once a user's credentials are verified.
        string GenerateToken(User user);
    }
}