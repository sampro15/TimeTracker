namespace TimeTracker.Api.DTOs;

public record LoginRequest(string Email, string Password);

public record LoginResponse(string Token, UserInfo User);

public record UserInfo(int Id, string Email, string FullName, string Role);
