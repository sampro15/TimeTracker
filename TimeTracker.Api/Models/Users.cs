namespace TimeTracker.Api.Models;

public class User
{
    public int Id { get; set; }

    public string Email { get; set; } = default!;
    public string FullName { get; set; } = default!;
    public string Role { get; set; } = "User"; // "Admin" or "User"
    public string PasswordHash { get; set; } = default!;

    public List<TimeLog> TimeLogs { get; set; } = new();
}
