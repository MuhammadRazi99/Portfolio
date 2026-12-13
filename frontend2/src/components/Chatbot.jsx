import { useState, useRef, useEffect } from "react";
import { AiFillRobot, AiOutlineClose, AiOutlineSend } from "react-icons/ai";
import { baseURL, getCookie } from "../Constants";
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

const BASE_URL = `${baseURL}/api/chatbot/`;
const MAX_MESSAGE_LENGTH = 1000;

// Same cleaning as the backend: drop zero-width characters, then trim whitespace.
const cleanMessage = (text) => text.replace(/[\u200B-\u200D\u2060\uFEFF]/g, "").trim();

const SUGGESTIONS = [
  "What are his main skills?",
  "Tell me about his projects",
  "How can I contact him?",
];

const markdownComponents = {
  // Open links in a new tab so the visitor doesn't lose the conversation.
  a: ({ node, ...props }) => (
    <a className="text-[#256f46] dark:text-[#6fd39b] underline underline-offset-2" target="_blank" rel="noopener noreferrer" {...props} />
  ),
  strong: ({ node, ...props }) => <strong className="font-bold" {...props} />,
  ul: ({ node, ...props }) => <ul className="list-disc ml-5 space-y-1 my-2" {...props} />,
  ol: ({ node, ...props }) => <ol className="list-decimal ml-5 space-y-1 my-2" {...props} />,
  p: ({ node, ...props }) => <p className="mb-2 last:mb-0" {...props} />,
};

