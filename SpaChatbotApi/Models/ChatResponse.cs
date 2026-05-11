namespace SpaChatbotApi.Models
{
    /// <summary>
    /// DTO trả về cho Frontend sau khi xử lý tin nhắn.
    /// </summary>
    public class ChatResponse
    {
        /// <summary>Nội dung phản hồi của AI hoặc hệ thống.</summary>
        public string Reply { get; set; } = string.Empty;

        /// <summary>Mã phiên chat để Frontend gửi lại trong các lần tiếp theo.</summary>
        public string SessionId { get; set; } = string.Empty;

        /// <summary>
        /// Trạng thái phiên chat:
        /// - "Active": AI đang hoạt động bình thường.
        /// - "RequiresHuman": Khách yêu cầu gặp nhân viên tư vấn trực tiếp.
        /// </summary>
        public string Status { get; set; } = "Active";
    }
}
