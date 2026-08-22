namespace Portaria.Application.Interfaces;

public interface IUsuarioLogado
{
    int UsuarioId { get; }

    int? CondominioId { get; }

    string Perfil { get; }
}