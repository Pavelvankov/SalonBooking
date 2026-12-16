namespace SalonBooking.Models;

public class BlockedInfo
{
    public string Description { get; set; } = "";
    public bool? AllowTimeSelection { get; set; }
}

public class FameInfo
{
    public decimal Rating { get; set; }
    public int ReviewCount { get; set; }
}

public class PhoneInfo
{
    public string CountryCode { get; set; } = "+7";
    public long Number { get; set; }
}

public class NotificationOption
{
    public string Caption { get; set; } = "";
    public string NotificationTime { get; set; } = "";
}

public class InitializationResponse
{
    public string? Logo { get; set; }
    public string? UrlTermsOfUse { get; set; }
    public string? DefaultCountryCode { get; set; }
    public bool AllowUnspecifiedGender { get; set; }
    public List<NotificationOption>? NotificationTimeList { get; set; }
}

public class BranchesResponse
{
    public List<CityInfo> Cities { get; set; } = new();
}

public class CityInfo
{
    public string Name { get; set; } = "";
    public int BranchCount { get; set; }
    public List<BranchSummary> Branches { get; set; } = new();
}

public class BranchSummary
{
    public int Key { get; set; }
    public string Name { get; set; } = "";
    public string? AddressInfo { get; set; }
    public string? ScheduleInfo { get; set; }
    public string? Phone { get; set; }
    public List<VisitOption> VisitOptions { get; set; } = new();
}

public class VisitOption
{
    public int SchedulerKey { get; set; }
    public int EventCode { get; set; }
    public string Name { get; set; } = "";
    public string? Description { get; set; }
    public bool AllowProfessionSelection { get; set; }
    public bool AllowEmployeeSelection { get; set; }
    public bool AllowServiceSelection { get; set; }
    public bool AllowMultipleEntries { get; set; }
    public bool AllowVisitOnlyAuthUsers { get; set; }
}

public class BranchDetailsResponse
{
    public int Key { get; set; }
    public string Name { get; set; } = "";
    public FameInfo? Fame { get; set; }
    public bool PhotoExists { get; set; }
    public string? Description { get; set; }
    public string? ScheduleInfo { get; set; }
    public string? AddressInfo { get; set; }
}

public class ProfessionsResponse
{
    public List<ProfessionItem> Professions { get; set; } = new();
}

public class ProfessionItem
{
    public int Key { get; set; }
    public string Name { get; set; } = "";
    public BlockedInfo? Blocked { get; set; }
}

public class EssencesResponse
{
    public bool AnyEmployee { get; set; }
    public List<ServiceAdjustment> AnyEmployeeServices { get; set; } = new();
    public List<EssenceItem> Essences { get; set; } = new();
}

public class EssenceItem
{
    public string Name { get; set; } = "";
    public string? ProfessionName { get; set; }
    public ResourceRef? Resource { get; set; }
    public EmployeeRef? Employee { get; set; }
    public BlockedInfo? Blocked { get; set; }
    public List<ServiceAdjustment> Services { get; set; } = new();
    public List<TimeSlotItem> TimeSlots { get; set; } = new();
}

public class ResourceRef
{
    public int Key { get; set; }
    public bool PhotoExists { get; set; }
}

public class EmployeeRef
{
    public int Key { get; set; }
    public bool PhotoExists { get; set; }
    public FameInfo? Fame { get; set; }
    public string? Gender { get; set; }
}

public class ServiceAdjustment
{
    public int Key { get; set; }
    public decimal? Price { get; set; }
    public decimal? PriceMax { get; set; }
    public string? ServiceTime { get; set; }
    public string? ServiceTimeMax { get; set; }
}

public class EmployeeDetailsResponse
{
    public int Key { get; set; }
    public string FullName { get; set; } = "";
    public string? ProfessionName { get; set; }
    public bool PhotoExists { get; set; }
    public FameInfo? Fame { get; set; }
    public string? Gender { get; set; }
    public string? ShortDescription { get; set; }
    public string? Description { get; set; }
    public string? Education { get; set; }
}

public class BlockedServicesResponse
{
    public List<BlockedServiceItem> BlockedServices { get; set; } = new();
}

public class BlockedServiceItem
{
    public int Key { get; set; }
    public string Description { get; set; } = "";
}

public class ScheduleResponse
{
    public List<ScheduleDay> Schedule { get; set; } = new();
}

public class ScheduleDay
{
    public string Date { get; set; } = "";
    public List<TimeSlotItem> TimeSlots { get; set; } = new();
}

public class TimeSlotItem
{
    public string Start { get; set; } = "";
}

public class TemporaryPasswordInfo
{
    public string Operation { get; set; } = "";
    public int Lifetime { get; set; }
}

public class Ev1CreateRawResponse
{
    public TemporaryPasswordInfo? TemporaryPassword { get; set; }
}
