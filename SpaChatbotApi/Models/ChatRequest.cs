namespace SpaChatbotApi.Models
{
    /// <summary>
    /// DTO nhận dữ liệu từ Frontend khi khách gửi tin nhắn chat.
    /// </summary>
    public class ChatRequest
    {
        /// <summary>Nội dung tin nhắn của khách hàng.</summary>
        public string Message { get; set; } = string.Empty;

        /// <summary>
        /// Mã phiên chat (Session ID). 
        /// Lần đầu gửi rỗng → Backend tự tạo. Các lần sau FE gửi lại để duy trì ngữ cảnh.
        /// </summary>
        public string SessionId { get; set; } = string.Empty;
    }
}
