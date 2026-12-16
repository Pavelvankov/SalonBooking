namespace SalonBooking.Services;

// Хранит текущий токен CRM «Малахит» в памяти и отслеживает срок его жизни (55 минут)
public class MalahitTokenStore
{
    private string? _token;
    private DateTime _issuedAtUtc;
    private readonly SemaphoreSlim _semaphore = new(1, 1);

    public SemaphoreSlim Lock => _semaphore;

    public string? GetValidToken()
    {
        if (string.IsNullOrEmpty(_token))
        {
            return null;
        }

        // По документации токен живёт 1 час — обновляем заранее через 55 минут
        if (DateTime.UtcNow - _issuedAtUtc >= TimeSpan.FromMinutes(55))
        {
            return null;
        }

        return _token;
    }

    public void SetToken(string token)
    {
        _token = token;
        _issuedAtUtc = DateTime.UtcNow;
    }

    public void ClearToken()
    {
        _token = null;
        _issuedAtUtc = DateTime.MinValue;
    }
}
