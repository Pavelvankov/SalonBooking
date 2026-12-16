namespace SalonBooking.Models;

public class MalahitCallResult<T>
{
    public bool IsSuccess { get; set; }
    public int StatusCode { get; set; }
    public string? ErrorMessage { get; set; }
    public string? Warning { get; set; }
    public int? WarningCode { get; set; }
    public T? Data { get; set; }
}

public class MalahitBinaryResult
{
    public bool IsSuccess { get; set; }
    public int StatusCode { get; set; }
    public string? ErrorMessage { get; set; }
    public string? Warning { get; set; }
    public string ContentType { get; set; } = "image/jpeg";
    public byte[] Bytes { get; set; } = Array.Empty<byte>();
}

public class SalonInfoDto
{
    public int BranchKey { get; set; }
    public int SchedulerKey { get; set; }
    public string BranchName { get; set; } = "";
    public string AddressInfo { get; set; } = "";
    public string ScheduleInfo { get; set; } = "";
    public string Phone { get; set; } = "";
    public decimal? Rating { get; set; }
    public int? ReviewCount { get; set; }
    public bool HasBranchPhoto { get; set; }
    public string DefaultCountryCode { get; set; } = "+7";
    public bool AllowProfessionSelection { get; set; }
    public bool AllowEmployeeSelection { get; set; }
    public bool AllowServiceSelection { get; set; }
    public bool AllowMultipleEntries { get; set; }
    public List<NotificationOption>? NotificationTimeList { get; set; }
}

public class QuizQuestionDto
{
    public int IdQuestion { get; set; }
    public string TextQuestion { get; set; } = "";
    public int StepOrder { get; set; }
    public List<QuizAnswerDto> Answers { get; set; } = new();
}

public class QuizAnswerDto
{
    public int IdAnswer { get; set; }
    public string TextAnswer { get; set; } = "";
}

public class QuizRecommendRequest
{
    public int SchedulerKey { get; set; }
    public int? LengthAnswerId { get; set; }
    public List<int> ProcedureAnswerIds { get; set; } = new();
    public decimal MaxBudget { get; set; }
}

public class QuizRecommendResponse
{
    public string FilterText { get; set; } = "";
    public List<int> MatchedServiceKeys { get; set; } = new();
    public int? RecommendedServiceKey { get; set; }
    public bool AnyEmployee { get; set; }
    public List<EssenceItem> Specialists { get; set; } = new();
    public string? Message { get; set; }
}

public class BlockedServicesRequest
{
    public int SchedulerKey { get; set; }
    public int? ProfessionKey { get; set; }
    public int? ResourceKey { get; set; }
    public string? Start { get; set; }
    public List<int> ServiceKeys { get; set; } = new();
}

public class CreateBookingRequest
{
    public int SchedulerKey { get; set; }
    public int? ProfessionKey { get; set; }
    public int? ResourceKey { get; set; }
    public string Start { get; set; } = "";
    public List<int> ServiceKeys { get; set; } = new();
    public string? Comments { get; set; }
    public string? NotificationTime { get; set; }
    public string ClientName { get; set; } = "";
    public string PhoneRaw { get; set; } = "";
    public string DefaultCountryCode { get; set; } = "+7";
    public string? TemporaryPassword { get; set; }
}

public class CreateBookingResultDto
{
    public bool Created { get; set; }
    public bool RequiresTemporaryPassword { get; set; }
    public TemporaryPasswordInfo? TemporaryPassword { get; set; }
    public string? Warning { get; set; }
    public int? WarningCode { get; set; }
    public string? Message { get; set; }
}
