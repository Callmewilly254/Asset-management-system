using System;
using System.ComponentModel.DataAnnotations;

namespace AssetManagement.Core.DTOs
{
    public class AssignmentDto
    {
        public int Id { get; set; }
        public int AssetId { get; set; }
        public string AssetName { get; set; } = string.Empty;
        public int UserId { get; set; }
        public string UserName { get; set; } = string.Empty;
        public DateTime AssignedDate { get; set; }
        public DateTime? ReturnedDate { get; set; }
        public bool IsActive { get; set; }
            public bool AssetWasNewWhenIssued { get; set; }
    public string? ReturnReason { get; set; }
    public bool? ReturnedWorking { get; set; }
    public string? ReturnIssueDescription { get; set; }
    }

    public class AssignmentCreateDto
    {
        [Range(1, int.MaxValue, ErrorMessage = "A valid asset must be selected.")]
        public int AssetId { get; set; }

        [Range(1, int.MaxValue, ErrorMessage = "A valid user must be selected.")]
        public int UserId { get; set; }
    }
}