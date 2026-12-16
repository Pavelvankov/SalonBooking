using Microsoft.AspNetCore.Mvc;
using SalonBooking.Models;
using SalonBooking.Services;

namespace SalonBooking.Controllers;

[ApiController]
[Route("api/v1/[controller]")]
public class SalonController : ControllerBase
{
    private readonly MalahitApiClient _apiClient;

    public SalonController(MalahitApiClient apiClient)
    {
        _apiClient = apiClient;
    }

    // Получает стартовые настройки виджета, первый филиал с индивидуальной записью и его детали
    [HttpGet("init")]
    public async Task<IActionResult> GetInit(CancellationToken cancellationToken)
    {
        MalahitCallResult<InitializationResponse> initResult =
            await _apiClient.CallWidgetAsync<InitializationResponse>(
                "apiWDGT_Initialization",
                new Dictionary<string, object?>
                {
                    ["BranchGroup"] = _apiClient.BranchGroup
                },
                cancellationToken);

        if (!initResult.IsSuccess || !string.IsNullOrEmpty(initResult.Warning))
        {
            return ApiResponseHelper.ToActionResult(this, initResult);
        }

        MalahitCallResult<BranchesResponse> branchesResult =
            await _apiClient.CallWidgetAsync<BranchesResponse>(
                "apiWDGT_GetBranches",
                new Dictionary<string, object?>
                {
                    ["BranchGroup"] = _apiClient.BranchGroup
                },
                cancellationToken);

        if (!branchesResult.IsSuccess || !string.IsNullOrEmpty(branchesResult.Warning))
        {
            return ApiResponseHelper.ToActionResult(this, branchesResult);
        }

        BranchSummary? selectedBranch = null;
        VisitOption? selectedOption = null;

        if (branchesResult.Data != null)
        {
            foreach (CityInfo city in branchesResult.Data.Cities)
            {
                foreach (BranchSummary branch in city.Branches)
                {
                    foreach (VisitOption option in branch.VisitOptions)
                    {
                        if (option.EventCode == 1)
                        {
                            selectedBranch = branch;
                            selectedOption = option;
                            break;
                        }
                    }

                    if (selectedBranch != null)
                    {
                        break;
                    }
                }

                if (selectedBranch != null)
                {
                    break;
                }
            }
        }

        if (selectedBranch == null || selectedOption == null)
        {
            return NotFound(new { message = "Не найден филиал с индивидуальной записью" });
        }

        MalahitCallResult<BranchDetailsResponse> detailsResult =
            await _apiClient.CallWidgetAsync<BranchDetailsResponse>(
                "apiWDGT_BranchDetails",
                new Dictionary<string, object?>
                {
                    ["BranchKey"] = selectedBranch.Key
                },
                cancellationToken);

        if (!detailsResult.IsSuccess || !string.IsNullOrEmpty(detailsResult.Warning))
        {
            return ApiResponseHelper.ToActionResult(this, detailsResult);
        }

        BranchDetailsResponse? details = detailsResult.Data;
        InitializationResponse? initData = initResult.Data;

        SalonInfoDto info = new()
        {
            BranchKey = selectedBranch.Key,
            SchedulerKey = selectedOption.SchedulerKey,
            BranchName = details?.Name ?? selectedBranch.Name,
            AddressInfo = details?.AddressInfo ?? selectedBranch.AddressInfo ?? "",
            ScheduleInfo = details?.ScheduleInfo ?? selectedBranch.ScheduleInfo ?? "",
            Phone = selectedBranch.Phone ?? "",
            Rating = details?.Fame?.Rating,
            ReviewCount = details?.Fame?.ReviewCount,
            HasBranchPhoto = details?.PhotoExists ?? false,
            DefaultCountryCode = initData?.DefaultCountryCode ?? "+7",
            AllowProfessionSelection = selectedOption.AllowProfessionSelection,
            AllowEmployeeSelection = selectedOption.AllowEmployeeSelection,
            AllowServiceSelection = selectedOption.AllowServiceSelection,
            AllowMultipleEntries = selectedOption.AllowMultipleEntries,
            NotificationTimeList = initData?.NotificationTimeList
        };

        return Ok(info);
    }

    [HttpGet("branch-photo/{branchKey:int}")]
    public async Task<IActionResult> GetBranchPhoto(
        [FromRoute] int branchKey,
        CancellationToken cancellationToken)
    {
        if (branchKey <= 0)
        {
            return BadRequest(new { message = "Некорректный ключ филиала" });
        }

        MalahitBinaryResult result = await _apiClient.CallWidgetBinaryAsync(
            "apiWDGT_BranchPhoto",
            new Dictionary<string, object?>
            {
                ["BranchKey"] = branchKey
            },
            cancellationToken);

        return ApiResponseHelper.ToBinaryResult(this, result);
    }

    [HttpGet("employee-photo/{employeeKey:int}")]
    public async Task<IActionResult> GetEmployeePhoto(
        [FromRoute] int employeeKey,
        CancellationToken cancellationToken)
    {
        if (employeeKey <= 0)
        {
            return BadRequest(new { message = "Некорректный ключ сотрудника" });
        }

        MalahitBinaryResult result = await _apiClient.CallWidgetBinaryAsync(
            "apiWDGT_EmployeePhoto",
            new Dictionary<string, object?>
            {
                ["EmployeeKey"] = employeeKey
            },
            cancellationToken);

        return ApiResponseHelper.ToBinaryResult(this, result);
    }

    [HttpGet("resource-photo/{resourceKey:int}")]
    public async Task<IActionResult> GetResourcePhoto(
        [FromRoute] int resourceKey,
        CancellationToken cancellationToken)
    {
        if (resourceKey <= 0)
        {
            return BadRequest(new { message = "Некорректный ключ ресурса" });
        }

        MalahitBinaryResult result = await _apiClient.CallWidgetBinaryAsync(
            "apiWDGT_ResourcePhoto",
            new Dictionary<string, object?>
            {
                ["ResourceKey"] = resourceKey
            },
            cancellationToken);

        return ApiResponseHelper.ToBinaryResult(this, result);
    }
}
