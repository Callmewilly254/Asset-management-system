using System.ComponentModel.DataAnnotations;

namespace AssetManagement.Core.DTOs
{
    public class DepartmentDto
    {
        public int Id { get; set; }
        public string Name { get; set; } = string.Empty;
    }

    public class DepartmentCreateDto
    {
        [Required(ErrorMessage = "Department name is required.")]
        [StringLength(50, MinimumLength = 2, ErrorMessage = "Department name must be between 2 and 50 characters.")]
        public string Name { get; set; } = string.Empty;
    }
}