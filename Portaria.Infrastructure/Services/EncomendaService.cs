using Portaria.Application.DTO.Encomendas;
using Portaria.Application.Interfaces;
using Portaria.Domain.Entities;

namespace Portaria.Infrastructure.Services;

public class EncomendaService
{
    private readonly IEncomendaRepository _repository;

    public EncomendaService(IEncomendaRepository repository)
    {
        _repository = repository;
    }

    public async Task<List<EncomendaResponse>> ListarAsync(
        int? apartamentoId,
        int? moradorId,
        StatusEncomenda? status)
    {
        var encomendas = await _repository.ListarAsync(
            apartamentoId,
            moradorId,
            status);

        return encomendas
            .Select(Mapear)
            .ToList();
    }

    public async Task<EncomendaResponse?> ObterPorIdAsync(int id)
    {
        var encomenda = await _repository.ObterPorIdAsync(id);

        if (encomenda == null)
        {
            return null;
        }

        return Mapear(encomenda);
    }

    public async Task<EncomendaResponse> CriarAsync(
        CriarEncomendaRequest request)
    {
        if (request.CondominioId <= 0)
        {
            throw new ArgumentException(
                "O condomínio é obrigatório.");
        }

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

        if (request.RecebidaPorId <= 0)
        {
            throw new ArgumentException(
                "O responsável pelo recebimento é obrigatório.");
        }

        var encomenda = new Encomenda
        {
            CondominioId = request.CondominioId,
            ApartamentoId = request.ApartamentoId,
            MoradorId = request.MoradorId,
            RecebidaPorId = request.RecebidaPorId,

            Transportadora = request.Transportadora?.Trim(),
            CodigoRastreio = request.CodigoRastreio?.Trim(),
            Observacao = request.Observacao?.Trim(),

            Status = StatusEncomenda.Retirada,

            DataRecebimento = DateTime.UtcNow,
            DataRetirada = null,
            RetiradaPorId = null,

            CriadoEm = DateTime.UtcNow
        };

        await _repository.AdicionarAsync(encomenda);

        var criada = await _repository.ObterPorIdAsync(encomenda.Id);

        if (criada == null)
        {
            throw new InvalidOperationException(
                "Não foi possível consultar a encomenda criada.");
        }

        return Mapear(criada);
    }

    public async Task AtualizarAsync(
        int id,
        AtualizarEncomendaRequest request)
    {
        var encomenda = await _repository.ObterPorIdAsync(id);

        if (encomenda == null)
        {
            throw new KeyNotFoundException(
                "Encomenda não encontrada.");
        }

        if (request.CondominioId <= 0)
        {
            throw new ArgumentException(
                "O condomínio é obrigatório.");
        }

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

        encomenda.CondominioId = request.CondominioId;
        encomenda.ApartamentoId = request.ApartamentoId;
        encomenda.MoradorId = request.MoradorId;

        encomenda.Transportadora =
            request.Transportadora?.Trim();

        encomenda.CodigoRastreio =
            request.CodigoRastreio?.Trim();

        encomenda.Observacao =
            request.Observacao?.Trim();

        await _repository.AtualizarAsync(encomenda);
    }

    public async Task RegistrarRetiradaAsync(
        int id,
        int retiradaPorId)
    {
        var encomenda = await _repository.ObterPorIdAsync(id);

        if (encomenda == null)
        {
            throw new KeyNotFoundException(
                "Encomenda não encontrada.");
        }

        if (encomenda.Status == StatusEncomenda.Retirada)
        {
            throw new InvalidOperationException(
                "Esta encomenda já foi retirada.");
        }

        if (retiradaPorId <= 0)
        {
            throw new ArgumentException(
                "Usuário responsável pela retirada inválido.");
        }

        encomenda.Status = StatusEncomenda.Retirada;
        encomenda.DataRetirada = DateTime.UtcNow;
        encomenda.RetiradaPorId = retiradaPorId;

        await _repository.AtualizarAsync(encomenda);
    }

    private static EncomendaResponse Mapear(
        Encomenda encomenda)
    {
        return new EncomendaResponse
        {
            Id = encomenda.Id,

            CondominioId = encomenda.CondominioId,

            ApartamentoId = encomenda.ApartamentoId,
            Bloco = encomenda.Apartamento.Bloco,
            NumeroApartamento = encomenda.Apartamento.Numero,

            MoradorId = encomenda.MoradorId,
            NomeMorador = encomenda.Morador.Nome,

            RecebidaPorId = encomenda.RecebidaPorId,
            NomeRecebidaPor = encomenda.RecebidaPor.Nome,

            RetiradaPorId = encomenda.RetiradaPorId,
            NomeRetiradaPor = encomenda.RetiradaPor?.Nome,

            Transportadora = encomenda.Transportadora,
            CodigoRastreio = encomenda.CodigoRastreio,
            Observacao = encomenda.Observacao,

            Status = encomenda.Status,

            DataRecebimento = encomenda.DataRecebimento,
            DataRetirada = encomenda.DataRetirada,

            CriadoEm = encomenda.CriadoEm
        };
    }
}