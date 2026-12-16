using Microsoft.AspNetCore.Mvc;
using SalonBooking.Models;
using SalonBooking.Services;

namespace SalonBooking.Controllers;

[ApiController]
[Route("api/v1/[controller]")]
public class ServicesController : ControllerBase
{
    private readonly MalahitParser _parser;
    private readonly ILogger<ServicesController> _logger;

    public ServicesController(MalahitParser parser, ILogger<ServicesController> logger)
    {
        _parser = parser;
        _logger = logger;
    }

    [HttpGet]
    [ProducesResponseType(typeof(ServiceCatalog), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status502BadGateway)]
    public async Task<IActionResult> Get(CancellationToken cancellationToken)
    {
        try
        {
            ServiceCatalog catalog = await _parser.GetServicesAsync(cancellationToken);
            return Ok(catalog);
        }
        catch (Exception exception)
        {
            _logger.LogError(exception, "Не удалось получить услуги из API Малахит");

            return StatusCode(
                StatusCodes.Status502BadGateway,
                new
                {
                    message = "Не удалось загрузить услуги из API Малахит"
                });
        }
    }
}
