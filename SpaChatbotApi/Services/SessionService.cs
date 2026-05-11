using Microsoft.Extensions.Caching.Memory;

namespace SpaChatbotApi.Services
{
    /// <summary>
    /// Dữ liệu phiên chat lưu trong IMemoryCache.
    /// </summary>
    public class ChatSession
    {
        /// <summary>Lịch sử tin nhắn (role + content) cho LLM.</summary>
        public List<object> ChatHistory { get; set; } = new();

        /// <summary>
        /// Trạng thái phiên chat:
        /// - "Active": AI đang trả lời bình thường.
        /// - "RequiresHuman": Khách yêu cầu gặp nhân viên → AI ngưng hoạt động.
        /// </summary>
        public string Status { get; set; } = "Active";
    }

    /// <summary>
    /// Service quản lý phiên chat (Session) và luồng Human Handoff.
    /// Sử dụng IMemoryCache để lưu trữ lịch sử hội thoại theo SessionId.
    /// Thời gian sống mỗi session: 30 phút kể từ lần tương tác cuối cùng.
    /// </summary>
    public class SessionService
    {
        private readonly IMemoryCache _cache;
        private static readonly TimeSpan SessionLifetime = TimeSpan.FromMinutes(30);
        private const int MaxHistoryMessages = 10; // Giữ tối đa 10 tin (~ 5 lượt hỏi đáp)

        public SessionService(IMemoryCache cache)
        {
            _cache = cache;
        }

        /// <summary>
        /// Lấy hoặc tạo mới session theo SessionId.
        /// </summary>
        /// <param name="sessionId">ID phiên chat. Nếu rỗng sẽ tạo mới.</param>
        /// <returns>Tuple chứa SessionId (có thể mới) và đối tượng ChatSession.</returns>
        public (string SessionId, ChatSession Session) GetOrCreateSession(string? sessionId)
        {
            // Nếu không có sessionId, tạo mới
            if (string.IsNullOrWhiteSpace(sessionId))
            {
                sessionId = Guid.NewGuid().ToString();
            }

            if (!_cache.TryGetValue(sessionId, out ChatSession? session) || session == null)
            {
                session = new ChatSession();
            }

            return (sessionId, session);
        }

        /// <summary>
        /// Thêm tin nhắn mới vào lịch sử và lưu lại session vào cache.
        /// Tự động cắt bớt nếu vượt quá MaxHistoryMessages.
        /// </summary>
        public void AddMessagesAndSave(string sessionId, ChatSession session,
            string userMessage, string assistantReply)
        {
            session.ChatHistory.Add(new { role = "user", content = userMessage });
            session.ChatHistory.Add(new { role = "assistant", content = assistantReply });

            // Cắt bớt lịch sử nếu quá dài (giữ N tin nhắn gần nhất)
            if (session.ChatHistory.Count > MaxHistoryMessages)
            {
                session.ChatHistory = session.ChatHistory
                    .Skip(session.ChatHistory.Count - MaxHistoryMessages)
                    .ToList();
            }

            SaveSession(sessionId, session);
        }

        /// <summary>
        /// Chuyển trạng thái phiên chat sang "RequiresHuman" (Human Handoff).
        /// AI sẽ ngưng trả lời cho đến khi session được reset.
        /// </summary>
        public void MarkAsRequiresHuman(string sessionId, ChatSession session)
        {
            session.Status = "RequiresHuman";
            SaveSession(sessionId, session);
        }

        /// <summary>
        /// Kiểm tra phiên chat đã bị chuyển sang trạng thái cần nhân viên chưa.
        /// </summary>
        public bool IsRequiresHuman(ChatSession session)
        {
            return session.Status == "RequiresHuman";
        }

        /// <summary>
        /// Lưu session vào IMemoryCache với SlidingExpiration.
        /// </summary>
        private void SaveSession(string sessionId, ChatSession session)
        {
            var options = new MemoryCacheEntryOptions()
                .SetSlidingExpiration(SessionLifetime);
            _cache.Set(sessionId, session, options);
        }
    }
}
