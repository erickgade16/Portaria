using Portaria.Application.DTOs.Condominios;
using Portaria.Application.Interfaces;
using Portaria.Domain.Entities;

namespace Portaria.Application.Services;

public class CondominioService : ICondominioService
{
    private readonly ICondominioRepository _repository;

    public CondominioService(
        ICondominioRepository repository)
    {
        _repository = repository;
    }

    public async Task<CondominioResponse> CriarAsync(
        CriarCondominioRequest request)
    {
        var condominio = new Condominio
        {
            Nome = request.Nome,
            Cnpj = request.Cnpj,
            Endereco = request.Endereco,
            Numero = request.Numero,
            Cidade = request.Cidade,
            Estado = request.Estado,
            Ativo = true,
            DataCadastro = DateTime.UtcNow
        };

        await _repository.CriarAsync(condominio);
        await _repository.SalvarAsync();

        return Mapear(condominio);
    }

    public async Task<CondominioResponse?> ObterPorIdAsync(
        int id)
    {
        var condominio = await _repository.ObterPorIdAsync(id);

        return condominio is null
            ? null
            : Mapear(condominio);
    }

    public async Task<List<CondominioResponse>> ListarAsync()
    {
        var condominios = await _repository.ListarAsync();

        return condominios
            .Select(Mapear)
            .ToList();
    }

    public async Task<bool> AtualizarAsync(
        int id,
        AtualizarCondominioRequest request)
    {
        var condominio = await _repository.ObterPorIdAsync(id);

        if (condominio is null)
            return false;

        condominio.Nome = request.Nome;
        condominio.Cnpj = request.Cnpj;
        condominio.Endereco = request.Endereco;
        condominio.Numero = request.Numero;
        condominio.Cidade = request.Cidade;
        condominio.Estado = request.Estado;

        await _repository.AtualizarAsync(condominio);
        await _repository.SalvarAsync();

        return true;
    }

    public async Task<bool> AlterarStatusAsync(int id)
    {
        var condominio = await _repository.ObterPorIdAsync(id);

        if (condominio == null)
            return false;

        condominio.Ativo = !condominio.Ativo;

        await _repository.AtualizarAsync(condominio);
        await _repository.SalvarAsync();

        return true;
    }

    private static CondominioResponse Mapear(
        Condominio condominio)
    {
        return new CondominioResponse
        {
            Id = condominio.Id,
            Nome = condominio.Nome,
            Cnpj = condominio.Cnpj,
            Endereco = condominio.Endereco,
            Numero = condominio.Numero,
            Cidade = condominio.Cidade,
            Estado = condominio.Estado,
            Ativo = condominio.Ativo,
            DataCadastro = condominio.DataCadastro
        };
    }
}