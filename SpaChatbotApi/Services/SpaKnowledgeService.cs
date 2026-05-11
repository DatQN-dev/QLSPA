using System.Text;
using System.Text.Json;
using Microsoft.Extensions.Caching.Memory;

namespace SpaChatbotApi.Services
{
    /// <summary>
    /// Service RAG (Retrieval-Augmented Generation):
    /// Kết hợp 2 nguồn dữ liệu để cung cấp ngữ cảnh cho LLM:
    ///   1. Live Database: Gọi API NestJS lấy danh sách dịch vụ thực tế.
    ///   2. Static Knowledge: Đọc file knowledge.txt chứa chính sách, liệu trình chi tiết.
    /// </summary>
    public class SpaKnowledgeService
    {
        private readonly HttpClient _httpClient;
        private readonly IMemoryCache _cache;

        private const string NestJsServiceUrl = "http://localhost:3000/dich-vu/paginate?limit=100";
        private const string NestJsPromotionUrl = "http://localhost:3000/khuyen-mai/paginate?limit=50";
        private const string CacheKeyServices = "SpaKnowledge_Services";
        private const string CacheKeyPromotions = "SpaKnowledge_Promotions";
        private static readonly TimeSpan CacheDuration = TimeSpan.FromMinutes(10);

        public SpaKnowledgeService(HttpClient httpClient, IMemoryCache cache)
        {
            _httpClient = httpClient;
            _cache = cache;
        }

        /// <summary>
        /// Tổng hợp toàn bộ kiến thức (dịch vụ live + knowledge.txt) thành context string cho LLM.
        /// </summary>
        /// <param name="userQuery">Câu hỏi của khách để lọc chunk phù hợp từ knowledge.txt.</param>
        /// <returns>Chuỗi context đã được rút gọn, tối ưu token.</returns>
        public async Task<string> BuildKnowledgeContextAsync(string userQuery)
        {
            var sb = new StringBuilder();

            // NGUỒN 1: Danh sách dịch vụ live từ NestJS
            string liveServices = await FetchLiveServicesAsync();
            sb.AppendLine("[BẢNG GIÁ DỊCH VỤ HIỆN TẠI]:");
            sb.AppendLine(liveServices);

            // NGUỒN 2: Khuyến mãi đang áp dụng
            string promotions = await FetchPromotionsAsync();
            if (!string.IsNullOrWhiteSpace(promotions))
            {
                sb.AppendLine();
                sb.AppendLine("[CHƯƠNG TRÌNH KHUYẾN MÃI ĐANG ÁP DỤNG]:");
                sb.AppendLine(promotions);
            }

            // NGUỒN 3: Tài liệu chi tiết từ file knowledge.txt (RAG Extractive)
            string ragChunks = ExtractRelevantChunks(userQuery);
            if (!string.IsNullOrWhiteSpace(ragChunks))
            {
                sb.AppendLine();
                sb.AppendLine("[THÔNG TIN CHI TIẾT LIỆU TRÌNH & CHÍNH SÁCH]:");
                sb.AppendLine(ragChunks);
            }

            return sb.ToString();
        }

        #region === NGUỒN 1: Dịch vụ Live từ NestJS ===

        /// <summary>
        /// Gọi API NestJS lấy danh sách dịch vụ, parse JSON và rút gọn thành text tiết kiệm token.
        /// Kết quả được cache 10 phút.
        /// </summary>
        private async Task<string> FetchLiveServicesAsync()
        {
            if (_cache.TryGetValue(CacheKeyServices, out string? cached) && cached != null)
                return cached;

            try
            {
                var response = await _httpClient.GetAsync(NestJsServiceUrl);
                if (!response.IsSuccessStatusCode)
                    return "(Không thể tải danh sách dịch vụ từ hệ thống)";

                var json = await response.Content.ReadAsStringAsync();
                using var doc = JsonDocument.Parse(json);
                var dataArray = doc.RootElement.GetProperty("data");

                var sb = new StringBuilder();
                foreach (var item in dataArray.EnumerateArray())
                {
                    var name = item.GetProperty("TEN_DICH_VU").GetString();
                    var price = item.GetProperty("GIA_DICH_VU").ToString();
                    var duration = item.GetProperty("THOI_LUONG_PHUT").ToString();

                    // Lấy thêm mô tả nếu có (rút gọn 80 ký tự)
                    string desc = "";
                    if (item.TryGetProperty("MO_TA", out var moTa) && moTa.ValueKind == JsonValueKind.String)
                    {
                        var fullDesc = moTa.GetString() ?? "";
                        desc = fullDesc.Length > 80 ? fullDesc[..80] + "..." : fullDesc;
                    }

                    sb.AppendLine($"- {name}: {price} VNĐ ({duration} phút). {desc}");
                }

                var result = sb.ToString().TrimEnd();
                _cache.Set(CacheKeyServices, result, CacheDuration);
                return result;
            }
            catch
            {
                return "(Lỗi kết nối đến máy chủ dịch vụ)";
            }
        }

