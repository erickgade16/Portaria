using Portaria.Application.DTO.Avisos;
using Portaria.Application.Interfaces;
using Portaria.Domain.Entities;

namespace Portaria.Infrastructure.Services;

public class AvisoService
{
    private const int TamanhoMaximoDescricao = 200;

    private readonly IAvisoRepository _repository;
    private readonly IApartamentoRepository _apartamentos;
    private readonly IUsuarioRepository _usuarios;
    private readonly IUsuarioLogado _usuarioLogado;
    private readonly IPushSender _push;

    public AvisoService(
        IAvisoRepository repository,
        IApartamentoRepository apartamentos,
        IUsuarioRepository usuarios,
        IUsuarioLogado usuarioLogado,
        IPushSender push)
    {
        _repository = repository;
        _apartamentos = apartamentos;
        _usuarios = usuarios;
        _usuarioLogado = usuarioLogado;
        _push = push;
    }

    private bool EhSuperAdmin =>
        _usuarioLogado.Perfil == nameof(PerfilUsuario.SuperAdmin);

    // SuperAdmin enxerga todos os condomínios; os demais só o próprio.
    private bool TemAcesso(int condominioId) =>
        EhSuperAdmin || _usuarioLogado.CondominioId == condominioId;

    public async Task<List<AvisoResponse>> ListarAsync()
    {
        var avisos = await _repository.ListarAsync(
            EhSuperAdmin ? null : _usuarioLogado.CondominioId);

        return avisos
            .Select(Mapear)
            .ToList();
    }

    public async Task<AvisoResponse> CriarAsync(
        CriarAvisoRequest request)
    {
        if (request.ApartamentoId <= 0)
        {
            throw new ArgumentException(
                "O apartamento é obrigatório.");
        }

        if (request.MoradorId <= 0)
        {
            throw new ArgumentException(
                "O morador é obrigatório.");
        }

        if (!Enum.IsDefined(typeof(TipoAviso), request.Tipo))
        {
            throw new ArgumentException(
                "Tipo de aviso inválido.");
        }

        var descricao = request.Descricao?.Trim();

        if (string.IsNullOrEmpty(descricao))
        {
            descricao = null;
        }

        if ((request.Tipo == TipoAviso.Outro ||
             request.Tipo == TipoAviso.Comunicado) &&
            descricao == null)
        {
            throw new ArgumentException(
                "Descreva o aviso.");
        }

        if (descricao != null &&
            descricao.Length > TamanhoMaximoDescricao)
        {
            throw new ArgumentException(
                $"A descrição deve ter no máximo {TamanhoMaximoDescricao} caracteres.");
        }

        var apartamento =
            await _apartamentos.ObterPorIdAsync(request.ApartamentoId);

        if (apartamento == null ||
            !TemAcesso(apartamento.CondominioId))
        {
            throw new ArgumentException(
                "Apartamento inválido.");
        }

        var morador =
            await _usuarios.ObterPorIdAsync(request.MoradorId);

        if (morador == null ||
            !morador.Ativo ||
            morador.Perfil != PerfilUsuario.Morador ||
            morador.CondominioId != apartamento.CondominioId ||
            morador.ApartamentoId != apartamento.Id)
        {
            throw new ArgumentException(
                "Morador inválido para este apartamento.");
        }

        var aviso = new AvisoMorador
        {
            CondominioId = apartamento.CondominioId,
            ApartamentoId = apartamento.Id,
            MoradorId = morador.Id,
            EnviadoPorId = _usuarioLogado.UsuarioId,
            Tipo = request.Tipo,
            Descricao = descricao,
            DataEnvio = DateTime.UtcNow
        };

        await _repository.AdicionarAsync(aviso);

        var criado = await _repository.ObterPorIdAsync(aviso.Id);

        if (criado == null)
        {
            throw new InvalidOperationException(
                "Não foi possível consultar o aviso criado.");
        }

        await _push.EnviarAsync(
            new[] { morador.Id },
            TituloPush(aviso.Tipo),
            descricao ?? TextoPadraoPush(aviso.Tipo),
            new { aba = "avisos" });

        return Mapear(criado);
    }

    private static string TituloPush(TipoAviso tipo) => tipo switch
    {
        TipoAviso.Motoboy => "Motoboy na portaria",
        TipoAviso.IFood => "Entrega na portaria",
        TipoAviso.Visita => "Visita na portaria",
        TipoAviso.Comunicado => "Comunicado da portaria",
        _ => "Aviso da portaria"
    };

    private static string TextoPadraoPush(TipoAviso tipo) => tipo switch
    {
        TipoAviso.Motoboy => "Um motoboy está esperando por você na portaria.",
        TipoAviso.IFood => "Sua entrega chegou na portaria.",
        TipoAviso.Visita => "Você tem uma visita na portaria.",
        _ => "A portaria enviou um aviso para você."
    };

    private static AvisoResponse Mapear(AvisoMorador aviso)
    {
        return new AvisoResponse
        {
            Id = aviso.Id,
            CondominioId = aviso.CondominioId,

            ApartamentoId = aviso.ApartamentoId,
            Bloco = aviso.Apartamento.Bloco,
            NumeroApartamento = aviso.Apartamento.Numero,
            TipoUnidade = aviso.Apartamento.Tipo,
            Andar = aviso.Apartamento.Andar,
            Lote = aviso.Apartamento.Lote,
            Ocupante = aviso.Apartamento.Ocupante,
            NomeLoja = aviso.Apartamento.NomeLoja,

            MoradorId = aviso.MoradorId,
            NomeMorador = aviso.Morador.Nome,
            WhatsAppMorador = aviso.Morador.WhatsApp,

            EnviadoPorId = aviso.EnviadoPorId,
            NomeEnviadoPor = aviso.EnviadoPor.Nome,

            Tipo = aviso.Tipo,
            Descricao = aviso.Descricao,
            DataEnvio = aviso.DataEnvio
        };
    }
}
