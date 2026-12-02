using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using Microsoft.Extensions.Configuration;
using Microsoft.IdentityModel.Tokens;
using Portaria.Application.Interfaces;

namespace Portaria.Infrastructure.Services;

public class TokenService : ITokenService
{
    private readonly IConfiguration _configuration;

    public TokenService(IConfiguration configuration)
    {
        _configuration = configuration;
    }

    public string GenerateToken(
    int userId,
    int? condominioId,
    string nome,
    string perfil,
    int? minutosDeValidade = null,
    DateTime? validoAte = null)
    {
        var key = _configuration["Jwt:Key"]
            ?? throw new InvalidOperationException(
                "JWT Key não configurada.");

        var issuer = _configuration["Jwt:Issuer"];
        var audience = _configuration["Jwt:Audience"];

        var expiration = minutosDeValidade ??
            (int.TryParse(
                _configuration["Jwt:ExpirationInMinutes"],
                out var minutes)
                    ? minutes
                    : 60);

        var claims = new List<Claim>
    {
        new(JwtRegisteredClaimNames.Sub, userId.ToString()),
        new("userId", userId.ToString()),
        new(ClaimTypes.Name, nome),
        new(ClaimTypes.Role, perfil)
    };

        if (condominioId.HasValue)
        {
            claims.Add(
                new Claim(
                    "condominioId",
                    condominioId.Value.ToString()));
        }

        // Conta de avaliação: a sessão nunca passa do fim do teste.
        var validade = DateTime.UtcNow.AddMinutes(expiration);

        if (validoAte.HasValue && validoAte.Value < validade)
        {
            validade = validoAte.Value;
        }

        var securityKey = new SymmetricSecurityKey(
            Encoding.UTF8.GetBytes(key));

        var credentials = new SigningCredentials(
            securityKey,
            SecurityAlgorithms.HmacSha256);

        var token = new JwtSecurityToken(
            issuer: issuer,
            audience: audience,
            claims: claims,
            expires: validade,
            signingCredentials: credentials);

        return new JwtSecurityTokenHandler()
            .WriteToken(token);
    }
}