import { useState, useRef, useEffect } from "react";

interface Message {
  role: "user" | "assistant";
  content: string;
}

const SUGGESTED_QUESTIONS = [
  "What is the gene-for-gene hypothesis?",
  "How does RPS2 confer resistance to Pseudomonas?",
  "What are the best R-genes for late blight resistance?",
  "Explain effector-triggered immunity (ETI)",
  "How do pathogens overcome plant resistance?",
  "What is the Red Queen hypothesis in plant immunity?",
];

function formatMarkdown(text: string) {
  return text
    .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
    .replace(/\*(.*?)\*/g, "<em>$1</em>")
    .replace(/^- (.+)$/gm, "<li>$1</li>")
    .replace(/(<li>.*<\/li>\n?)+/g, (m) => `<ul class="list-disc pl-4 my-1 space-y-0.5">${m}</ul>`)
    .replace(/\n\n/g, "<br/><br/>")
    .replace(/\n/g, "<br/>");
}

export default function PlantChat() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      role: "assistant",
      content: "Hello! I'm **PlantGuard AI**, your plant pathology and genomics expert. I can explain gene-for-gene interactions, R-gene biology, disease mechanisms, and NCBI data — based on scientific literature including Flor (1955) and Jones & Dangl (2006). Ask me anything!",
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  async function sendMessage(text: string) {
    if (!text.trim() || loading) return;
    const userMsg: Message = { role: "user", content: text.trim() };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/plant/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: userMsg.content,
          history: messages.slice(-10).map((m) => ({ role: m.role, content: m.content })),
        }),
      });
      if (!res.ok) throw new Error("Chat request failed");
      const data = (await res.json()) as { response: string };
      setMessages((prev) => [...prev, { role: "assistant", content: data.response }]);
    } catch {
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: "Sorry, I encountered an error. Please try again." },
      ]);
    } finally {
      setLoading(false);
    }
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage(input);
    }
  }

  return (
    <>
      <button
        onClick={() => setOpen(!open)}
        className="fixed bottom-6 right-6 z-50 w-14 h-14 bg-emerald-600 hover:bg-emerald-700 text-white rounded-full shadow-2xl flex items-center justify-center text-2xl transition-all hover:scale-110"
        title="Plant AI Chat"
      >
        {open ? "✕" : "🤖"}
      </button>

      {open && (
        <div className="fixed bottom-24 right-6 z-50 w-96 h-[600px] bg-white rounded-3xl shadow-2xl border border-emerald-100 flex flex-col overflow-hidden">
          <div className="bg-emerald-600 px-5 py-4 flex items-center gap-x-3">
            <div className="w-9 h-9 bg-white/20 rounded-xl flex items-center justify-center text-lg">🌿</div>
            <div>
              <div className="font-bold text-white text-sm">PlantGuard AI</div>
              <div className="text-emerald-200 text-xs">Plant pathology & genomics expert</div>
            </div>
            <div className="ml-auto flex items-center gap-x-1.5 text-xs text-emerald-200">
              <div className="w-1.5 h-1.5 bg-emerald-300 rounded-full animate-pulse" />
              GPT-5.1
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-emerald-50/30">
            {messages.map((msg, i) => (
              <div key={i} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
                <div
                  className={`max-w-[85%] px-4 py-3 rounded-2xl text-sm leading-relaxed ${
                    msg.role === "user"
                      ? "bg-emerald-600 text-white rounded-br-sm"
                      : "bg-white border border-emerald-100 text-emerald-950 rounded-bl-sm shadow-sm"
                  }`}
                  dangerouslySetInnerHTML={{ __html: formatMarkdown(msg.content) }}
                />
              </div>
            ))}

            {loading && (
              <div className="flex justify-start">
                <div className="bg-white border border-emerald-100 rounded-2xl rounded-bl-sm px-4 py-3 shadow-sm">
                  <div className="flex gap-x-1">
                    {[0, 1, 2].map((i) => (
                      <div
                        key={i}
                        className="w-2 h-2 bg-emerald-400 rounded-full animate-bounce"
                        style={{ animationDelay: `${i * 0.15}s` }}
                      />
                    ))}
                  </div>
                </div>
              </div>
            )}

            {messages.length === 1 && !loading && (
              <div className="space-y-2 pt-2">
                <div className="text-xs text-emerald-500 text-center">Suggested questions</div>
                {SUGGESTED_QUESTIONS.map((q) => (
                  <button
                    key={q}
                    onClick={() => sendMessage(q)}
                    className="w-full text-left text-xs bg-white border border-emerald-200 hover:border-emerald-400 text-emerald-700 rounded-xl px-3 py-2 transition-all"
                  >
                    {q}
                  </button>
                ))}
              </div>
            )}

            <div ref={bottomRef} />
          </div>

          <div className="p-3 border-t border-emerald-100 bg-white">
            <div className="flex gap-x-2 items-end">
              <textarea
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Ask about R-genes, diseases, NCBI data..."
                className="flex-1 resize-none bg-emerald-50 border border-emerald-200 focus:border-emerald-500 rounded-2xl px-4 py-3 text-sm outline-none min-h-[44px] max-h-28 text-emerald-950"
                rows={1}
                disabled={loading}
              />
              <button
                onClick={() => sendMessage(input)}
                disabled={!input.trim() || loading}
                className="w-10 h-10 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white rounded-xl flex items-center justify-center transition-all flex-shrink-0"
              >
                ▶
              </button>
            </div>
            <div className="text-xs text-emerald-400 text-center mt-2">
              Based on Flor (1955) • Jones & Dangl (2006)
            </div>
          </div>
        </div>
      )}
    </>
  );
}
