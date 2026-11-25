using System.Globalization;
using Portaria.Application.DTO.Assinaturas;
using Portaria.Application.Interfaces;
using Portaria.Domain.Entities;

namespace Portaria.Infrastructure.Services;

public class AssinaturaService
{
    private const int DiasParaAVencer = 7;
    private const string FormatoCompetencia = "yyyy-MM";

    private readonly IAssinaturaRepository _repository;
    private readonly ICondominioRepository _condominios;

    public AssinaturaService(
        IAssinaturaRepository repository,
        ICondominioRepository condominios)
    {
        _repository = repository;
        _condominios = condominios;
    }

    // Data de hoje no horário de Brasília.
    private static DateTime Hoje => DateTime.UtcNow.AddHours(-3).Date;

    public async Task<AssinaturasResponse> ListarAsync()
    {
        var condominios = await _condominios.ListarAsync();
        var assinaturas = (await _repository.ListarAsync())
            .ToDictionary(x => x.CondominioId);
        var pagamentos = (await _repository.ListarPagamentosAsync())
            .ToLookup(x => x.CondominioId);

        var hoje = Hoje;
        var inicioMes = new DateTime(hoje.Year, hoje.Month, 1);

        var itens = condominios
            .OrderBy(x => x.Nome)
            .Select(c => Montar(
                c,
                assinaturas.GetValueOrDefault(c.Id),
                pagamentos[c.Id].ToList(),
                hoje))
            .ToList();

        var recebido = pagamentos
            .SelectMany(x => x)
            .Where(x => x.DataPagamento.Date >= inicioMes &&
                        x.DataPagamento.Date < inicioMes.AddMonths(1))
            .Sum(x => x.Valor);

        return new AssinaturasResponse
        {
            RecebidoNoMes = recebido,
            Itens = itens
        };
    }

    public async Task<AssinaturaResponse?> SalvarAsync(
        int condominioId,
        SalvarAssinaturaRequest request)
    {
        var condominio = await _condominios.ObterPorIdAsync(condominioId);

        if (condominio == null)
        {
            return null;
        }

        if (!Enum.IsDefined(typeof(PeriodicidadePlano), request.Periodicidade))
        {
            throw new ArgumentException("Escolha plano mensal ou anual.");
        }

        if (request.Valor <= 0 || request.Valor > 1000000)
        {
            throw new ArgumentException(
                "Informe um valor maior que zero.");
        }

        if (request.DiaVencimento < 1 || request.DiaVencimento > 28)
        {
            throw new ArgumentException(
                "O dia de vencimento deve ser de 1 a 28.");
        }

        var observacao = string.IsNullOrWhiteSpace(request.Observacao)
            ? null
            : request.Observacao.Trim();

        if (observacao != null && observacao.Length > 300)
        {
            throw new ArgumentException(
                "A observação deve ter no máximo 300 caracteres.");
        }

        var assinatura = await _repository.ObterAsync(condominioId);

        if (assinatura == null)
        {
            assinatura = new AssinaturaCondominio
            {
                CondominioId = condominioId
            };

            await _repository.AdicionarAsync(assinatura);
        }

        assinatura.Periodicidade = request.Periodicidade;
        assinatura.Valor = Math.Round(request.Valor, 2);
        assinatura.DiaVencimento = request.DiaVencimento;
        assinatura.DataInicio = (request.DataInicio ?? Hoje).Date;
        assinatura.Suspensa = request.Suspensa;
        assinatura.Observacao = observacao;
        assinatura.AtualizadoEm = DateTime.UtcNow;

        await _repository.SalvarAsync();

        return await ObterAsync(condominio);
    }

    public async Task<List<PagamentoAssinaturaResponse>?> ListarPagamentosAsync(
        int condominioId)
    {
        if (!await _condominios.ExisteAsync(condominioId))
        {
            return null;
        }

        var pagamentos =
            await _repository.ListarPagamentosAsync(condominioId);

        return pagamentos.Select(MapearPagamento).ToList();
    }

