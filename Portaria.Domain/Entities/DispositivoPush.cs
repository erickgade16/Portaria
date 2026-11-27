namespace Portaria.Domain.Entities;

// Aparelho do morador que recebe notificações (token do Expo).
public class DispositivoPush
{
    public int Id { get; set; }

    public int UsuarioId { get; set; }

    public string Token { get; set; } = string.Empty;

    public DateTime DataAtualizacao { get; set; } = DateTime.UtcNow;

    public Usuario Usuario { get; set; } = null!;
}
