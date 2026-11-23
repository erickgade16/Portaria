using System.Security.Claims;
using Microsoft.AspNetCore.Http;
using Portaria.Application.Interfaces;

namespace Portaria.Infrastructure.Services;

public class UsuarioLogado : IUsuarioLogado
{
    private readonly IHttpContextAccessor _httpContextAccessor;

    public UsuarioLogado(
        IHttpContextAccessor httpContextAccessor)
    {
        _httpContextAccessor = httpContextAccessor;
    }

    public int UsuarioId
    {
        get
        {
            var value = _httpContextAccessor.HttpContext?
                .User
                .FindFirst("userId")
                ?.Value;

            return int.Parse(value!);
        }
    }

    public int? CondominioId
    {
        get
        {
            var value = _httpContextAccessor.HttpContext?
                .User
                .FindFirst("condominioId")
                ?.Value;

            return int.TryParse(value, out var id)
                ? id
                : null;
        }
    }

    public string Perfil
    {
        get
        {
            return _httpContextAccessor.HttpContext?
                .User
                .FindFirst(ClaimTypes.Role)
                ?.Value ?? string.Empty;
        }
    }
}