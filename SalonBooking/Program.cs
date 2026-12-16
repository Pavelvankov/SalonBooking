using Microsoft.EntityFrameworkCore;
using SalonBooking.Data;
using SalonBooking.Services;

var builder = WebApplication.CreateBuilder(args);

builder.WebHost.UseUrls("http://localhost:5000");

builder.Services.AddDbContext<SalonQuizDbContext>(options =>
    options.UseSqlServer(builder.Configuration.GetConnectionString("QuizDb")));

builder.Services.AddHttpClient();
builder.Services.AddSingleton<MalahitTokenStore>();
builder.Services.AddScoped<MalahitApiClient>();
builder.Services.AddScoped<MalahitParser>();
builder.Services.AddScoped<QuizService>();

builder.Services.AddControllers();
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();
builder.Services.AddCors(options =>
{
    options.AddDefaultPolicy(policy =>
    {
        policy.AllowAnyOrigin()
            .AllowAnyHeader()
            .AllowAnyMethod();
    });
});

var app = builder.Build();

app.UseCors();

app.UseSwagger();
app.UseSwaggerUI();

app.UseDefaultFiles();
app.UseStaticFiles();

app.MapControllers();

app.Run();
