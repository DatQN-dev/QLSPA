var builder = WebApplication.CreateBuilder(args);

// 1. THÊM CORS: Cho phép frontend Next.js (chạy ở port 3001) gọi được API này
builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowNextJs", policy =>
    {
        policy.WithOrigins("http://localhost:3001") // Port web Next.js của bạn
              .AllowAnyHeader()
              .AllowAnyMethod();
    });
});

// 2. THÊM CONTROLLERS: Để ứng dụng nhận diện được ChatbotController bạn vừa tạo
builder.Services.AddControllers();

// Giữ lại OpenAPI (Swagger) mặc định để hỗ trợ test API nếu cần
builder.Services.AddOpenApi();

var app = builder.Build();

// Configure the HTTP request pipeline.
if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}

// app.UseHttpsRedirection();

// 3. KÍCH HOẠT CORS: Bắt buộc phải đặt ở đây (trước Authorization và MapControllers)
app.UseCors("AllowNextJs");

app.UseAuthorization();

// 4. ĐỊNH TUYẾN: Trỏ các request về đúng Controller xử lý
app.MapControllers();

app.Run();