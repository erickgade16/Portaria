namespace Portaria.Application.Interfaces;

public interface ITokenService
{
    string GenerateToken(
        int userId,
        int? condominioId,
        string nome,
        string perfil,
        int? minutosDeValidade = null,
        DateTime? validoAte = null);
}