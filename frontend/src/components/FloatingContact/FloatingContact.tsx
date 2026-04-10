"use client";

import { useEffect, useRef, useState } from "react";
import {
  FiPhone,
  FiSend,
  FiX,
  FiMessageCircle,
  FiChevronDown,
} from "react-icons/fi";
import "./floating-contact.css";
import { usePathname } from "next/navigation";
import Link from "next/link";

type Message = {
  role: "user" | "assistant";
  content: string;
};

export default function FloatingContact() {
  const pathname = usePathname();

  // 1. KHAI BÁO TOÀN BỘ HOOKS TRƯỚC
  const [expanded, setExpanded] = useState(false);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      role: "assistant",
      content:
        "Xin chào, tôi là trợ lý hỗ trợ SpaNew. Tôi có thể giúp bạn tư vấn dịch vụ, chăm sóc da, massage và đặt lịch.",
    },
  ]);

  const bodyRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (bodyRef.current) {
      bodyRef.current.scrollTop = bodyRef.current.scrollHeight;
    }
  }, [messages, loading, expanded]);

  // 2. LỆNH ĐIỀU KIỆN (EARLY RETURN) ĐẶT SAU CÙNG
  if (pathname?.startsWith("/admin")) {
    return null;
  }

  // HÀM XỬ LÝ GỬI TIN NHẮN (Đã cập nhật gọi API thật)
  const handleSend = async () => {
    const text = input.trim();
    if (!text || loading) return;

    if (!expanded) setExpanded(true);

    const nextMessages: Message[] = [
      ...messages,
      { role: "user", content: text },
    ];

    setMessages(nextMessages);
    setInput("");
    setLoading(true);

    try {
      const response = await fetch("http://localhost:5086/api/chatbot", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ message: text }),
      });

      if (response.ok) {
        const data = await response.json();
        // Lấy câu trả lời thật từ AI và hiển thị
        setMessages([
          ...nextMessages,
          {
            role: "assistant",
            content: data.reply,
          },
        ]);
      } else {
        // Trường hợp API lỗi
        setMessages([
          ...nextMessages,
          {
            role: "assistant",
            content:
              "Xin lỗi, hiện tại hệ thống AI đang bận. Vui lòng thử lại sau giây lát.",
          },
        ]);
      }
    } catch (error) {
      console.error("Lỗi gọi AI Chatbot:", error);
      setMessages([
        ...nextMessages,
        {
          role: "assistant",
          content: "Lỗi kết nối đến máy chủ AI. Vui lòng kiểm tra lại.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="spa-floating-wrap">
      {/* Phone button */}
      <div className="spa-floating">
        <Link
          href="/call"
          className="spa-floating__btn spa-floating__circle phone"
          aria-label="Gọi tư vấn trực tuyến"
        >
          <span className="spa-floating__pulse"></span>
          <span className="spa-floating__pulse spa-floating__pulse--delay"></span>
          <span className="spa-floating__icon">
            <FiPhone />
          </span>
        </Link>
      </div>

      {/* Meta AI style chat */}
      <div className={`spa-meta ${expanded ? "is-expanded" : ""}`}>
        {expanded ? (
          <div className="spa-meta__panel">
            <div className="spa-meta__header">
              <div className="spa-meta__brand">
                <div className="spa-meta__logo">AI</div>
                <div className="spa-meta__title">
                  <strong>Trợ lý hỗ trợ SpaNew</strong>
                  <span>Hỗ trợ khách hàng trực tuyến</span>
                </div>
              </div>

              <div className="spa-meta__actions">
                <button
                  type="button"
                  className="spa-meta__iconBtn"
                  onClick={() => setExpanded(false)}
                  aria-label="Thu nhỏ"
                >
                  <FiChevronDown />
                </button>
                <button
                  type="button"
                  className="spa-meta__iconBtn"
                  onClick={() => {
                    setExpanded(false);
                    setMessages([
                      {
                        role: "assistant",
                        content:
                          "Xin chào, tôi là trợ lý hỗ trợ SpaNew. Tôi có thể giúp bạn tư vấn dịch vụ, chăm sóc da, massage và đặt lịch.",
                      },
                    ]);
                    setInput("");
                    setLoading(false);
                  }}
                  aria-label="Đóng"
                >
                  <FiX />
                </button>
              </div>
            </div>

            <div className="spa-meta__body" ref={bodyRef}>
              {messages.map((msg, index) => (
                <div
                  key={index}
                  className={`spa-meta__message ${
                    msg.role === "user"
                      ? "spa-meta__message--user"
                      : "spa-meta__message--assistant"
                  }`}
                >
                  {msg.content}
                </div>
              ))}

              {loading && (
                <div className="spa-meta__message spa-meta__message--assistant">
                  <span className="spa-meta__typing">
                    <i></i>
                    <i></i>
                    <i></i>
                  </span>
                </div>
              )}
            </div>

            <div className="spa-meta__footer">
              <input
                type="text"
                placeholder="Nhắn tin cho trợ lý..."
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") handleSend();
                }}
              />
              <button
                type="button"
                onClick={handleSend}
                aria-label="Gửi tin nhắn"
              >
                <FiSend />
              </button>
            </div>
          </div>
        ) : (
          <div className="spa-meta__bar">
            <button
              type="button"
              className="spa-meta__barLogo"
              onClick={() => setExpanded(true)}
              aria-label="Mở trợ lý"
            >
              <FiMessageCircle />
            </button>

            <input
              type="text"
              placeholder="Đặt câu hỏi..."
              value={input}
              onFocus={() => setExpanded(true)}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") handleSend();
              }}
            />

            <button
              type="button"
              className="spa-meta__barSend"
              onClick={handleSend}
              aria-label="Gửi"
            >
              <FiSend />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
