using Portaria.Application.DTO.Apartamentos;
using Portaria.Application.Interfaces;
using Portaria.Domain.Entities;

namespace Portaria.Infrastructure.Services;

public class ApartamentoService
{
    private readonly IApartamentoRepository _repository;

    public ApartamentoService(IApartamentoRepository repository)
    {
        _repository = repository;
    }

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

        var existe = await _repository.ExisteAsync(
            request.CondominioId,
            bloco,
            numero);

        if (existe)
        {
            throw new InvalidOperationException(
                "Já existe um apartamento com esses dados.");
        }

        var apartamento = new Apartamento
        {
            CondominioId = request.CondominioId,
            Bloco = bloco,
            Numero = numero,
            Ativo = true
        };

        await _repository.AdicionarAsync(apartamento);

        return Mapear(apartamento);
    }

    public async Task<List<ApartamentoResponse>> ListarAsync(
        string? bloco)
    {
        var apartamentos = await _repository.ListarAsync(bloco);

        return apartamentos
            .Select(Mapear)
            .ToList();
    }

    public async Task<ApartamentoResponse?> ObterPorIdAsync(int id)
    {
        var apartamento = await _repository.ObterPorIdAsync(id);

        return apartamento == null
            ? null
            : Mapear(apartamento);
    }

    public async Task AtualizarAsync(
        int id,
        AtualizarApartamentoRequest request)
    {
        var apartamento = await _repository.ObterPorIdAsync(id);

        if (apartamento == null)
        {
            throw new KeyNotFoundException(
                "Apartamento não encontrado.");
        }

        var numero = request.Numero.Trim();
        var bloco = request.Bloco?.Trim();

        if (string.IsNullOrWhiteSpace(numero))
        {
            throw new ArgumentException(
                "O número do apartamento é obrigatório.");
        }

        var existe = await _repository.ExisteAsync(
            request.CondominioId,
            bloco,
            numero,
            id);

        if (existe)
        {
            throw new InvalidOperationException(
                "Já existe um apartamento com esses dados.");
        }

        apartamento.CondominioId = request.CondominioId;
        apartamento.Bloco = bloco;
        apartamento.Numero = numero;

        await _repository.AtualizarAsync(apartamento);
    }

    public async Task AlterarStatusAsync(int id)
    {
        var apartamento = await _repository.ObterPorIdAsync(id);

        if (apartamento == null)
        {
            throw new KeyNotFoundException(
                "Apartamento não encontrado.");
        }

        apartamento.Ativo = !apartamento.Ativo;

        await _repository.AtualizarAsync(apartamento);
    }

    private static ApartamentoResponse Mapear(
        Apartamento apartamento)
    {
        return new ApartamentoResponse
        {
            Id = apartamento.Id,
            CondominioId = apartamento.CondominioId,
            Bloco = apartamento.Bloco,
            Numero = apartamento.Numero,
            Ativo = apartamento.Ativo
        };
    }
}