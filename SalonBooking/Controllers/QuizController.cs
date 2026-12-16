using Microsoft.AspNetCore.Mvc;
using SalonBooking.Models;
using SalonBooking.Services;

namespace SalonBooking.Controllers;

[ApiController]
[Route("api/v1/[controller]")]
public class QuizController : ControllerBase
{
    private readonly QuizService _quizService;

    public QuizController(QuizService quizService)
    {
        _quizService = quizService;
    }

    [HttpGet("options")]
    public async Task<IActionResult> GetOptions(CancellationToken cancellationToken)
    {
        List<QuizQuestionDto> questions = await _quizService.GetQuestionsAsync(cancellationToken);
        return Ok(questions);
    }

    [HttpPost("recommend")]
    public async Task<IActionResult> Recommend(
        [FromBody] QuizRecommendRequest request,
        CancellationToken cancellationToken)
    {
        if (request.SchedulerKey <= 0)
        {
            return BadRequest(new { message = "Не передан ключ планировщика" });
        }

        if (request.MaxBudget <= 0)
        {
            return BadRequest(new { message = "Бюджет должен быть больше нуля" });
        }

        MalahitCallResult<QuizRecommendResponse> result =
            await _quizService.RecommendAsync(request, cancellationToken);

        return ApiResponseHelper.ToActionResult(this, result);
    }
}