    public async Task<AssinaturaResponse?> RegistrarPagamentoAsync(
        int condominioId,
        RegistrarPagamentoRequest request)
    {
        var condominio = await _condominios.ObterPorIdAsync(condominioId);

        if (condominio == null)
        {
            return null;
        }

        var assinatura = await _repository.ObterAsync(condominioId);

        if (assinatura == null)
        {
            throw new ArgumentException(
                "Cadastre o plano do condomínio antes de registrar pagamentos.");
        }

        if (!DateTime.TryParseExact(
                request.Competencia,
                FormatoCompetencia,
                CultureInfo.InvariantCulture,
                DateTimeStyles.None,
                out var competencia))
        {
            throw new ArgumentException("Competência inválida.");
        }

        // Só aceita os meses que o sistema considera em aberto.
        var atual = await ObterAsync(condominio);

        if (atual == null ||
            !atual.CompetenciasEmAberto.Contains(request.Competencia))
        {
            throw new ArgumentException(
                "Esse mês já foi pago ou ainda não pode ser registrado.");
        }

        var valor = request.Valor ?? assinatura.Valor;

        if (valor <= 0 || valor > 1000000)
        {
            throw new ArgumentException(
                "Informe um valor maior que zero.");
        }

        var data = (request.DataPagamento ?? Hoje).Date;

        if (data > Hoje)
        {
            throw new ArgumentException(
                "A data do pagamento não pode estar no futuro.");
        }

        var forma = string.IsNullOrWhiteSpace(request.Forma)
            ? null
            : request.Forma.Trim();

        var observacao = string.IsNullOrWhiteSpace(request.Observacao)
            ? null
            : request.Observacao.Trim();

        if ((forma?.Length ?? 0) > 30 || (observacao?.Length ?? 0) > 300)
        {
            throw new ArgumentException("Texto muito longo.");
        }

        await _repository.AdicionarPagamentoAsync(new PagamentoAssinatura
        {
            CondominioId = condominioId,
            Competencia = new DateTime(competencia.Year, competencia.Month, 1),
            Valor = Math.Round(valor, 2),
            DataPagamento = data,
            Forma = forma,
            Observacao = observacao
        });

        await _repository.SalvarAsync();

        return await ObterAsync(condominio);
    }

    public async Task<bool> ExcluirPagamentoAsync(int pagamentoId)
    {
        var pagamento = await _repository.ObterPagamentoAsync(pagamentoId);

        if (pagamento == null)
        {
            return false;
        }

        _repository.RemoverPagamento(pagamento);

        await _repository.SalvarAsync();

        return true;
    }

    private async Task<AssinaturaResponse?> ObterAsync(Condominio condominio)
    {
        var assinatura = await _repository.ObterAsync(condominio.Id);
        var pagamentos =
            await _repository.ListarPagamentosAsync(condominio.Id);

        return Montar(condominio, assinatura, pagamentos, Hoje);
    }