        #endregion

        #region === NGUỒN 2: Khuyến mãi từ NestJS ===

        /// <summary>
        /// Gọi API NestJS lấy danh sách khuyến mãi đang hoạt động.
        /// </summary>
        private async Task<string> FetchPromotionsAsync()
        {
            if (_cache.TryGetValue(CacheKeyPromotions, out string? cached) && cached != null)
                return cached;

            try
            {
                var response = await _httpClient.GetAsync(NestJsPromotionUrl);
                if (!response.IsSuccessStatusCode) return "";

                var json = await response.Content.ReadAsStringAsync();
                using var doc = JsonDocument.Parse(json);

                // Tìm mảng data trong response
                if (!doc.RootElement.TryGetProperty("data", out var dataArray))
                    return "";

                var sb = new StringBuilder();
                foreach (var item in dataArray.EnumerateArray())
                {
                    // Chỉ hiển thị khuyến mãi đang bật (TRANG_THAI = true)
                    if (item.TryGetProperty("TRANG_THAI", out var status) && status.GetBoolean())
                    {
                        var name = item.GetProperty("TEN_KHUYEN_MAI").GetString();
                        var value = item.GetProperty("GIA_TRI_GIAM").ToString();
                        sb.AppendLine($"- {name}: Giảm {value}%");
                    }
                }

                var result = sb.ToString().TrimEnd();
                if (!string.IsNullOrEmpty(result))
                    _cache.Set(CacheKeyPromotions, result, CacheDuration);

                return result;
            }
            catch
            {
                return "";
            }
        }

        #endregion

        #region === NGUỒN 3: RAG Extractive Chunking từ knowledge.txt ===

        /// <summary>
        /// Đọc file knowledge.txt, chia thành các chunk theo dấu ===,
        /// chấm điểm TF (Term Frequency) và trả về top-2 chunk liên quan nhất.
        /// </summary>
        private string ExtractRelevantChunks(string query)
        {
            try
            {
                var knowledgePath = Path.Combine(Directory.GetCurrentDirectory(), "SpaData", "knowledge.txt");
                if (!File.Exists(knowledgePath))
                    return "";

                var content = File.ReadAllText(knowledgePath);
                var chunks = content.Split(new[] { "===" }, StringSplitOptions.RemoveEmptyEntries);

                // Tách từ khóa từ câu hỏi (loại bỏ từ ngắn < 2 ký tự)
                var queryWords = query.ToLower()
                    .Split(new[] { ' ', '?', '.', ',', '!', ':', ';' }, StringSplitOptions.RemoveEmptyEntries)
                    .Where(w => w.Length > 2)
                    .ToArray();

                // Chấm điểm TF cho từng chunk
                var scored = chunks
                    .Where(c => !string.IsNullOrWhiteSpace(c))
                    .Select(chunk =>
                    {
                        var lowerChunk = chunk.ToLower();
                        int score = queryWords.Count(word => lowerChunk.Contains(word));
                        return new { Text = chunk.Trim(), Score = score };
                    })
                    .Where(x => x.Score > 0)
                    .OrderByDescending(x => x.Score)
                    .Take(2) // Chỉ lấy top-2 chunk liên quan nhất
                    .ToList();

                if (scored.Count > 0)
                    return string.Join("\n---\n", scored.Select(x => x.Text));

                // Fallback: nếu không khớp, trả chunk đầu tiên (thông tin tổng quan)
                return chunks.FirstOrDefault()?.Trim() ?? "";
            }
            catch
            {
                return "";
            }
        }

        #endregion
    }
}
