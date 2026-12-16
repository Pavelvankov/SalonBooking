using SalonBooking.Models;

namespace SalonBooking.Services;

// Сервис для совместимости с существующим маршрутом GET /api/v1/services
public class MalahitParser
{
    private readonly MalahitApiClient _apiClient;

    public MalahitParser(MalahitApiClient apiClient)
    {
        _apiClient = apiClient;
    }

    public async Task<ServiceCatalog> GetServicesAsync(CancellationToken cancellationToken)
    {
        MalahitCallResult<BranchesResponse> branchesResult =
            await _apiClient.CallWidgetAsync<BranchesResponse>(
                "apiWDGT_GetBranches",
                new Dictionary<string, object?>
                {
                    ["BranchGroup"] = _apiClient.BranchGroup
                },
                cancellationToken);

        if (!branchesResult.IsSuccess || branchesResult.Data == null)
        {
            throw new InvalidOperationException(
                branchesResult.ErrorMessage ?? "Не удалось получить филиалы из API Малахит");
        }

        int? schedulerKey = FindSchedulerKey(branchesResult.Data);
        if (schedulerKey == null)
        {
            return new ServiceCatalog();
        }

        MalahitCallResult<ServiceCatalog> servicesResult =
            await _apiClient.CallWidgetAsync<ServiceCatalog>(
                "apiWDGT_Ev1Services",
                new Dictionary<string, object?>
                {
                    ["SchedulerKey"] = schedulerKey.Value
                },
                cancellationToken);

        if (!servicesResult.IsSuccess)
        {
            throw new InvalidOperationException(
                servicesResult.ErrorMessage ?? "Не удалось получить услуги из API Малахит");
        }

        return servicesResult.Data ?? new ServiceCatalog();
    }

    private static int? FindSchedulerKey(BranchesResponse branches)
    {
        foreach (CityInfo city in branches.Cities)
        {
            foreach (BranchSummary branch in city.Branches)
            {
                foreach (VisitOption option in branch.VisitOptions)
                {
                    if (option.EventCode == 1)
                    {
                        return option.SchedulerKey;
                    }
                }
            }
        }

        return null;
    }
}