    private static AssinaturaResponse Montar(
        Condominio condominio,
        AssinaturaCondominio? assinatura,
        List<PagamentoAssinatura> pagamentos,
        DateTime hoje)
    {
        var resposta = new AssinaturaResponse
        {
            CondominioId = condominio.Id,
            CondominioNome = condominio.Nome,
            CondominioAtivo = condominio.Ativo,
            UltimoPagamento = pagamentos
                .OrderByDescending(x => x.DataPagamento)
                .Select(x => (DateTime?)x.DataPagamento)
                .FirstOrDefault()
        };

        if (assinatura == null)
        {
            resposta.Situacao = "SemPlano";
            return resposta;
        }

        resposta.TemPlano = true;
        resposta.Periodicidade = assinatura.Periodicidade.ToString();
        resposta.Valor = assinatura.Valor;
        resposta.DiaVencimento = assinatura.DiaVencimento;
        resposta.DataInicio = assinatura.DataInicio;
        resposta.Suspensa = assinatura.Suspensa;
        resposta.Observacao = assinatura.Observacao;

        var anual = assinatura.Periodicidade == PeriodicidadePlano.Anual;

        resposta.ValorMensalEquivalente = anual
            ? Math.Round(assinatura.Valor / 12, 2)
            : assinatura.Valor;

        var pagas = pagamentos
            .Select(x => new DateTime(
                x.Competencia.Year, x.Competencia.Month, 1))
            .ToHashSet();

        var inicio = assinatura.DataInicio.Date;
        var diaVencimento = assinatura.DiaVencimento;

        // Mensal: uma cobrança por mês, no dia de vencimento. Se o contrato
        // começou depois desse dia, a primeira é a do mês seguinte.
        // Anual: a primeira cobrança vence na própria data de início e as
        // próximas a cada 12 meses (o dia de vencimento não é usado).
        var primeira = new DateTime(inicio.Year, inicio.Month, 1);

        if (!anual && inicio.Day > diaVencimento)
        {
            primeira = primeira.AddMonths(1);
        }

        // Vencimento da cobrança de número i (0 = primeira).
        DateTime Vencimento(int i)
        {
            if (anual)
            {
                return inicio.AddYears(i);
            }

            var mes = primeira.AddMonths(i);

            return new DateTime(mes.Year, mes.Month, diaVencimento);
        }

        // Mês (dia 1) que identifica a cobrança de número i.
        DateTime Chave(int i)
        {
            var data = anual ? inicio.AddYears(i) : primeira.AddMonths(i);

            return new DateTime(data.Year, data.Month, 1);
        }

        // Cobranças que já venceram (ou vencem hoje) e não foram pagas.
        var naoPagos = new List<int>();
        var proximoIndice = 0;

        while (Vencimento(proximoIndice) <= hoje)
        {
            if (!pagas.Contains(Chave(proximoIndice)))
            {
                naoPagos.Add(proximoIndice);
            }

            proximoIndice++;
        }

        // proximoIndice é a primeira cobrança que ainda vai vencer.
        var atrasados = naoPagos
            .Where(i => Vencimento(i) < hoje)
            .ToList();

        // Próximo vencimento: a mais antiga em aberto ou, se está tudo pago,
        // a primeira futura que ainda não foi paga adiantado.
        var indiceProxima = proximoIndice;

        while (pagas.Contains(Chave(indiceProxima)))
        {
            indiceProxima++;
        }

        var proxima = naoPagos.Count > 0 ? naoPagos[0] : indiceProxima;

        resposta.ProximoVencimento = Vencimento(proxima);
        resposta.MesesEmAtraso = atrasados.Count;
        resposta.ValorEmAtraso = atrasados.Count * assinatura.Valor;

        if (atrasados.Count > 0)
        {
            resposta.DiasAtraso = (hoje - Vencimento(atrasados[0])).Days;
        }

        // Cobranças que o painel deixa registrar: as não pagas e a seguinte
        // (no anual, só quando a renovação está perto).
        var abertos = naoPagos.ToList();
        var diasAteSeguinte = (Vencimento(proximoIndice) - hoje).Days;

        if (!pagas.Contains(Chave(proximoIndice)) &&
            (!anual || diasAteSeguinte <= 60))
        {
            abertos.Add(proximoIndice);
        }

        resposta.CompetenciasEmAberto = abertos
            .Select(i => Chave(i).ToString(
                FormatoCompetencia, CultureInfo.InvariantCulture))
            .ToList();

        var diasParaAVencer = anual ? 30 : DiasParaAVencer;

        if (assinatura.Suspensa)
        {
            resposta.Situacao = "Suspenso";
        }
        else if (atrasados.Count > 0)
        {
            resposta.Situacao = "Atrasado";
        }
        else if ((resposta.ProximoVencimento.Value - hoje).Days <=
                 diasParaAVencer)
        {
            resposta.Situacao = "AVencer";
        }
        else
        {
            resposta.Situacao = "EmDia";
        }

        return resposta;
    }

    private static PagamentoAssinaturaResponse MapearPagamento(
        PagamentoAssinatura pagamento)
    {
        return new PagamentoAssinaturaResponse
        {
            Id = pagamento.Id,
            CondominioId = pagamento.CondominioId,
            Competencia = pagamento.Competencia.ToString(
                FormatoCompetencia, CultureInfo.InvariantCulture),
            Valor = pagamento.Valor,
            DataPagamento = pagamento.DataPagamento,
            Forma = pagamento.Forma,
            Observacao = pagamento.Observacao
        };
    }
}
