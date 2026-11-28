using Portaria.Application.DTO.Apartamentos;
using Portaria.Application.Interfaces;
using Portaria.Domain.Entities;

namespace Portaria.Infrastructure.Services;

public class ApartamentoService
{
    private readonly IApartamentoRepository _repository;
    private readonly IUsuarioLogado _usuarioLogado;

    public ApartamentoService(
        IApartamentoRepository repository,
        IUsuarioLogado usuarioLogado)
    {
        _repository = repository;
        _usuarioLogado = usuarioLogado;
    }

    private bool EhSuperAdmin =>
        _usuarioLogado.Perfil == nameof(PerfilUsuario.SuperAdmin);

    // SuperAdmin enxerga todos os condomínios; os demais só o próprio.
    private bool TemAcesso(int condominioId) =>
        EhSuperAdmin || _usuarioLogado.CondominioId == condominioId;

    public async Task<ApartamentoResponse> CriarAsync(
        CriarApartamentoRequest request)
    {
        var numero = request.Numero.Trim();
        var bloco = request.Bloco?.Trim();

        if (string.IsNullOrWhiteSpace(numero))
        {
            throw new ArgumentException(
                "O número do apartamento é obrigatório.");
        }

        var condominioId = EhSuperAdmin
            ? request.CondominioId
            : _usuarioLogado.CondominioId ?? 0;

        if (condominioId <= 0)
        {
            throw new ArgumentException(
                "O condomínio é obrigatório.");
        }

        var existe = await _repository.ExisteAsync(
            condominioId,
            bloco,
            numero);

        if (existe)
        {
            throw new InvalidOperationException(
                "Já existe um apartamento com esses dados.");
        }

        var apartamento = new Apartamento
        {
            CondominioId = condominioId,
            Bloco = bloco,
            Numero = numero,
            Tipo = TipoValido(request.Tipo),
            Andar = Limpar(request.Andar),
            Lote = Limpar(request.Lote),
            Ocupante = Limpar(request.Ocupante),
            NomeLoja = Limpar(request.NomeLoja),
            Ativo = true
        };

        await _repository.AdicionarAsync(apartamento);

        return Mapear(apartamento);
    }

    public async Task<List<ApartamentoResponse>> ListarAsync(
        string? bloco)
    {
        var apartamentos = await _repository.ListarAsync(
            bloco,
            EhSuperAdmin ? null : _usuarioLogado.CondominioId);

        return apartamentos
            .Select(Mapear)
            .ToList();
    }

    public async Task<ApartamentoResponse?> ObterPorIdAsync(int id)
    {
        var apartamento = await _repository.ObterPorIdAsync(id);

        return apartamento == null ||
               !TemAcesso(apartamento.CondominioId)
            ? null
            : Mapear(apartamento);
    }

    public async Task AtualizarAsync(
        int id,
        AtualizarApartamentoRequest request)
    {
        var apartamento = await _repository.ObterPorIdAsync(id);

        if (apartamento == null ||
            !TemAcesso(apartamento.CondominioId))
        {
            throw new KeyNotFoundException(
                "Apartamento não encontrado.");
        }

        var condominioId = EhSuperAdmin
            ? request.CondominioId
            : apartamento.CondominioId;

        var numero = request.Numero.Trim();
        var bloco = request.Bloco?.Trim();

        if (string.IsNullOrWhiteSpace(numero))
        {
            throw new ArgumentException(
                "O número do apartamento é obrigatório.");
        }

        var existe = await _repository.ExisteAsync(
            condominioId,
            bloco,
            numero,
            id);

        if (existe)
        {
            throw new InvalidOperationException(
                "Já existe um apartamento com esses dados.");
        }

        apartamento.CondominioId = condominioId;
        apartamento.Bloco = bloco;
        apartamento.Numero = numero;
        apartamento.Tipo = TipoValido(request.Tipo);
        apartamento.Andar = Limpar(request.Andar);
        apartamento.Lote = Limpar(request.Lote);
        apartamento.Ocupante = Limpar(request.Ocupante);
        apartamento.NomeLoja = Limpar(request.NomeLoja);

        await _repository.AtualizarAsync(apartamento);
    }

    public async Task AlterarStatusAsync(int id)
    {
        var apartamento = await _repository.ObterPorIdAsync(id);

        if (apartamento == null ||
            !TemAcesso(apartamento.CondominioId))
        {
            throw new KeyNotFoundException(
                "Apartamento não encontrado.");
        }

        apartamento.Ativo = !apartamento.Ativo;

        await _repository.AtualizarAsync(apartamento);
    }

    private static TipoUnidade TipoValido(TipoUnidade tipo)
    {
        if (!Enum.IsDefined(tipo))
        {
            throw new ArgumentException("Tipo de unidade inválido.");
        }

        return tipo;
    }

    private static string? Limpar(string? valor) =>
        string.IsNullOrWhiteSpace(valor) ? null : valor.Trim();

    private static ApartamentoResponse Mapear(
        Apartamento apartamento)
    {
        return new ApartamentoResponse
        {
            Id = apartamento.Id,
            CondominioId = apartamento.CondominioId,
            Bloco = apartamento.Bloco,
            Numero = apartamento.Numero,
            Tipo = apartamento.Tipo,
            Andar = apartamento.Andar,
            Lote = apartamento.Lote,
            Ocupante = apartamento.Ocupante,
            NomeLoja = apartamento.NomeLoja,
            Ativo = apartamento.Ativo,
            NomeCondominio = apartamento.Condominio?.Nome,
            QuantidadeMoradores = apartamento.Moradores.Count(x =>
                x.Perfil == PerfilUsuario.Morador && x.Ativo)
        };
    }
}