using Microsoft.AspNetCore.Mvc;
using SalonBooking.Models;

namespace SalonBooking.Controllers;

// Общая обработка ответов от MalahitApiClient (ошибки 502/503/504 и предупреждения 200 OK)
public static class ApiResponseHelper
{
    public static IActionResult ToActionResult<T>(ControllerBase controller, MalahitCallResult<T> result)
    {
        if (!result.IsSuccess)
        {
            int status = result.StatusCode > 0 ? result.StatusCode : StatusCodes.Status502BadGateway;
            return controller.StatusCode(status, new
            {
                message = result.ErrorMessage ?? "Ошибка при обращении к CRM «Малахит»"
            });
        }

        if (!string.IsNullOrEmpty(result.Warning))
        {
            return controller.Ok(new
            {
                warning = result.Warning,
                warningCode = result.WarningCode
            });
        }

        return controller.Ok(result.Data);
    }

    public static IActionResult ToBinaryResult(ControllerBase controller, MalahitBinaryResult result)
    {
        if (!result.IsSuccess)
        {
            if (result.StatusCode == StatusCodes.Status404NotFound)
            {
                return controller.NotFound();
            }

            int status = result.StatusCode > 0 ? result.StatusCode : StatusCodes.Status502BadGateway;
            return controller.StatusCode(status, new
            {
                message = result.ErrorMessage ?? "Не удалось загрузить изображение"
            });
        }

        return controller.File(result.Bytes, result.ContentType);
    }
}
