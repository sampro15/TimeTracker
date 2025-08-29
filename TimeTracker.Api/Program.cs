using System.Security.Claims;
using System.Text;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using TimeTracker.Api.Data;
using TimeTracker.Api.DTOs;
using TimeTracker.Api.Models;
using TimeTracker.Api.Options;
using TimeTracker.Api.Services;

var builder = WebApplication.CreateBuilder(args);

// CORS
builder.Services.AddCors(options =>
{
    options.AddDefaultPolicy(policy =>
    {
        policy.WithOrigins("http://localhost:5173")
              .AllowAnyHeader()
              .AllowAnyMethod();
    });
});

// EF Core
builder.Services.AddDbContext<AppDbContext>(opt =>
    opt.UseSqlite(builder.Configuration.GetConnectionString("DefaultConnection")));

// Swagger
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

// Options + Services
builder.Services.Configure<JwtOptions>(builder.Configuration.GetSection("Jwt"));
builder.Services.AddSingleton<JwtTokenService>();

// Authentication (JWT)
var jwtSection = builder.Configuration.GetSection("Jwt");
var signingKey = Encoding.UTF8.GetBytes(jwtSection["Key"]!);

builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.RequireHttpsMetadata = false; // dev only
        options.SaveToken = true;
        options.TokenValidationParameters = new()
        {
            ValidateIssuer = true,
            ValidateAudience = true,
            ValidateIssuerSigningKey = true,
            ValidateLifetime = true,
            ValidIssuer = jwtSection["Issuer"],
            ValidAudience = jwtSection["Audience"],
            IssuerSigningKey = new SymmetricSecurityKey(signingKey),
            ClockSkew = TimeSpan.FromSeconds(5)
        };
    });

// Authorization
builder.Services.AddAuthorization(options =>
{
    options.AddPolicy("AdminOnly", policy => policy.RequireRole("Admin"));
});
builder.Logging.ClearProviders();
builder.Logging.AddConsole();
var app = builder.Build();

// Apply migrations + seed
using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
    db.Database.Migrate();
    SeedData.Initialize(db);
}

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

app.UseHttpsRedirection();

// Enable CORS
app.UseCors();

// 🔐 Critical order:
app.UseAuthentication();
app.UseAuthorization();

/* =======================
   Auth endpoints
   ======================= */

app.MapPost("/auth/login", async (LoginRequest req, AppDbContext db, JwtTokenService tokenService) =>
{
    var user = await db.Users.FirstOrDefaultAsync(u => u.Email == req.Email);
    if (user is null) return Results.Unauthorized();

    var ok = BCrypt.Net.BCrypt.Verify(req.Password, user.PasswordHash);
    if (!ok) return Results.Unauthorized();

    var jwt = tokenService.CreateToken(user);
    return Results.Ok(new LoginResponse(jwt, new UserInfo(user.Id, user.Email, user.FullName, user.Role)));
});

/* =======================
   Time log endpoints
   ======================= */

// Get my time logs
app.MapGet("/timelog/me", async (ClaimsPrincipal user, AppDbContext db) =>
{
    var userId = int.Parse(user.FindFirstValue(ClaimTypes.NameIdentifier)!);

    var logs = await db.TimeLogs
        .Where(t => t.UserId == userId)
        .OrderByDescending(t => t.StartUtc)
        .Select(t => new
        {
            t.Id,
            t.StartUtc,
            t.EndUtc,
            DurationMinutes = t.EndUtc.HasValue ? (int?)(t.EndUtc.Value - t.StartUtc).TotalMinutes : null
        })
        .ToListAsync();

    return Results.Ok(logs);
}).RequireAuthorization();

// Clock in
app.MapPost("/timelog/clockin", async (ClaimsPrincipal user, AppDbContext db) =>
{
    var userId = int.Parse(user.FindFirstValue(ClaimTypes.NameIdentifier)!);

    var open = await db.TimeLogs.FirstOrDefaultAsync(t => t.UserId == userId && t.EndUtc == null);
    if (open is not null)
        return Results.BadRequest(new { message = "You already have an open shift." });

    var log = new TimeLog
    {
        UserId = userId,
        StartUtc = DateTime.UtcNow
    };

    db.TimeLogs.Add(log);
    await db.SaveChangesAsync();

    return Results.Ok(new { message = "Clocked in", log.Id, log.StartUtc });
}).RequireAuthorization();

// Clock out
app.MapPost("/timelog/clockout", async (ClaimsPrincipal user, AppDbContext db) =>
{
    var userId = int.Parse(user.FindFirstValue(ClaimTypes.NameIdentifier)!);

    var open = await db.TimeLogs
        .Where(t => t.UserId == userId && t.EndUtc == null)
        .OrderByDescending(t => t.StartUtc)
        .FirstOrDefaultAsync();

    if (open is null)
        return Results.BadRequest(new { message = "No open shift to close." });

    open.EndUtc = DateTime.UtcNow;
    await db.SaveChangesAsync();

    return Results.Ok(new
    {
        message = "Clocked out",
        open.Id,
        open.StartUtc,
        open.EndUtc,
        DurationMinutes = (int)(open.EndUtc.Value - open.StartUtc).TotalMinutes
    });
}).RequireAuthorization();

/* =======================
   Admin endpoint
   ======================= */

app.MapGet("/admin/timelog/all", async (AppDbContext db) =>
{
    var logs = await db.TimeLogs
        .OrderByDescending(t => t.StartUtc)
        .Select(t => new
        {
            t.Id,
            t.UserId,
            UserEmail = t.User!.Email,
            UserName = t.User!.FullName,
            t.StartUtc,
            t.EndUtc,
            DurationMinutes = t.EndUtc.HasValue ? (int?)(t.EndUtc.Value - t.StartUtc).TotalMinutes : null
        })
        .ToListAsync();

    return Results.Ok(logs);
}).RequireAuthorization("AdminOnly");

app.Run();
