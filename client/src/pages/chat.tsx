import { useState, useRef, useEffect } from "react";
import { useMutation } from "@tanstack/react-query";
import { type Message, type ChatRequest } from "@shared/schema";
import { ChatHeader } from "@/components/chat-header";
import { ChatInput } from "@/components/chat-input";
import { MessageBubble } from "@/components/message-bubble";
import { TypingIndicator } from "@/components/typing-indicator";
import { EmptyState } from "@/components/empty-state";
import { ErrorMessage } from "@/components/error-message";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

export default function Chat() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [error, setError] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const sendMessageMutation = useMutation({
    mutationFn: async (content: string) => {
      const userMessage: Message = {
        id: crypto.randomUUID(),
        role: "user",
        content,
        timestamp: Date.now(),
      };

      setMessages((prev) => [...prev, userMessage]);
      setError(null);

      const response = await apiRequest<{ message: string; messageId: string }>(
        "POST",
        "/api/chat",
        { message: content } as ChatRequest
      );

      return response;
    },
    onSuccess: (data) => {
      const assistantMessage: Message = {
        id: data.messageId,
        role: "assistant",
        content: data.message,
        timestamp: Date.now(),
      };

      setMessages((prev) => [...prev, assistantMessage]);
    },
    onError: (error: Error) => {
      const errorMessage =
        error.message || "Gagal mengirim pesan. Silakan coba lagi.";
      setError(errorMessage);
      toast({
        title: "Kesalahan",
        description: errorMessage,
        variant: "destructive",
      });
    },
  });

  const handleSendMessage = (content: string) => {
    sendMessageMutation.mutate(content);
  };

  const handleRetry = () => {
    setError(null);
    const lastUserMessage = [...messages]
      .reverse()
      .find((msg) => msg.role === "user");
    if (lastUserMessage) {
      handleSendMessage(lastUserMessage.content);
    }
  };

  return (
    <div className="flex h-screen flex-col">
      <ChatHeader />

      <main className="flex-1 overflow-y-auto">
        <div className="mx-auto h-full max-w-5xl px-4 sm:px-6">
          {messages.length === 0 ? (
            <EmptyState />
          ) : (
            <div className="flex flex-col gap-6 py-6">
              {messages.map((message) => (
                <MessageBubble key={message.id} message={message} />
              ))}

              {sendMessageMutation.isPending && <TypingIndicator />}

              {error && <ErrorMessage message={error} onRetry={handleRetry} />}

              <div ref={messagesEndRef} />
            </div>
          )}
        </div>
      </main>

      <ChatInput
        onSendMessage={handleSendMessage}
        disabled={sendMessageMutation.isPending}
      />
    </div>
  );
}
