
import { useState, useRef, useEffect } from "react";
import ReactMarkdown from "react-markdown";

import {
  Send,
  Sparkles,
  User,
  Bot,
  FileText,
  Loader2,
  Plus,
} from "lucide-react";

import { sendChatMessage } from "../services/api";

const WELCOME_MESSAGE = {
  role: "assistant",
  content:
    "Hello! I'm ResearchMate AI. Ask me anything about the research papers in your library.",
  sources: [],
};

export default function AIAssistant() {
  const [messages, setMessages] = useState([
    { ...WELCOME_MESSAGE },
  ]);

  const [question, setQuestion] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const messagesEndRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: "smooth",
    });
  }, [messages, loading]);

  const handleSend = async (e) => {
    e.preventDefault();

    const userQuestion = question.trim();

    if (!userQuestion || loading) return;

    setQuestion("");
    setError("");
    setLoading(true);

    const assistantId = Date.now();

    // Add user message and an empty assistant message
    setMessages((prev) => [
      ...prev,
      {
        role: "user",
        content: userQuestion,
        sources: [],
      },
      {
        id: assistantId,
        role: "assistant",
        content: "",
        sources: [],
      },
    ]);

    try {
      await sendChatMessage(userQuestion, {
        // Receive research sources
        onSources: (sources) => {
          setMessages((prev) =>
            prev.map((message) =>
              message.id === assistantId
                ? { ...message, sources }
                : message
            )
          );
        },

        // Receive Gemini response gradually
        onToken: (token) => {
          setMessages((prev) =>
            prev.map((message) =>
              message.id === assistantId
                ? {
                    ...message,
                    content: message.content + token,
                  }
                : message
            )
          );
        },
      });
    } catch (err) {
      console.error("AI Assistant error:", err);

      const errorMessage =
        err.message ||
        "Unable to get an answer. Please try again.";

      setError(errorMessage);

      setMessages((prev) =>
        prev.map((message) =>
          message.id === assistantId
            ? {
                ...message,
                content:
                  message.content ||
                  "Sorry, I couldn't generate an answer. Please try again.",
              }
            : message
        )
      );
    } finally {
      setLoading(false);
    }
  };

  const handleNewChat = () => {
    setMessages([{ ...WELCOME_MESSAGE }]);
    setError("");
    setQuestion("");
  };

  return (
    <div className="flex h-[calc(100vh-130px)] min-h-[550px] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-950">

      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-200 p-5 dark:border-slate-800">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-violet-100 text-violet-700 dark:bg-violet-500/10 dark:text-violet-300">
            <Sparkles size={22} />
          </div>

          <div>
            <h2 className="font-bold text-slate-900 dark:text-white">
              ResearchMate AI
            </h2>
            <p className="text-xs text-slate-500">
              AI-powered research assistant
            </p>
          </div>
        </div>

        <button
          onClick={handleNewChat}
          className="flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-600 hover:bg-slate-100 dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-900"
        >
          <Plus size={16} />
          New Chat
        </button>
      </div>

      {/* Chat Messages */}
      <div className="flex-1 space-y-6 overflow-y-auto p-5 md:p-7">
        {messages.map((message, index) => (
          <div
            key={message.id || index}
            className={`flex gap-3 ${
              message.role === "user"
                ? "flex-row-reverse"
                : "flex-row"
            }`}
          >
            {/* Avatar */}
            <div
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
                message.role === "user"
                  ? "bg-blue-100 text-blue-700"
                  : "bg-violet-100 text-violet-700 dark:bg-violet-500/10 dark:text-violet-300"
              }`}
            >
              {message.role === "user" ? (
                <User size={18} />
              ) : (
                <Bot size={19} />
              )}
            </div>

            <div className="max-w-[85%] min-w-0">
              <div
                className={`rounded-2xl p-4 text-sm leading-7 ${
                  message.role === "user"
                    ? "bg-violet-600 text-white"
                    : "border border-slate-200 bg-slate-50 text-slate-800 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
                }`}
              >
                {message.role === "user" ? (
                  <p className="whitespace-pre-wrap">
                    {message.content}
                  </p>
                ) : message.content ? (
                  <div className="space-y-3 break-words">
                    <ReactMarkdown
                      components={{
                        h1: ({ children }) => (
                          <h1 className="mb-2 mt-4 text-xl font-bold text-slate-900 dark:text-white">
                            {children}
                          </h1>
                        ),
                        h2: ({ children }) => (
                          <h2 className="mb-2 mt-4 text-lg font-bold text-slate-900 dark:text-white">
                            {children}
                          </h2>
                        ),
                        h3: ({ children }) => (
                          <h3 className="mb-1 mt-3 text-base font-semibold text-slate-900 dark:text-white">
                            {children}
                          </h3>
                        ),
                        p: ({ children }) => (
                          <p className="mb-2 leading-7">
                            {children}
                          </p>
                        ),
                        ul: ({ children }) => (
                          <ul className="my-2 list-disc space-y-1 pl-6">
                            {children}
                          </ul>
                        ),
                        ol: ({ children }) => (
                          <ol className="my-2 list-decimal space-y-1 pl-6">
                            {children}
                          </ol>
                        ),
                        li: ({ children }) => (
                          <li className="pl-1">{children}</li>
                        ),
                        strong: ({ children }) => (
                          <strong className="font-bold text-slate-900 dark:text-white">
                            {children}
                          </strong>
                        ),
                        blockquote: ({ children }) => (
                          <blockquote className="my-3 border-l-4 border-violet-500 pl-4 italic text-slate-600 dark:text-slate-300">
                            {children}
                          </blockquote>
                        ),
                        code: ({ children }) => (
                          <code className="rounded bg-slate-200 px-1.5 py-0.5 text-violet-700 dark:bg-slate-800 dark:text-violet-300">
                            {children}
                          </code>
                        ),
                        hr: () => (
                          <hr className="my-4 border-slate-300 dark:border-slate-700" />
                        ),
                      }}
                    >
                      {message.content}
                    </ReactMarkdown>

                    {/* Streaming Indicator */}
                    {loading &&
                      index === messages.length - 1 && (
                        <span className="ml-1 inline-block h-4 w-1 animate-pulse bg-violet-500" />
                      )}
                  </div>
                ) : (
                  <div className="flex items-center gap-2 text-slate-500">
                    <Loader2
                      size={16}
                      className="animate-spin"
                    />
                    ResearchMate is thinking...
                  </div>
                )}
              </div>

              {/* Research Sources */}
              {message.sources?.length > 0 && (
                <div className="mt-3 space-y-2">
                  <p className="text-xs font-semibold text-slate-500">
                    Research Sources ({message.sources.length})
                  </p>

                  {message.sources.map((source, sourceIndex) => (
                    <div
                      key={`${source.paper_id}-${source.chunk_index}-${sourceIndex}`}
                      className="rounded-xl border border-slate-200 p-3 dark:border-slate-800"
                    >
                      <div className="flex items-start gap-2">
                        <FileText
                          size={17}
                          className="mt-1 shrink-0 text-violet-500"
                        />

                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                            {source.title}
                          </p>

                          <p className="mt-1 text-xs text-slate-500">
                            Year: {source.publication_year || "Unavailable"}
                            {" • "}
                            Paper ID: {source.paper_id}
                            {" • "}
                            Chunk: {source.chunk_index}
                          </p>

                          {source.similarity != null && (
                            <p className="mt-1 text-xs text-violet-600 dark:text-violet-400">
                              Similarity:{" "}
                              {(source.similarity * 100).toFixed(1)}%
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ))}

        <div ref={messagesEndRef} />
      </div>

      {/* Error Message */}
      {error && (
        <div className="mx-5 mb-2 rounded-xl bg-red-50 p-3 text-sm text-red-600 dark:bg-red-500/10 dark:text-red-400">
          {error}
        </div>
      )}

      {/* Input Area */}
      <form
        onSubmit={handleSend}
        className="border-t border-slate-200 p-4 dark:border-slate-800"
      >
        <div className="flex items-end gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-2 focus-within:border-violet-500 dark:border-slate-800 dark:bg-slate-900">
          <textarea
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                handleSend(e);
              }
            }}
            placeholder="Ask anything about your research papers..."
            rows={2}
            className="max-h-32 min-h-12 flex-1 resize-none bg-transparent px-3 py-2 text-sm text-slate-900 outline-none placeholder:text-slate-400 dark:text-white"
          />

          <button
            type="submit"
            disabled={!question.trim() || loading}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-violet-600 text-white transition hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Send size={18} />
          </button>
        </div>

        <p className="mt-2 text-center text-xs text-slate-400">
          ResearchMate AI can make mistakes. Verify important findings with original papers.
        </p>
      </form>
    </div>
  );
}
