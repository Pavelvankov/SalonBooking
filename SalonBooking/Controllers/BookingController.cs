using Microsoft.AspNetCore.Mvc;
using SalonBooking.Models;
using SalonBooking.Services;

namespace SalonBooking.Controllers;

[ApiController]
[Route("api/v1/[controller]")]
public class BookingController : ControllerBase
{
    private readonly MalahitApiClient _apiClient;

    public BookingController(MalahitApiClient apiClient)
    {
        _apiClient = apiClient;
    }

    [HttpGet("professions")]
    public async Task<IActionResult> GetProfessions(
        [FromQuery] int schedulerKey,
        CancellationToken cancellationToken)
    {
        if (schedulerKey <= 0)
        {
            return BadRequest(new { message = "Некорректный ключ планировщика" });
        }

        MalahitCallResult<ProfessionsResponse> result =
            await _apiClient.CallWidgetAsync<ProfessionsResponse>(
                "apiWDGT_Ev1Professions",
                new Dictionary<string, object?>
                {
                    ["SchedulerKey"] = schedulerKey
                },
                cancellationToken);

        if (!result.IsSuccess || !string.IsNullOrEmpty(result.Warning))
        {
            return ApiResponseHelper.ToActionResult(this, result);
        }

        List<ProfessionItem> available = new();
        if (result.Data != null)
        {
            foreach (ProfessionItem item in result.Data.Professions)
            {
                if (item.Blocked == null)
                {
                    available.Add(item);
                }
            }
        }

        return Ok(new ProfessionsResponse { Professions = available });
    }

    [HttpGet("specialists")]
    public async Task<IActionResult> GetSpecialists(
        [FromQuery] int schedulerKey,
        [FromQuery] int? professionKey,
        [FromQuery] string? serviceKeys,
        CancellationToken cancellationToken)
    {
        if (schedulerKey <= 0)
        {
            return BadRequest(new { message = "Некорректный ключ планировщика" });
        }

        Dictionary<string, object?> parameters = new()
        {
            ["SchedulerKey"] = schedulerKey
        };

        if (professionKey.HasValue)
        {
            parameters["ProfessionKey"] = professionKey.Value;
        }

        List<int> parsedServiceKeys = ParseServiceKeys(serviceKeys);
        if (parsedServiceKeys.Count > 0)
        {
            parameters["ServiceKeys"] = parsedServiceKeys;
        }

        MalahitCallResult<EssencesResponse> result =
            await _apiClient.CallWidgetAsync<EssencesResponse>(
                "apiWDGT_Ev1Essences",
                parameters,
                cancellationToken);

        if (!result.IsSuccess || !string.IsNullOrEmpty(result.Warning))
        {
            return ApiResponseHelper.ToActionResult(this, result);
        }

        EssencesResponse filtered = new();
        if (result.Data != null)
        {
            filtered.AnyEmployee = result.Data.AnyEmployee;
            filtered.AnyEmployeeServices = result.Data.AnyEmployeeServices;

            // Скрываем заблокированных специалистов из списка
            foreach (EssenceItem item in result.Data.Essences)
            {
                if (item.Blocked == null)
                {
                    filtered.Essences.Add(item);
                }
            }
        }

        return Ok(filtered);
    }

    [HttpGet("employees/{employeeKey:int}")]
    public async Task<IActionResult> GetEmployeeDetails(
        [FromRoute] int employeeKey,
        CancellationToken cancellationToken)
    {
        if (employeeKey <= 0)
        {
            return BadRequest(new { message = "Некорректный ключ сотрудника" });
        }

        MalahitCallResult<EmployeeDetailsResponse> result =
            await _apiClient.CallWidgetAsync<EmployeeDetailsResponse>(
                "apiWDGT_EmployeeDetails",
                new Dictionary<string, object?>
                {
                    ["EmployeeKey"] = employeeKey
                },
                cancellationToken);

        if (result.IsSuccess && string.IsNullOrEmpty(result.Warning) && result.Data == null)
        {
            return NotFound(new { message = "Профиль специалиста не найден" });
        }

        return ApiResponseHelper.ToActionResult(this, result);
    }

