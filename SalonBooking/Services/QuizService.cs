using Microsoft.EntityFrameworkCore;
using SalonBooking.Data;
using SalonBooking.Models;

namespace SalonBooking.Services;

// Простой сервис опросника: читает Questions/Answers/Answer_services и фильтрует услуги и мастеров CRM по бюджету
public class QuizService
{
    private readonly SalonQuizDbContext _db;
    private readonly MalahitApiClient _apiClient;

    public QuizService(SalonQuizDbContext db, MalahitApiClient apiClient)
    {
        _db = db;
        _apiClient = apiClient;
    }

    public async Task<List<QuizQuestionDto>> GetQuestionsAsync(CancellationToken cancellationToken)
    {
        List<Question> questions = await _db.Questions
            .OrderBy(q => q.StepOrder)
            .ToListAsync(cancellationToken);

        List<Answer> answers = await _db.Answers
            .OrderBy(a => a.IdAnswer)
            .ToListAsync(cancellationToken);

        List<QuizQuestionDto> result = new();

        foreach (Question question in questions)
        {
            QuizQuestionDto dto = new()
            {
                IdQuestion = question.IdQuestion,
                TextQuestion = question.TextQuestion,
                StepOrder = question.StepOrder
            };

            foreach (Answer answer in answers)
            {
                if (answer.IdQuestion == question.IdQuestion)
                {
                    dto.Answers.Add(new QuizAnswerDto
                    {
                        IdAnswer = answer.IdAnswer,
                        TextAnswer = answer.TextAnswer
                    });
                }
            }

            result.Add(dto);
        }

        return result;
    }

