using System.ComponentModel.DataAnnotations;

namespace AssetManagement.Core.DTOs
{
    public class AssetCreateDto
    {
        [Required(ErrorMessage = "Asset name is required.")]
        [StringLength(100, MinimumLength = 2, ErrorMessage = "Asset name must be between 2 and 100 characters.")]
        public string Name { get; set; } = string.Empty;

        [Range(1, int.MaxValue, ErrorMessage = "A valid category must be selected.")]
        public int CategoryId { get; set; }

        [Required(ErrorMessage = "Serial number is required.")]
        [StringLength(50, MinimumLength = 2, ErrorMessage = "Serial number must be between 2 and 50 characters.")]
        public string SerialNumber { get; set; } = string.Empty;
    }
}