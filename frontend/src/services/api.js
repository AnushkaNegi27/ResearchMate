
import axios from "axios";

const api = axios.create({
  baseURL: "http://127.0.0.1:8000",
});

// Fetch all research papers
export const fetchPapers = async () => {
  const response = await api.get("/papers/");
  return response.data;
};

// Upload a research paper PDF
export const uploadPaper = async (file) => {
  const formData = new FormData();
  formData.append("file", file);

  const response = await api.post("/papers/upload", formData);
  return response.data;
};

// Fetch details of a single paper
export const fetchPaperDetails = async (paperId) => {
  const response = await api.get(`/papers/${paperId}`);
  return response.data;
};

// Delete a research paper
export const deletePaper = async (paperId) => {
  const response = await api.delete(`/papers/${paperId}`);
  return response.data;
};

// Refresh paper metadata
export const refreshPaperMetadata = async (paperId) => {
  const response = await api.post(
    `/papers/${paperId}/refresh-metadata`
  );
  return response.data;
};

// Send a question to Gemini AI Assistant using streaming
export const sendChatMessage = async (
  question,
  { onSources, onToken } = {}
) => {
  const response = await fetch("http://127.0.0.1:8000/chat/", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      question,
      top_k: 5,
    }),
  });

  if (!response.ok) {
    let errorMessage = "Failed to get AI response.";

    try {
      const errorData = await response.json();
      errorMessage =
        errorData.detail || errorMessage;
    } catch {
      // Keep the default error message
    }

    throw new Error(errorMessage);
  }

  if (!response.body) {
    throw new Error("Streaming is not supported by this browser.");
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();

  let buffer = "";

  const processEvent = (line) => {
    if (!line.trim()) return;

    const event = JSON.parse(line);

    if (event.type === "sources") {
      onSources?.(event.sources || []);
    }

    if (event.type === "token") {
      onToken?.(event.content || "");
    }

    if (event.type === "error") {
      throw new Error(event.message || "AI response failed.");
    }
  };

  try {
    while (true) {
      const { value, done } = await reader.read();

      if (done) break;

      buffer += decoder.decode(value, { stream: true });

      const lines = buffer.split("\n");
      buffer = lines.pop() || "";

      for (const line of lines) {
        processEvent(line);
      }
    }

    buffer += decoder.decode();

    if (buffer.trim()) {
      processEvent(buffer);
    }
  } catch (error) {
    await reader.cancel().catch(() => {});
    throw error;
  }
};

export default api;