    [HttpGet("services")]
    public async Task<IActionResult> GetServices(
        [FromQuery] int schedulerKey,
        [FromQuery] int? resourceKey,
        [FromQuery] int? professionKey,
        CancellationToken cancellationToken)
    {
        if (schedulerKey <= 0)
        {
            return BadRequest(new { message = "Некорректный ключ планировщика" });
        }

        Dictionary<string, object?> parameters = new()
        {
            ["SchedulerKey"] = schedulerKey
        };

        if (professionKey.HasValue)
        {
            parameters["ProfessionKey"] = professionKey.Value;
        }

        if (resourceKey.HasValue)
        {
            parameters["ResourceKey"] = resourceKey.Value;
        }

        MalahitCallResult<ServiceCatalog> result =
            await _apiClient.CallWidgetAsync<ServiceCatalog>(
                "apiWDGT_Ev1Services",
                parameters,
                cancellationToken);

        if (!result.IsSuccess || !string.IsNullOrEmpty(result.Warning))
        {
            return ApiResponseHelper.ToActionResult(this, result);
        }

        ServiceCatalog filtered = new();
        if (result.Data != null)
        {
            // Скрываем заблокированные услуги и пустые категории
            foreach (ServiceCategory category in result.Data.Categories)
            {
                ServiceCategory cleanCategory = new()
                {
                    Name = category.Name
                };

                foreach (ServiceItem service in category.Services)
                {
                    if (service.Blocked == null)
                    {
                        cleanCategory.Services.Add(service);
                    }
                }

                if (cleanCategory.Services.Count > 0)
                {
                    filtered.Categories.Add(cleanCategory);
                }
            }
        }

        return Ok(filtered);
    }

    [HttpPost("services/blocked")]
    public async Task<IActionResult> GetBlockedServicesAfterSelection(
        [FromBody] BlockedServicesRequest request,
        CancellationToken cancellationToken)
    {
        if (request.SchedulerKey <= 0)
        {
            return BadRequest(new { message = "Некорректный ключ планировщика" });
        }

        Dictionary<string, object?> parameters = new()
        {
            ["SchedulerKey"] = request.SchedulerKey
        };

        if (request.ProfessionKey.HasValue)
        {
            parameters["ProfessionKey"] = request.ProfessionKey.Value;
        }

        if (request.ResourceKey.HasValue)
        {
            parameters["ResourceKey"] = request.ResourceKey.Value;
        }

        if (!string.IsNullOrWhiteSpace(request.Start))
        {
            parameters["Start"] = request.Start;
        }

        if (request.ServiceKeys.Count > 0)
        {
            parameters["ServiceKeys"] = request.ServiceKeys;
        }

        MalahitCallResult<BlockedServicesResponse> result =
            await _apiClient.CallWidgetAsync<BlockedServicesResponse>(
                "apiWDGT_Ev1BlockedServicesAfterSelection",
                parameters,
                cancellationToken);

        return ApiResponseHelper.ToActionResult(this, result);
    }

    [HttpGet("schedule")]
    public async Task<IActionResult> GetSchedule(
        [FromQuery] int schedulerKey,
        [FromQuery] int? resourceKey,
        [FromQuery] int? professionKey,
        [FromQuery] string? serviceKeys,
        CancellationToken cancellationToken)
    {
        if (schedulerKey <= 0)
        {
            return BadRequest(new { message = "Некорректный ключ планировщика" });
        }

        Dictionary<string, object?> parameters = new()
        {
            ["SchedulerKey"] = schedulerKey
        };

        if (professionKey.HasValue)
        {
            parameters["ProfessionKey"] = professionKey.Value;
        }

        if (resourceKey.HasValue)
        {
            parameters["ResourceKey"] = resourceKey.Value;
        }

        List<int> parsedServiceKeys = ParseServiceKeys(serviceKeys);
        if (parsedServiceKeys.Count > 0)
        {
            parameters["ServiceKeys"] = parsedServiceKeys;
        }

        MalahitCallResult<ScheduleResponse> result =
            await _apiClient.CallWidgetAsync<ScheduleResponse>(
                "apiWDGT_Ev1Schedule",
                parameters,
                cancellationToken);

        return ApiResponseHelper.ToActionResult(this, result);
    }

