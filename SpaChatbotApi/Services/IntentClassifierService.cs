using System.Text.RegularExpressions;

namespace SpaChatbotApi.Services
{
    /// <summary>
    /// Các loại ý định (Intent) mà chatbot có thể nhận diện từ câu hỏi của khách.
    /// </summary>
    public enum ChatIntent
    {
        /// <summary>Hỏi về dịch vụ, giá cả, chính sách Spa (mặc định).</summary>
        SPA_CONSULTATION,

        /// <summary>Yêu cầu tra cứu lịch hẹn bằng số điện thoại.</summary>
        LOOKUP_APPOINTMENT,

        /// <summary>Yêu cầu kết nối với nhân viên tư vấn trực tiếp.</summary>
        HUMAN_HANDOFF
    }

    /// <summary>
    /// Kết quả phân loại ý định, bao gồm loại intent và dữ liệu trích xuất (VD: số điện thoại).
    /// </summary>
    public class IntentResult
    {
        public ChatIntent Intent { get; set; }

        /// <summary>Số điện thoại được trích xuất (nếu intent là LOOKUP_APPOINTMENT).</summary>
        public string? ExtractedPhone { get; set; }
    }

    /// <summary>
    /// Service phân loại ý định câu hỏi bằng Regex + Keyword Matching.
    /// Thiết kế Rule-Based giúp minh bạch, dễ giải thích cho hội đồng khóa luận
    /// và không phụ thuộc vào mô hình ML bên ngoài.
    /// </summary>
    public class IntentClassifierService
    {
        // Pattern nhận diện số điện thoại Việt Nam (10 chữ số bắt đầu bằng 0)
        private static readonly Regex PhoneRegex = new(@"\b(0\d{9})\b", RegexOptions.Compiled);

        // Từ khóa liên quan đến tra cứu lịch hẹn
        private static readonly string[] LookupKeywords = new[]
        {
            "tra cứu", "kiểm tra", "lịch hẹn", "check", "xem lịch",
            "đặt lịch chưa", "lịch đặt", "tình trạng lịch", "trạng thái lịch"
        };

        // Từ khóa liên quan đến yêu cầu gặp nhân viên
        private static readonly string[] HandoffKeywords = new[]
        {
            "gặp nhân viên", "tư vấn trực tiếp", "nói chuyện với người",
            "kết nối nhân viên", "cần người hỗ trợ", "gặp tư vấn viên",
            "muốn gặp người", "connect staff", "human support",
            "liên hệ nhân viên", "chuyển cho nhân viên"
        };

        /// <summary>
        /// Phân loại ý định từ câu hỏi của khách hàng.
        /// Ưu tiên: HUMAN_HANDOFF > LOOKUP_APPOINTMENT > SPA_CONSULTATION (mặc định).
        /// </summary>
        /// <param name="message">Câu hỏi/tin nhắn của khách hàng.</param>
        /// <returns>IntentResult chứa loại intent và dữ liệu trích xuất.</returns>
        public IntentResult Classify(string message)
        {
            var lowerMessage = message.ToLower().Trim();

            // 1. Kiểm tra yêu cầu gặp nhân viên (ưu tiên cao nhất)
            if (HandoffKeywords.Any(kw => lowerMessage.Contains(kw)))
            {
                return new IntentResult { Intent = ChatIntent.HUMAN_HANDOFF };
            }

            // 2. Kiểm tra tra cứu lịch hẹn (cần có keyword + số điện thoại)
            bool hasLookupKeyword = LookupKeywords.Any(kw => lowerMessage.Contains(kw));
            var phoneMatch = PhoneRegex.Match(message);

            if (hasLookupKeyword && phoneMatch.Success)
            {
                return new IntentResult
                {
                    Intent = ChatIntent.LOOKUP_APPOINTMENT,
                    ExtractedPhone = phoneMatch.Value
                };
            }

            // 3. Nếu chỉ có SĐT mà không có keyword tra cứu, vẫn thử nhận diện
            if (phoneMatch.Success && lowerMessage.Contains("lịch"))
            {
                return new IntentResult
                {
                    Intent = ChatIntent.LOOKUP_APPOINTMENT,
                    ExtractedPhone = phoneMatch.Value
                };
            }

            // 4. Mặc định: Tư vấn dịch vụ Spa
            return new IntentResult { Intent = ChatIntent.SPA_CONSULTATION };
        }
    }
}
