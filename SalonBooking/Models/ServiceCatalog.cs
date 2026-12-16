namespace SalonBooking.Models;

public class ServiceCatalog
{
    public List<ServiceCategory> Categories { get; set; } = new();
}

public class ServiceCategory
{
    public string Name { get; set; } = "";
    public List<ServiceItem> Services { get; set; } = new();
}

public class ServiceItem
{
    public int Key { get; set; }
    public string Name { get; set; } = "";
    public bool PhotoExists { get; set; }
    public decimal? Price { get; set; }
    public decimal? PriceMax { get; set; }
    public string? ServiceTime { get; set; }
    public string? ServiceTimeMax { get; set; }
    public string? Description { get; set; }
    public bool Selected { get; set; }
    public BlockedInfo? Blocked { get; set; }
}
