using System.Text;
using System.Text.Json;

namespace SpaChatbotApi.Services
{
    /// <summary>
    /// Service Tool Calling: Tra cứu lịch hẹn theo số điện thoại.
    /// Gọi sang API NestJS GET /lich-hen/tra-cuu?sdt=xxx để lấy dữ liệu thực tế,
    /// sau đó chuyển đổi thành chuỗi tiếng Việt tự nhiên cho LLM xử lý.
    /// </summary>
    public class AppointmentLookupService
    {
        private readonly HttpClient _httpClient;
        private const string NestJsBaseUrl = "http://localhost:3000";

        public AppointmentLookupService(HttpClient httpClient)
        {
            _httpClient = httpClient;
        }

        /// <summary>
        /// Tra cứu lịch hẹn theo SĐT và trả về chuỗi context mô tả kết quả.
        /// </summary>
        /// <param name="phoneNumber">Số điện thoại khách hàng (VD: 0901234567).</param>
        /// <returns>Chuỗi mô tả lịch hẹn bằng tiếng Việt tự nhiên.</returns>
        public async Task<string> LookupByPhoneAsync(string phoneNumber)
        {
            try
            {
                var url = $"{NestJsBaseUrl}/lich-hen/tra-cuu?sdt={phoneNumber}";
                var response = await _httpClient.GetAsync(url);

                if (!response.IsSuccessStatusCode)
                {
                    return $"Không thể kết nối đến hệ thống để tra cứu lịch hẹn cho SĐT {phoneNumber}.";
                }

                var json = await response.Content.ReadAsStringAsync();
                using var doc = JsonDocument.Parse(json);

                // API trả về mảng trực tiếp hoặc object có .data
                JsonElement appointments;
                if (doc.RootElement.ValueKind == JsonValueKind.Array)
                {
                    appointments = doc.RootElement;
                }
                else if (doc.RootElement.TryGetProperty("data", out var dataElement))
                {
                    appointments = dataElement;
                }
                else
                {
                    appointments = doc.RootElement;
                }

                if (appointments.GetArrayLength() == 0)
                {
                    return $"Không tìm thấy lịch hẹn nào với số điện thoại {phoneNumber}. " +
                           "Có thể khách chưa đặt lịch hoặc số điện thoại không chính xác.";
                }

                // Chuyển đổi JSON thành chuỗi tiếng Việt mô tả tự nhiên
                var sb = new StringBuilder();
                sb.AppendLine($"Kết quả tra cứu lịch hẹn cho SĐT {phoneNumber}:");
                sb.AppendLine();

                int index = 1;
                foreach (var item in appointments.EnumerateArray())
                {
                    string serviceName = "Chưa xác định";
                    if (item.TryGetProperty("DICH_VU_NAME", out var dvName))
                        serviceName = dvName.GetString() ?? "Chưa xác định";

                    string date = "N/A";
                    if (item.TryGetProperty("NGAY_HEN", out var ngayHen))
                    {
                        if (DateTime.TryParse(ngayHen.GetString(), out var dt))
                            date = dt.ToString("dd/MM/yyyy");
                    }

                    string timeStart = item.TryGetProperty("GIO_BAT_DAU", out var gbd) ? gbd.GetString() ?? "" : "";
                    string timeEnd = item.TryGetProperty("GIO_KET_THUC", out var gkt) ? gkt.GetString() ?? "" : "";
                    string status = item.TryGetProperty("TRANG_THAI", out var tt) ? tt.GetString() ?? "" : "";

                    // Dịch trạng thái sang tiếng Việt dễ hiểu
                    string statusVi = TranslateStatus(status);

                    sb.AppendLine($"{index}. Dịch vụ: {serviceName}");
                    sb.AppendLine($"   Ngày hẹn: {date} | Giờ: {timeStart} - {timeEnd}");
                    sb.AppendLine($"   Trạng thái: {statusVi}");
                    sb.AppendLine();
                    index++;

                    // Giới hạn hiển thị tối đa 5 lịch hẹn gần nhất
                    if (index > 5) break;
                }

                return sb.ToString().TrimEnd();
            }
            catch (Exception ex)
            {
                return $"Lỗi khi tra cứu lịch hẹn: {ex.Message}";
            }
        }

        /// <summary>
        /// Dịch mã trạng thái tiếng Anh sang tiếng Việt thân thiện.
        /// </summary>
        private static string TranslateStatus(string status)
        {
            return status.ToUpper() switch
            {
                "PENDING"   => "⏳ Đang chờ xác nhận",
                "DEPOSITED" => "💰 Đã đặt cọc",
                "CONFIRMED" => "✅ Đã xác nhận",
                "COMPLETED" => "🎉 Đã hoàn thành",
                "CANCELLED" => "❌ Đã hủy",
                _           => status
            };
        }
    }
}
