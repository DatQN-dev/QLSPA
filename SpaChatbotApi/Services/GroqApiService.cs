using System.Text;
using System.Text.Json;
using System.Net.Http.Headers;

namespace SpaChatbotApi.Services
{
    /// <summary>
    /// Service chuyên trách giao tiếp với Groq Cloud API (LLaMA 3.3-70B).
    /// Tách riêng để Controller không chứa logic HTTP hay JSON serialization.
    /// </summary>
    public class GroqApiService
    {
        private readonly HttpClient _httpClient;

        // API Key của Groq (nên chuyển vào appsettings.json cho Production)
        private const string ApiKey = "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";
        private const string ApiUrl = "https://api.groq.com/openai/v1/chat/completions";
        private const string Model = "llama-3.3-70b-versatile";

        public GroqApiService(HttpClient httpClient)
        {
            _httpClient = httpClient;
        }

        /// <summary>
        /// Gửi danh sách messages (system + history + user) lên Groq API và nhận phản hồi.
        /// </summary>
        /// <param name="messages">Danh sách các message theo format OpenAI (role + content).</param>
        /// <returns>Chuỗi text phản hồi từ LLM, hoặc thông báo lỗi.</returns>
        public async Task<string> SendChatAsync(List<object> messages)
        {
            try
            {
                var payload = new
                {
                    model = Model,
                    messages = messages
                };

                var request = new HttpRequestMessage(HttpMethod.Post, ApiUrl);
                request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", ApiKey);
                request.Content = new StringContent(
                    JsonSerializer.Serialize(payload),
                    Encoding.UTF8,
                    "application/json"
                );

                var response = await _httpClient.SendAsync(request);
                var responseBody = await response.Content.ReadAsStringAsync();

                if (!response.IsSuccessStatusCode)
                {
                    return $"[Lỗi AI] Groq API trả về mã {(int)response.StatusCode}. Vui lòng thử lại sau.";
                }

                // Parse JSON response để lấy nội dung text
                using JsonDocument doc = JsonDocument.Parse(responseBody);
                var replyText = doc.RootElement
                    .GetProperty("choices")[0]
                    .GetProperty("message")
                    .GetProperty("content")
                    .GetString();

                return replyText ?? "[Lỗi] AI không trả về nội dung.";
            }
            catch (TaskCanceledException)
            {
                return "[Lỗi] Kết nối đến AI bị timeout. Vui lòng thử lại.";
            }
            catch (Exception ex)
            {
                return $"[Lỗi kết nối AI] {ex.Message}";
            }
        }
    }
}