function ChatbotComponent() {
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [userInput, setUserInput] = useState("");
  const [loading, setLoading] = useState(false);

  const [messages, setMessages] = useState([
    { text: "Hi, I am Razi AI Assistant. How can I help you today?", type: "bot" },
  ]);

  const messagesRef = useRef(null);
  const lastMessageRef = useRef(null);
  const inputRef = useRef(null);

  // Show a new reply from its first line; otherwise keep the newest message in view.
  useEffect(() => {
    const list = messagesRef.current;
    if (!list) return;
    const isReply = !loading && messages.length > 1;
    const top = isReply ? lastMessageRef.current.offsetTop - 12 : list.scrollHeight;
    list.scrollTo({ top, behavior: "smooth" });
  }, [messages, loading, isChatOpen]);

  // Grow the input with its text, up to about four lines.
  useEffect(() => {
    const input = inputRef.current;
    if (!input) return;
    input.style.height = "auto";
    input.style.height = `${Math.min(input.scrollHeight + 2, 120)}px`;
  }, [userInput, isChatOpen]);

  // Focus the input on open, except on touch devices where it would pop up the keyboard.
  useEffect(() => {
    if (isChatOpen && window.matchMedia("(hover: hover)").matches) inputRef.current?.focus();
  }, [isChatOpen]);

  const toggleChat = () => setIsChatOpen((prev) => !prev);

  const sendMessage = async (message) => {
    try {
      const response = await fetch(BASE_URL, {
        method: "POST",
        credentials: 'include',
        headers: { "Content-Type": "application/json", 'X-CSRFToken': getCookie('csrftoken') },
        body: JSON.stringify({ message }),
      });
      if (response.status === 429) {
        return "You've reached today's message limit, please try again tomorrow.";
      }
      const data = await response.json();
      return data?.response || data?.error || "No response from server";
    } catch (error) {
      console.error("Chatbot API error:", error);
      return "Error communicating with chatbot.";
    }
  };

  const handleSendMessage = async (text) => {
    const userMessage = cleanMessage(text);
    if (!userMessage || loading) return;

    setUserInput("");
    setLoading(true);

    // Add user message
    setMessages((prev) => [...prev, { text: userMessage, type: "user" }]);

    // Send to backend
    const botReply = await sendMessage(userMessage);

    // Add bot response
    setMessages((prev) => [...prev, { text: botReply, type: "bot" }]);
    setLoading(false);
  };

  const handleKeyPress = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage(userInput);
    }
  };

  if (!isChatOpen) {
    return (
      <button
        onClick={toggleChat}
        aria-label="Open chat assistant"
        className="fixed z-40 bottom-6 right-6 p-4 rounded-full bg-[#2e8b57] hover:bg-[#256f46] text-white shadow-lg transition-colors"
      >
        <AiFillRobot size={32} />
      </button>
    );
  }

  return (
    <div
      role="dialog"
      aria-label="Razi AI Assistant"
      onKeyDown={(e) => e.key === "Escape" && toggleChat()}
      className="fixed z-40 bottom-3 inset-x-3 sm:bottom-6 sm:right-6 sm:left-auto sm:w-[420px] h-[600px] max-h-[calc(100dvh-6.5rem)] flex flex-col overflow-hidden rounded-2xl shadow-2xl border border-gray-200 dark:border-gray-600 bg-gray-50 dark:bg-[#20262E] text-gray-900 dark:text-gray-100"
    >
      {/* Header */}
      <div className="flex items-center gap-3 px-4 py-3 bg-[#2e8b57] text-white">
        <AiFillRobot size={28} className="shrink-0" />
        <div className="flex-1 min-w-0">
          <p className="font-semibold leading-tight">Razi AI Assistant</p>
          <p className="text-xs">Ask about Razi's work and skills</p>
        </div>
        <button
          onClick={toggleChat}
          aria-label="Close chat"
          className="p-2 rounded-full hover:bg-white/20 transition-colors"
        >
          <AiOutlineClose size={20} />
        </button>
      </div>

      {/* Messages (select-text: the rest of the page disables text selection) */}
      <div
        ref={messagesRef}
        role="log"
        className="relative flex-1 overflow-y-auto overscroll-contain select-text p-4 flex flex-col gap-3"
      >
        {messages.map((msg, index) => (
          <div
            key={index}
            ref={index === messages.length - 1 ? lastMessageRef : null}
            className={`max-w-[85%] px-4 py-2.5 text-[15px] leading-relaxed rounded-2xl [overflow-wrap:anywhere] ${
              msg.type === "user"
                ? "self-end bg-[#256f46] text-white rounded-br-md whitespace-pre-wrap"
                : "self-start bg-white dark:bg-[#2d3640] border border-gray-200 dark:border-gray-600 rounded-bl-md"
            }`}
          >
            {msg.type === "bot" ? (
              <ReactMarkdown remarkPlugins={[remarkGfm]} components={markdownComponents}>
                {msg.text}
              </ReactMarkdown>
            ) : (
              msg.text
            )}
          </div>
        ))}

        {/* Suggested questions, until the visitor sends something */}
        {messages.length === 1 && (
          <div className="flex flex-col items-start gap-2">
            {SUGGESTIONS.map((question) => (
              <button
                key={question}
                onClick={() => handleSendMessage(question)}
                className="px-4 py-2 text-sm text-left rounded-full border border-[#2e8b57] text-[#256f46] dark:text-[#6fd39b] hover:bg-[#2e8b57]/10 transition-colors"
              >
                {question}
              </button>
            ))}
          </div>
        )}

        {/* Typing indicator */}
        {loading && (
          <div
            aria-label="Assistant is typing"
            className="self-start flex items-center gap-1.5 px-4 py-4 rounded-2xl rounded-bl-md bg-white dark:bg-[#2d3640] border border-gray-200 dark:border-gray-600"
          >
            {[0, 150, 300].map((delay) => (
              <span
                key={delay}
                className="w-2 h-2 bg-[#2e8b57] rounded-full animate-bounce"
                style={{ animationDelay: `${delay}ms` }}
              />
            ))}
          </div>
        )}
      </div>

      {/* Input */}
      <div className="p-3 border-t border-gray-200 dark:border-gray-600 bg-white dark:bg-[#20262E]">
        <div className="flex items-end gap-2">
          <textarea
            ref={inputRef}
            rows={1}
            aria-label="Message"
            className="flex-1 min-w-0 resize-none rounded-3xl px-4 py-2.5 text-base leading-6 bg-white dark:bg-[#2d3640] border border-gray-300 dark:border-gray-600 placeholder:text-gray-500 dark:placeholder:text-gray-400 outline-none focus:border-[#2e8b57] focus:ring-1 focus:ring-[#2e8b57]"
            placeholder="Type a message…"
            value={userInput}
            maxLength={MAX_MESSAGE_LENGTH}
            onChange={(e) => setUserInput(e.target.value)}
            onKeyDown={handleKeyPress}
          />
          <button
            onClick={() => handleSendMessage(userInput)}
            disabled={loading || !cleanMessage(userInput)}
            aria-label="Send message"
            className="shrink-0 p-3 rounded-full bg-[#2e8b57] hover:bg-[#256f46] text-white transition-colors disabled:bg-gray-300 dark:disabled:bg-gray-600 disabled:cursor-not-allowed"
          >
            <AiOutlineSend size={22} />
          </button>
        </div>
        <p className="mt-2 text-center text-xs text-gray-500 dark:text-gray-400">
          AI-generated answers may contain mistakes.
        </p>
      </div>
    </div>
  );
}

export default ChatbotComponent;
