using System.Text.RegularExpressions;
using Portaria.Application.DTOs.Condominios;
using Portaria.Application.Interfaces;
using Portaria.Domain.Entities;

namespace Portaria.Infrastructure.Services;

public class ConfiguracaoCondominioService
{
    private static readonly Regex Horario =
        new(@"^([01]\d|2[0-3]):[0-5]\d$");

    private readonly IConfiguracaoCondominioRepository _repository;
    private readonly ICondominioRepository _condominioRepository;
    private readonly IUsuarioLogado _usuarioLogado;

    public ConfiguracaoCondominioService(
        IConfiguracaoCondominioRepository repository,
        ICondominioRepository condominioRepository,
        IUsuarioLogado usuarioLogado)
    {
        _repository = repository;
        _condominioRepository = condominioRepository;
        _usuarioLogado = usuarioLogado;
    }

    // Configuração do condomínio de quem está logado (todos os perfis da
    // portaria). Super admin não tem condomínio: recebe os valores padrão.
    public async Task<ConfiguracaoCondominioResponse> ObterMinhaAsync()
    {
        var condominioId = _usuarioLogado.CondominioId;

        if (condominioId is null)
        {
            return Padrao(0, string.Empty);
        }

        return await ObterAsync(condominioId.Value)
            ?? Padrao(condominioId.Value, string.Empty);
    }

    public async Task<ConfiguracaoCondominioResponse?> ObterAsync(
        int condominioId)
    {
        var condominio = await _condominioRepository
            .ObterPorIdAsync(condominioId);

        if (condominio is null)
            return null;

        var configuracao = await _repository.ObterAsync(condominioId);

        return configuracao is null
            ? Padrao(condominioId, condominio.Nome)
            : Mapear(configuracao, condominio.Nome);
    }

    public async Task<ConfiguracaoCondominioResponse?> SalvarAsync(
        int condominioId,
        SalvarConfiguracaoCondominioRequest request)
    {
        var condominio = await _condominioRepository
            .ObterPorIdAsync(condominioId);

        if (condominio is null)
            return null;

        Validar(request);

        var mensagem = string.IsNullOrWhiteSpace(request.MensagemLembrete)
            ? ConfiguracaoCondominio.MensagemLembretePadrao
            : request.MensagemLembrete.Trim();

        var rodape = string.IsNullOrWhiteSpace(request.MensagemRodape)
            ? null
            : request.MensagemRodape.Trim();

        var configuracao = await _repository.ObterAsync(condominioId);

        if (configuracao is null)
        {
            configuracao = new ConfiguracaoCondominio
            {
                CondominioId = condominioId
            };

            await _repository.AdicionarAsync(configuracao);
        }

        configuracao.DiasParada = request.DiasParada;
        configuracao.DiasCritica = request.DiasCritica;
        configuracao.HorarioAbertura = request.HorarioAbertura.Trim();
        configuracao.HorarioFechamento = request.HorarioFechamento.Trim();
        configuracao.MensagemLembrete = mensagem;
        configuracao.MensagemRodape = rodape;
        configuracao.AtualizadoEm = DateTime.UtcNow;

        await _repository.SalvarAsync();

        return Mapear(configuracao, condominio.Nome);
    }

    public async Task<ResumoCondominioResponse?> ObterResumoAsync(
        int condominioId)
    {
        if (!await _condominioRepository.ExisteAsync(condominioId))
            return null;

        var configuracao = await _repository.ObterAsync(condominioId);

        return await _repository.ObterResumoAsync(
            condominioId,
            configuracao?.DiasParada ??
                ConfiguracaoCondominio.DiasParadaPadrao);
    }

    private static void Validar(SalvarConfiguracaoCondominioRequest r)
    {
        if (r.DiasParada < 1 || r.DiasParada > 60)
        {
            throw new ArgumentException(
                "Os dias para considerar parada devem ficar entre 1 e 60.");
        }

        if (r.DiasCritica <= r.DiasParada || r.DiasCritica > 90)
        {
            throw new ArgumentException(
                "Os dias para considerar crítica devem ser maiores que " +
                "os da encomenda parada e no máximo 90.");
        }

        if (!Horario.IsMatch(r.HorarioAbertura?.Trim() ?? "") ||
            !Horario.IsMatch(r.HorarioFechamento?.Trim() ?? ""))
        {
            throw new ArgumentException(
                "Informe os horários da portaria no formato HH:mm.");
        }

        if (string.CompareOrdinal(
                r.HorarioAbertura.Trim(),
                r.HorarioFechamento.Trim()) >= 0)
        {
            throw new ArgumentException(
                "O horário de abertura deve ser antes do fechamento.");
        }

        if ((r.MensagemLembrete?.Trim().Length ?? 0) > 500)
        {
            throw new ArgumentException(
                "A mensagem de lembrete aceita no máximo 500 caracteres.");
        }

        if ((r.MensagemRodape?.Trim().Length ?? 0) > 200)
        {
            throw new ArgumentException(
                "O texto final aceita no máximo 200 caracteres.");
        }
    }

    private static ConfiguracaoCondominioResponse Padrao(
        int condominioId,
        string nomeCondominio)
    {
        return new ConfiguracaoCondominioResponse
        {
            CondominioId = condominioId,
            NomeCondominio = nomeCondominio,
            DiasParada = ConfiguracaoCondominio.DiasParadaPadrao,
            DiasCritica = ConfiguracaoCondominio.DiasCriticaPadrao,
            HorarioAbertura = ConfiguracaoCondominio.HorarioAberturaPadrao,
            HorarioFechamento = ConfiguracaoCondominio.HorarioFechamentoPadrao,
            MensagemLembrete = ConfiguracaoCondominio.MensagemLembretePadrao,
            MensagemRodape = null,
            Personalizada = false,
            AtualizadoEm = null
        };
    }

    private static ConfiguracaoCondominioResponse Mapear(
        ConfiguracaoCondominio c,
        string nomeCondominio)
    {
        return new ConfiguracaoCondominioResponse
        {
            CondominioId = c.CondominioId,
            NomeCondominio = nomeCondominio,
            DiasParada = c.DiasParada,
            DiasCritica = c.DiasCritica,
            HorarioAbertura = c.HorarioAbertura,
            HorarioFechamento = c.HorarioFechamento,
            MensagemLembrete = c.MensagemLembrete,
            MensagemRodape = c.MensagemRodape,
            Personalizada = true,
            AtualizadoEm = c.AtualizadoEm
        };
    }
}
