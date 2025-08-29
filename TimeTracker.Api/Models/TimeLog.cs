using System.ComponentModel.DataAnnotations.Schema;

namespace TimeTracker.Api.Models;

public class TimeLog
{
    public int Id { get; set; }
    public int UserId { get; set; }
    public User? User { get; set; }

    public DateTime StartUtc { get; set; }
    public DateTime? EndUtc { get; set; }

    [NotMapped]
    public TimeSpan? Duration => EndUtc.HasValue ? EndUtc.Value - StartUtc : null;
}
