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
            Tipo = TipoValido(request.Tipo),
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
        condominio.Tipo = TipoValido(request.Tipo);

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

    public async Task<List<ModuloResponse>?> ListarModulosAsync(int id)
    {
        var condominio = await _repository.ObterPorIdAsync(id);

        if (condominio is null)
            return null;

        var desativados = condominio.ListarModulosDesativados();

        return ModulosCondominio.Todos
            .Select(m => new ModuloResponse
            {
                Chave = m.Chave,
                Nome = m.Nome,
                Grupo = m.Grupo,
                Ativo = !desativados.Contains(m.Chave)
            })
            .ToList();
    }

    public async Task<bool> SalvarModulosAsync(
        int id,
        SalvarModulosRequest request)
    {
        var condominio = await _repository.ObterPorIdAsync(id);

        if (condominio is null)
            return false;

        var validos = (request.Desativados ?? new List<string>())
            .Where(ModulosCondominio.Existe)
            .Distinct()
            .ToList();

        condominio.ModulosDesativados =
            validos.Count == 0 ? null : string.Join(",", validos);

        await _repository.AtualizarAsync(condominio);
        await _repository.SalvarAsync();

        return true;
    }

    private static TipoCondominio TipoValido(TipoCondominio tipo)
    {
        return Enum.IsDefined(tipo) ? tipo : TipoCondominio.Residencial;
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
            Tipo = condominio.Tipo,
            Ativo = condominio.Ativo,
            AvaliacaoExpiraEm = condominio.AvaliacaoExpiraEm,
            DataCadastro = condominio.DataCadastro
        };
    }
}