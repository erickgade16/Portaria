using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Portaria.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class TestController : ControllerBase
{
    [HttpGet("autenticado")]
    public IActionResult Autenticado()
    {
        return Ok(new
        {
            message = "Usuário autenticado."
        });
    }

    [HttpGet("superadmin")]
    [Authorize(Roles = "SuperAdmin")]
    public IActionResult SuperAdmin()
    {
        return Ok(new
        {
            message = "Acesso permitido para SuperAdmin."
        });
    }

    [HttpGet("administrador")]
    [Authorize(Roles = "Administrador")]
    public IActionResult Administrador()
    {
        return Ok(new
        {
            message = "Acesso permitido para administrador."
        });
    }

    [HttpGet("porteiro")]
    [Authorize(Roles = "Porteiro")]
    public IActionResult Porteiro()
    {
        return Ok(new
        {
            message = "Acesso permitido para porteiro."
        });
    }

    [HttpGet("morador")]
    [Authorize(Roles = "Morador")]
    public IActionResult Morador()
    {
        return Ok(new
        {
            message = "Acesso permitido para morador."
        });
    }
}