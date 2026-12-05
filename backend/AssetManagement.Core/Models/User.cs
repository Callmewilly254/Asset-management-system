using System;
using System.Collections.Generic;

namespace AssetManagement.Core.Models
{
    public enum UserRole
    {
        Admin,
        Staff
    }

    public class User
    {
        public int Id { get; set; }
        public string FullName { get; set; } = string.Empty;
        public string Email { get; set; } = string.Empty;
        public string PasswordHash { get; set; } = string.Empty;
        public UserRole Role { get; set; } = UserRole.Staff;
        public bool IsActive { get; set; } = true; // false = departed/deactivated, but assignment history is preserved
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

        // Optional — not every user needs to belong to a department.
        public int? DepartmentId { get; set; }
        public Department? Department { get; set; }

        public ICollection<AssetAssignment> AssetAssignments { get; set; } = new List<AssetAssignment>();
    }
}