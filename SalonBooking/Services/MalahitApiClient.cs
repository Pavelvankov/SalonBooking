using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using SalonBooking.Models;

namespace SalonBooking.Services;

// Клиент для работы с API CRM «Малахит» с автоматическим обновлением токена и обработкой ошибок
public class MalahitApiClient
{
    private readonly IHttpClientFactory _httpClientFactory;
    private readonly MalahitTokenStore _tokenStore;
    private readonly ILogger<MalahitApiClient> _logger;
    private readonly string _authUrl;
    private readonly string _widgetUrl;
    private readonly string _serviceId;
    private readonly string _login;
    private readonly string _password;
    private readonly int _branchGroup;

    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        PropertyNameCaseInsensitive = true
    };

    private static readonly JsonSerializerOptions RequestJsonOptions = new()
    {
        PropertyNamingPolicy = null,
        DictionaryKeyPolicy = null
    };

    public MalahitApiClient(
        IHttpClientFactory httpClientFactory,
        MalahitTokenStore tokenStore,
        IConfiguration configuration,
        ILogger<MalahitApiClient> logger)
    {
        _httpClientFactory = httpClientFactory;
        _tokenStore = tokenStore;
        _logger = logger;

        _authUrl = configuration["Malahit:AuthUrl"] ?? "https://api.malahit.com:4438/auth/token";
        _widgetUrl = configuration["Malahit:WidgetUrl"] ?? "https://api.malahit.com:4438/services/widget";
        _serviceId = configuration["Malahit:ServiceId"] ?? "A6B85F73-E35B-4DF2-B0FE-87013A517182";
        _login = configuration["Malahit:Login"] ?? "";
        _password = configuration["Malahit:Password"] ?? "";
        _branchGroup = configuration.GetValue<int>("Malahit:BranchGroup", 1);
    }

    public int BranchGroup => _branchGroup;

    public async Task<MalahitCallResult<T>> CallWidgetAsync<T>(
        string procedure,
        Dictionary<string, object?> parameters,
        CancellationToken cancellationToken)
    {
        try
        {
            string? token = await GetTokenAsync(false, cancellationToken);
            if (string.IsNullOrEmpty(token))
            {
                return ErrorResult<T>(502, "Не удалось получить токен авторизации CRM «Малахит»");
            }

            using HttpResponseMessage response = await SendWidgetHttpAsync(
                token,
                procedure,
                parameters,
                null,
                cancellationToken);

            // Если токен истёк на стороне сервера (401 jwt expired), обновляем токен и повторяем запрос один раз
            if (response.StatusCode == HttpStatusCode.Unauthorized)
            {
                _tokenStore.ClearToken();
                string? newToken = await GetTokenAsync(true, cancellationToken);
                if (string.IsNullOrEmpty(newToken))
                {
                    return ErrorResult<T>(401, "Ошибка авторизации в CRM «Малахит»");
                }

                using HttpResponseMessage retryResponse = await SendWidgetHttpAsync(
                    newToken,
                    procedure,
                    parameters,
                    null,
                    cancellationToken);

                return await ParseWidgetResponseAsync<T>(retryResponse, procedure, cancellationToken);
            }

            return await ParseWidgetResponseAsync<T>(response, procedure, cancellationToken);
        }
        catch (HttpRequestException exception)
        {
            _logger.LogError(exception, "Ошибка сети при обращении к CRM «Малахит» ({Procedure})", procedure);
            return ErrorResult<T>(502, "Не удалось связаться с сервером CRM «Малахит»");
        }
        catch (TaskCanceledException exception)
        {
            _logger.LogError(exception, "Превышено время ожидания ответа от CRM «Малахит» ({Procedure})", procedure);
            return ErrorResult<T>(504, "Сервер CRM «Малахит» не ответил вовремя");
        }
        catch (JsonException exception)
        {
            _logger.LogError(exception, "Ошибка разбора JSON от CRM «Малахит» ({Procedure})", procedure);
            return ErrorResult<T>(502, "Получен некорректный ответ от CRM «Малахит»");
        }
    }

    public async Task<MalahitBinaryResult> CallWidgetBinaryAsync(
        string procedure,
        Dictionary<string, object?> parameters,
        CancellationToken cancellationToken)
    {
        try
        {
            string? token = await GetTokenAsync(false, cancellationToken);
            if (string.IsNullOrEmpty(token))
            {
                return new MalahitBinaryResult
                {
                    IsSuccess = false,
                    StatusCode = 502,
                    ErrorMessage = "Не удалось получить токен авторизации CRM «Малахит»"
                };
            }

            using HttpResponseMessage response = await SendWidgetHttpAsync(
                token,
                procedure,
                parameters,
                "binary",
                cancellationToken);

            if (response.StatusCode == HttpStatusCode.Unauthorized)
            {
                _tokenStore.ClearToken();
                string? newToken = await GetTokenAsync(true, cancellationToken);
                if (string.IsNullOrEmpty(newToken))
                {
                    return new MalahitBinaryResult
                    {
                        IsSuccess = false,
                        StatusCode = 401,
                        ErrorMessage = "Ошибка авторизации в CRM «Малахит»"
                    };
                }

                using HttpResponseMessage retryResponse = await SendWidgetHttpAsync(
                    newToken,
                    procedure,
                    parameters,
                    "binary",
                    cancellationToken);

                return await ParseBinaryResponseAsync(retryResponse, cancellationToken);
            }

            return await ParseBinaryResponseAsync(response, cancellationToken);
        }
        catch (HttpRequestException exception)
        {
            _logger.LogError(exception, "Ошибка сети при загрузке изображения ({Procedure})", procedure);
            return new MalahitBinaryResult
            {
                IsSuccess = false,
                StatusCode = 502,
                ErrorMessage = "Ошибка соединения с сервером CRM «Малахит»"
            };
        }
        catch (TaskCanceledException exception)
        {
            _logger.LogError(exception, "Таймаут при загрузке изображения ({Procedure})", procedure);
            return new MalahitBinaryResult
            {
                IsSuccess = false,
                StatusCode = 504,
                ErrorMessage = "Сервер CRM «Малахит» не ответил вовремя"
            };
        }
        catch (JsonException exception)
        {
            _logger.LogError(exception, "Ошибка JSON при загрузке изображения ({Procedure})", procedure);
            return new MalahitBinaryResult
            {
                IsSuccess = false,
                StatusCode = 502,
                ErrorMessage = "Получен некорректный ответ от CRM «Малахит»"
            };
        }
    }

    private async Task<string?> GetTokenAsync(bool forceRefresh, CancellationToken cancellationToken)
    {
        if (!forceRefresh)
        {
            string? cached = _tokenStore.GetValidToken();
            if (!string.IsNullOrEmpty(cached))
            {
                return cached;
            }
        }

        await _tokenStore.Lock.WaitAsync(cancellationToken);
        try
        {
            if (!forceRefresh)
            {
                string? cached = _tokenStore.GetValidToken();
                if (!string.IsNullOrEmpty(cached))
                {
                    return cached;
                }
            }

            if (string.IsNullOrWhiteSpace(_login) || string.IsNullOrWhiteSpace(_password))
            {
                _logger.LogError("Не заданы Malahit:Login или Malahit:Password в User Secrets");
                return null;
            }

            HttpClient http = _httpClientFactory.CreateClient();
            using HttpResponseMessage response = await http.PostAsJsonAsync(
                _authUrl,
                new
                {
                    serviceId = _serviceId,
                    login = _login,
                    password = _password
                },
                cancellationToken);

            if (!response.IsSuccessStatusCode)
            {
                string errorText = await response.Content.ReadAsStringAsync(cancellationToken);
                _logger.LogWarning("CRM вернула статус {StatusCode} при запросе токена: {Body}", response.StatusCode, errorText);
                return null;
            }

            using Stream stream = await response.Content.ReadAsStreamAsync(cancellationToken);
            using JsonDocument json = await JsonDocument.ParseAsync(stream, cancellationToken: cancellationToken);

            if (!json.RootElement.TryGetProperty("token", out JsonElement tokenElement))
            {
                return null;
            }

            string? token = tokenElement.GetString();
            if (string.IsNullOrEmpty(token))
            {
                return null;
            }

            _tokenStore.SetToken(token);
            return token;
        }
        finally
        {
            _tokenStore.Lock.Release();
        }
    }

    private async Task<HttpResponseMessage> SendWidgetHttpAsync(
        string token,
        string procedure,
        Dictionary<string, object?> parameters,
        string? resultType,
        CancellationToken cancellationToken)
    {
        HttpClient http = _httpClientFactory.CreateClient();
        using HttpRequestMessage request = new(HttpMethod.Post, _widgetUrl);
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);

        Dictionary<string, object?> payload = new()
        {
            ["procedure"] = procedure,
            ["parameters"] = parameters
        };

        if (!string.IsNullOrEmpty(resultType))
        {
            payload["resultType"] = resultType;
        }

        request.Content = JsonContent.Create(payload, options: RequestJsonOptions);
        return await http.SendAsync(request, cancellationToken);
    }

    private async Task<MalahitCallResult<T>> ParseWidgetResponseAsync<T>(
        HttpResponseMessage response,
        string procedure,
        CancellationToken cancellationToken)
    {
        if (response.StatusCode == HttpStatusCode.ServiceUnavailable)
        {
            return ErrorResult<T>(503, "Онлайн-запись временно приостановлена");
        }

        string rawBody = await response.Content.ReadAsStringAsync(cancellationToken);

        if (!response.IsSuccessStatusCode)
        {
            _logger.LogWarning(
                "CRM вернула ошибку {StatusCode} для {Procedure}: {Body}",
                (int)response.StatusCode,
                procedure,
                rawBody);

            string errorText = "Ошибка при обращении к CRM «Малахит»";
            if (!string.IsNullOrWhiteSpace(rawBody))
            {
                try
                {
                    using JsonDocument errDoc = JsonDocument.Parse(rawBody);
                    if (errDoc.RootElement.TryGetProperty("errorMessage", out JsonElement errProp))
                    {
                        string? msg = errProp.GetString();
                        if (!string.IsNullOrWhiteSpace(msg))
                        {
                            errorText = $"Ошибка CRM: {msg}";
                        }
                    }
                }
                catch (JsonException ex)
                {
                    _logger.LogDebug(ex, "Не удалось разобрать errorMessage из ответа CRM");
                }
            }

            return ErrorResult<T>((int)response.StatusCode, errorText);
        }

        if (string.IsNullOrWhiteSpace(rawBody))
        {
            return new MalahitCallResult<T>
            {
                IsSuccess = true,
                StatusCode = 200
            };
        }

        using JsonDocument doc = JsonDocument.Parse(rawBody);
        JsonElement root = doc.RootElement;

        // Предупреждения приходят со статусом 200 OK в формате { "Warning": "...", "Code": ... }
        if (root.ValueKind == JsonValueKind.Object &&
            root.TryGetProperty("Warning", out JsonElement warningElement))
        {
            string? warningText = warningElement.GetString();
            if (!string.IsNullOrWhiteSpace(warningText))
            {
                int? warningCode = null;
                if (root.TryGetProperty("Code", out JsonElement codeElement) &&
                    codeElement.ValueKind == JsonValueKind.Number)
                {
                    warningCode = codeElement.GetInt32();
                }

                return new MalahitCallResult<T>
                {
                    IsSuccess = true,
                    StatusCode = 200,
                    Warning = warningText,
                    WarningCode = warningCode
                };
            }
        }

        T? data = JsonSerializer.Deserialize<T>(rawBody, JsonOptions);
        return new MalahitCallResult<T>
        {
            IsSuccess = true,
            StatusCode = 200,
            Data = data
        };
    }

    private async Task<MalahitBinaryResult> ParseBinaryResponseAsync(
        HttpResponseMessage response,
        CancellationToken cancellationToken)
    {
        if (response.StatusCode == HttpStatusCode.ServiceUnavailable)
        {
            return new MalahitBinaryResult
            {
                IsSuccess = false,
                StatusCode = 503,
                ErrorMessage = "Онлайн-запись временно приостановлена"
            };
        }

        if (!response.IsSuccessStatusCode)
        {
            return new MalahitBinaryResult
            {
                IsSuccess = false,
                StatusCode = (int)response.StatusCode,
                ErrorMessage = "Не удалось загрузить изображение из CRM"
            };
        }

        byte[] bytes = await response.Content.ReadAsByteArrayAsync(cancellationToken);
        if (bytes.Length == 0)
        {
            return new MalahitBinaryResult
            {
                IsSuccess = false,
                StatusCode = 404,
                ErrorMessage = "Изображение не найдено"
            };
        }

        // Сервер Малахит может отдавать байты JPEG с заголовком application/json,
        // поэтому проверяем фактическое начало тела ответа: '{' означает JSON-предупреждение
        if (LooksLikeJsonObject(bytes))
        {
            using JsonDocument doc = JsonDocument.Parse(bytes);
            string? warning = null;
            if (doc.RootElement.TryGetProperty("Warning", out JsonElement warningProp))
            {
                warning = warningProp.GetString();
            }

            return new MalahitBinaryResult
            {
                IsSuccess = false,
                StatusCode = 404,
                Warning = warning,
                ErrorMessage = warning ?? "Изображение не найдено"
            };
        }

        string? mediaType = response.Content.Headers.ContentType?.MediaType;
        string contentType = !string.IsNullOrEmpty(mediaType) &&
                             mediaType.StartsWith("image/", StringComparison.OrdinalIgnoreCase)
            ? mediaType
            : "image/jpeg";

        return new MalahitBinaryResult
        {
            IsSuccess = true,
            StatusCode = 200,
            ContentType = contentType,
            Bytes = bytes
        };
    }

    private static bool LooksLikeJsonObject(byte[] bytes)
    {
        foreach (byte b in bytes)
        {
            if (b == (byte)' ' || b == (byte)'\t' || b == (byte)'\r' || b == (byte)'\n')
            {
                continue;
            }

            return b == (byte)'{';
        }

        return false;
    }

    private static MalahitCallResult<T> ErrorResult<T>(int statusCode, string message)
    {
        return new MalahitCallResult<T>
        {
            IsSuccess = false,
            StatusCode = statusCode,
            ErrorMessage = message
        };
    }
}