    public async Task<MalahitCallResult<QuizRecommendResponse>> RecommendAsync(
        QuizRecommendRequest request,
        CancellationToken cancellationToken)
    {
        List<Answer> answers = await _db.Answers.ToListAsync(cancellationToken);
        List<AnswerService> links = await _db.AnswerServices.ToListAsync(cancellationToken);

        // Собираем ключи услуг CRM из таблицы Answer_services по выбранным ответам
        List<int> lengthKeys = new();
        List<int> procedureKeys = new();
        string lengthText = "";
        List<string> procedureTexts = new();

        foreach (Answer answer in answers)
        {
            if (request.LengthAnswerId.HasValue && answer.IdAnswer == request.LengthAnswerId.Value)
            {
                lengthText = answer.TextAnswer;
                AddServiceKeys(lengthKeys, links, answer.IdAnswer);
            }

            if (request.ProcedureAnswerIds.Contains(answer.IdAnswer))
            {
                procedureTexts.Add(answer.TextAnswer);
                AddServiceKeys(procedureKeys, links, answer.IdAnswer);
            }
        }

        List<int> targetServiceKeys = CombineServiceKeys(lengthKeys, procedureKeys);

        // Запрашиваем актуальные цены услуг из CRM «Малахит»
        MalahitCallResult<ServiceCatalog> servicesResult =
            await _apiClient.CallWidgetAsync<ServiceCatalog>(
                "apiWDGT_Ev1Services",
                new Dictionary<string, object?>
                {
                    ["SchedulerKey"] = request.SchedulerKey
                },
                cancellationToken);

        if (!servicesResult.IsSuccess || !string.IsNullOrEmpty(servicesResult.Warning))
        {
            return new MalahitCallResult<QuizRecommendResponse>
            {
                IsSuccess = servicesResult.IsSuccess,
                StatusCode = servicesResult.StatusCode,
                ErrorMessage = servicesResult.ErrorMessage,
                Warning = servicesResult.Warning,
                WarningCode = servicesResult.WarningCode
            };
        }

        // Оставляем только услуги из выбранных связей, цена которых не превышает бюджет
        List<int> matchedServiceKeys = new();
        if (servicesResult.Data != null)
        {
            foreach (ServiceCategory category in servicesResult.Data.Categories)
            {
                foreach (ServiceItem service in category.Services)
                {
                    if (service.Blocked != null)
                    {
                        continue;
                    }

                    if (targetServiceKeys.Count > 0 && !targetServiceKeys.Contains(service.Key))
                    {
                        continue;
                    }

                    decimal price = service.Price ?? 0;
                    if (price <= request.MaxBudget && !matchedServiceKeys.Contains(service.Key))
                    {
                        matchedServiceKeys.Add(service.Key);
                    }
                }
            }
        }

        List<EssenceItem> specialists = new();
        bool anyEmployee = false;

        if (matchedServiceKeys.Count > 0)
        {
            Dictionary<int, EssenceItem> uniqueByResource = new();

            // Запрашиваем мастеров по найденным услугам и исключаем заблокированных
            foreach (int serviceKey in matchedServiceKeys)
            {
                MalahitCallResult<EssencesResponse> essencesResult =
                    await _apiClient.CallWidgetAsync<EssencesResponse>(
                        "apiWDGT_Ev1Essences",
                        new Dictionary<string, object?>
                        {
                            ["SchedulerKey"] = request.SchedulerKey,
                            ["ServiceKeys"] = new List<int> { serviceKey }
                        },
                        cancellationToken);

                if (!essencesResult.IsSuccess || !string.IsNullOrEmpty(essencesResult.Warning))
                {
                    return new MalahitCallResult<QuizRecommendResponse>
                    {
                        IsSuccess = essencesResult.IsSuccess,
                        StatusCode = essencesResult.StatusCode,
                        ErrorMessage = essencesResult.ErrorMessage,
                        Warning = essencesResult.Warning,
                        WarningCode = essencesResult.WarningCode
                    };
                }

                if (essencesResult.Data == null)
                {
                    continue;
                }

                if (essencesResult.Data.AnyEmployee)
                {
                    anyEmployee = true;
                }

                foreach (EssenceItem essence in essencesResult.Data.Essences)
                {
                    if (essence.Blocked != null || essence.Resource == null)
                    {
                        continue;
                    }

                    if (!uniqueByResource.ContainsKey(essence.Resource.Key))
                    {
                        uniqueByResource[essence.Resource.Key] = essence;
                    }
                }
            }

            foreach (EssenceItem item in uniqueByResource.Values)
            {
                specialists.Add(item);
            }

            // Сортируем подходящих специалистов по рейтингу по убыванию
            SortByRatingDescending(specialists);
        }

        string lengthLabel = string.IsNullOrEmpty(lengthText) ? "Любая длина" : lengthText;
        string procLabel = procedureTexts.Count > 0 ? string.Join(", ", procedureTexts) : "Любая процедура";
        string filterText = $"{lengthLabel} · {procLabel} · до {request.MaxBudget:N0} ₽";

        int? recommendedServiceKey = matchedServiceKeys.Count > 0 ? matchedServiceKeys[0] : null;
        string? emptyMessage = specialists.Count == 0 ? "Ничего не найдено" : null;

        return new MalahitCallResult<QuizRecommendResponse>
        {
            IsSuccess = true,
            StatusCode = 200,
            Data = new QuizRecommendResponse
            {
                FilterText = filterText,
                MatchedServiceKeys = matchedServiceKeys,
                RecommendedServiceKey = recommendedServiceKey,
                AnyEmployee = anyEmployee && specialists.Count > 0,
                Specialists = specialists,
                Message = emptyMessage
            }
        };
    }

    private static void AddServiceKeys(List<int> target, List<AnswerService> links, int idAnswer)
    {
        foreach (AnswerService link in links)
        {
            if (link.IdAnswer == idAnswer && !target.Contains(link.CrmServiceKey))
            {
                target.Add(link.CrmServiceKey);
            }
        }
    }

    private static List<int> CombineServiceKeys(List<int> lengthKeys, List<int> procedureKeys)
    {
        if (lengthKeys.Count > 0 && procedureKeys.Count > 0)
        {
            List<int> intersection = new();
            foreach (int key in procedureKeys)
            {
                if (lengthKeys.Contains(key))
                {
                    intersection.Add(key);
                }
            }

            if (intersection.Count > 0)
            {
                return intersection;
            }

            return procedureKeys;
        }

        if (procedureKeys.Count > 0)
        {
            return procedureKeys;
        }

        return lengthKeys;
    }

    private static void SortByRatingDescending(List<EssenceItem> items)
    {
        for (int i = 0; i < items.Count - 1; i++)
        {
            for (int j = i + 1; j < items.Count; j++)
            {
                decimal ratingI = items[i].Employee?.Fame?.Rating ?? 0;
                decimal ratingJ = items[j].Employee?.Fame?.Rating ?? 0;

                if (ratingJ > ratingI)
                {
                    EssenceItem temp = items[i];
                    items[i] = items[j];
                    items[j] = temp;
                }
            }
        }
    }
}