    [HttpPost("create")]
    public async Task<IActionResult> CreateBooking(
        [FromBody] CreateBookingRequest request,
        CancellationToken cancellationToken)
    {
        if (request.SchedulerKey <= 0)
        {
            return BadRequest(new { message = "Не указан ключ планировщика" });
        }

        if (string.IsNullOrWhiteSpace(request.ClientName))
        {
            return BadRequest(new { message = "Введите ваше имя" });
        }

        if (string.IsNullOrWhiteSpace(request.Start))
        {
            return BadRequest(new { message = "Выберите дату и время визита" });
        }

        PhoneInfo? phone = ParsePhone(request.PhoneRaw, request.DefaultCountryCode);
        if (phone == null)
        {
            return BadRequest(new { message = "Введите корректный 10-значный номер телефона" });
        }

        Dictionary<string, object?> eventItem = new()
        {
            ["Start"] = request.Start
        };

        if (request.ProfessionKey.HasValue)
        {
            eventItem["ProfessionKey"] = request.ProfessionKey.Value;
        }

        if (request.ResourceKey.HasValue)
        {
            eventItem["ResourceKey"] = request.ResourceKey.Value;
        }

        if (request.ServiceKeys.Count > 0)
        {
            eventItem["ServiceKeys"] = request.ServiceKeys;
        }

        Dictionary<string, object?> parameters = new()
        {
            ["SchedulerKey"] = request.SchedulerKey,
            ["Events"] = new List<Dictionary<string, object?>> { eventItem },
            ["Comments"] = request.Comments ?? "",
            ["NotificationTime"] = string.IsNullOrWhiteSpace(request.NotificationTime)
                ? null
                : request.NotificationTime,
            ["ClientName"] = request.ClientName.Trim(),
            ["Phone"] = phone
        };

        if (!string.IsNullOrWhiteSpace(request.TemporaryPassword))
        {
            parameters["TemporaryPassword"] = request.TemporaryPassword.Trim();
        }

        MalahitCallResult<Ev1CreateRawResponse> result =
            await _apiClient.CallWidgetAsync<Ev1CreateRawResponse>(
                "apiWDGT_Ev1Create",
                parameters,
                cancellationToken);

        if (!result.IsSuccess)
        {
            return ApiResponseHelper.ToActionResult(this, result);
        }

        if (!string.IsNullOrEmpty(result.Warning))
        {
            return Ok(new CreateBookingResultDto
            {
                Created = false,
                Warning = result.Warning,
                WarningCode = result.WarningCode
            });
        }

        if (result.Data?.TemporaryPassword != null)
        {
            return Ok(new CreateBookingResultDto
            {
                Created = false,
                RequiresTemporaryPassword = true,
                TemporaryPassword = result.Data.TemporaryPassword,
                Message = "На указанный номер отправлен временный пароль"
            });
        }

        return Created("", new CreateBookingResultDto
        {
            Created = true,
            Message = "Запись успешно создана в расписании CRM «Малахит»"
        });
    }

    private static List<int> ParseServiceKeys(string? rawKeys)
    {
        List<int> result = new();
        if (string.IsNullOrWhiteSpace(rawKeys))
        {
            return result;
        }

        string[] parts = rawKeys.Split(',', StringSplitOptions.RemoveEmptyEntries);
        foreach (string part in parts)
        {
            if (int.TryParse(part.Trim(), out int key) && key > 0)
            {
                result.Add(key);
            }
        }

        return result;
    }

    private static PhoneInfo? ParsePhone(string? rawPhone, string? defaultCountryCode)
    {
        if (string.IsNullOrWhiteSpace(rawPhone))
        {
            return null;
        }

        string digits = "";
        foreach (char ch in rawPhone)
        {
            if (char.IsDigit(ch))
            {
                digits += ch;
            }
        }

        if (digits.Length == 11 && (digits.StartsWith('7') || digits.StartsWith('8')))
        {
            digits = digits.Substring(1);
        }

        if (digits.Length != 10 || !long.TryParse(digits, out long number))
        {
            return null;
        }

        return new PhoneInfo
        {
            CountryCode = string.IsNullOrWhiteSpace(defaultCountryCode) ? "+7" : defaultCountryCode,
            Number = number
        };
    }
}
