using SpaChatbotApi.Services;

var builder = WebApplication.CreateBuilder(args);

// ===================================================================
// 1. ĐĂNG KÝ DỊCH VỤ (Dependency Injection Container)
// ===================================================================

// CORS: Cho phép frontend Next.js (port 3001) gọi API
builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowNextJs", policy =>
    {
        policy.WithOrigins("http://localhost:3001")
              .AllowAnyHeader()
              .AllowAnyMethod();
    });
});

// Bộ nhớ Cache dùng cho Session và RAG Knowledge
builder.Services.AddMemoryCache();

// HttpClient Factory: Quản lý kết nối HTTP hiệu quả (thay vì new HttpClient() thủ công)
builder.Services.AddHttpClient<GroqApiService>();
builder.Services.AddHttpClient<SpaKnowledgeService>();
builder.Services.AddHttpClient<AppointmentLookupService>();

// Đăng ký các Service nghiệp vụ (Singleton cho stateless, Scoped cho stateful)
builder.Services.AddSingleton<IntentClassifierService>();
builder.Services.AddScoped<SessionService>();

// Controllers
builder.Services.AddControllers();

// Swagger/OpenAPI (dev mode)
builder.Services.AddOpenApi();

// ===================================================================
// 2. XÂY DỰNG ỨNG DỤNG
// ===================================================================

var app = builder.Build();

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}

// Kích hoạt CORS (phải đặt trước Authorization và MapControllers)
app.UseCors("AllowNextJs");

app.UseAuthorization();

// Định tuyến request về đúng Controller
app.MapControllers();

app.Run();