using BCrypt.Net;
using TimeTracker.Api.Models;

namespace TimeTracker.Api.Data;

public static class SeedData
{
    public static void Initialize(AppDbContext db)
    {
        if (db.Users.Any()) return;

        var admin = new User
        {
            Email = "admin@demo.com",
            FullName = "Admin Demo",
            Role = "Admin",
            PasswordHash = BCrypt.Net.BCrypt.HashPassword("Admin123!")
        };

        var user1 = new User
        {
            Email = "user1@demo.com",
            FullName = "User One",
            Role = "User",
            PasswordHash = BCrypt.Net.BCrypt.HashPassword("User123!")
        };

        var user2 = new User
        {
            Email = "user2@demo.com",
            FullName = "User Two",
            Role = "User",
            PasswordHash = BCrypt.Net.BCrypt.HashPassword("User123!")
        };

        db.Users.AddRange(admin, user1, user2);
        db.SaveChanges();
    }
}
