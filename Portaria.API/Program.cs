using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.HttpOverrides;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using Portaria.API.Workers;
using Portaria.Application.Interfaces;
using Portaria.Application.Services;
using Portaria.Infrastructure.Data;
using Portaria.Infrastructure.Repositories;
using Portaria.Infrastructure.Services;
using System.Text;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddControllers();


builder.Services.AddCors(options =>
{
    options.AddPolicy("FrontEnd", policy =>
    {
        policy
            .WithOrigins(
                "http://localhost:5173",
                // app do morador rodando no navegador (Expo web)
                "http://localhost:8081",
                "http://localhost:19006")
            .AllowAnyHeader()
            .AllowAnyMethod();
    });
});

builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

// Auditoria: o interceptor registra tudo que for criado, alterado ou
// excluído em qualquer tela (quem, quando e o que mudou).
builder.Services.AddSingleton<AuditoriaInterceptor>();

builder.Services.AddDbContext<PortariaDbContext>((provider, options) =>
    options
        .UseSqlServer(
            builder.Configuration.GetConnectionString("DefaultConnection"))
        .AddInterceptors(
            provider.GetRequiredService<AuditoriaInterceptor>()));

builder.Services
    .AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        var key = builder.Configuration["Jwt:Key"]
            ?? throw new InvalidOperationException(
                "JWT Key não configurada.");

        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuerSigningKey = true,

            IssuerSigningKey = new SymmetricSecurityKey(
                Encoding.UTF8.GetBytes(key)),

            ValidateIssuer = true,
            ValidIssuer = builder.Configuration["Jwt:Issuer"],

            ValidateAudience = true,
            ValidAudience = builder.Configuration["Jwt:Audience"],

            ValidateLifetime = true,

            ClockSkew = TimeSpan.Zero
        };
    });

builder.Services.AddAuthorization();

builder.Services.AddHttpContextAccessor();

builder.Services.AddScoped<IUsuarioLogado, UsuarioLogado>();

builder.Services.AddScoped<ITokenService, TokenService>();

builder.Services.AddScoped<ICondominioRepository, CondominioRepository>();
builder.Services.AddScoped<ICondominioService, CondominioService>();
builder.Services.AddScoped<IApartamentoRepository, ApartamentoRepository>();
builder.Services.AddScoped<ApartamentoService>();
builder.Services.AddScoped<IEncomendaRepository,EncomendaRepository>();
builder.Services.AddScoped<EncomendaService>();
builder.Services.AddScoped<IUsuarioRepository,UsuarioRepository>();
builder.Services.AddScoped<UsuarioService>();
builder.Services.AddScoped<IAvisoRepository, AvisoRepository>();
builder.Services.AddScoped<AvisoService>();
builder.Services.AddScoped<IConfiguracaoCondominioRepository, ConfiguracaoCondominioRepository>();
builder.Services.AddScoped<ConfiguracaoCondominioService>();
builder.Services.AddScoped<RelatorioService>();
builder.Services.AddScoped<HistoricoAvisosService>();
builder.Services.AddScoped<AuditoriaService>();
builder.Services.AddScoped<AvaliacaoService>();

// Troque por a implementação da Cloud API da Meta quando ela existir.
builder.Services.AddScoped<IWhatsAppSender, WhatsAppSenderSimulado>();
builder.Services.AddHttpClient<IPushSender, ExpoPushSender>();
builder.Services.AddScoped<ComunicadoService>();

builder.Services.AddScoped<IAssinaturaRepository, AssinaturaRepository>();
builder.Services.AddScoped<AssinaturaService>();

builder.Services.AddScoped<IAutorizacaoEntradaRepository, AutorizacaoEntradaRepository>();
builder.Services.AddScoped<AutorizacaoEntradaService>();
builder.Services.AddScoped<ReservaEspacoService>();
builder.Services.AddScoped<OcorrenciaService>();
builder.Services.AddScoped<EnqueteService>();
builder.Services.AddScoped<AnuncioService>();

// Avisa o morador quando a encomenda passa 24 h parada na portaria.
builder.Services.AddHostedService<EncomendaParadaWorker>();

// App do morador
builder.Services.AddScoped<MoradorAppService>();
builder.Services.AddScoped<SolicitacaoCadastroService>();

var app = builder.Build();

using (var scope = app.Services.CreateScope())
{
    var context = scope.ServiceProvider
        .GetRequiredService<PortariaDbContext>();

    var configuration = scope.ServiceProvider
        .GetRequiredService<IConfiguration>();

    try
    {
        // Só semeia se o banco já existe e as migrations foram aplicadas.
        if (context.Database.CanConnect() &&
            !context.Database.GetPendingMigrations().Any())
        {
            DbSeeder.Seed(context, configuration);
        }
    }
    catch (Exception ex)
    {
        app.Logger.LogWarning(
            ex,
            "Não foi possível executar o seed inicial.");
    }
}

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

// Atrás do ngrok (teste no celular) o pedido chega à API em http. Com o
// cabeçalho X-Forwarded-Proto a API sabe que o original era https e não
// redireciona para uma porta inexistente.
app.UseForwardedHeaders(new ForwardedHeadersOptions
{
    ForwardedHeaders =
        ForwardedHeaders.XForwardedFor | ForwardedHeaders.XForwardedProto
});

app.UseHttpsRedirection();

app.UseCors("FrontEnd");

app.UseAuthentication();

app.UseAuthorization();

app.MapControllers();

app.Run();