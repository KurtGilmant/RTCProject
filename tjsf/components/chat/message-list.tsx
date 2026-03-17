"use client";

import { Message } from "@/types";
import MessageComponent from "./message";
import { useState, useEffect, useRef } from "react";
import {
  sendMessage,
  deleteMessage,
  editMessage,
} from "@/lib/api/endpoints/messages";
import { useMutation } from "@tanstack/react-query";
import { useQueryClient } from "@tanstack/react-query";
import { TypingIndicator } from "./typing-indicator";
import { useTypingIndicator } from "@/hooks/use-typing-indicator";
import { Send, AlertTriangle, X } from "lucide-react";
import { useTranslation } from "@/lib/i18n/language-context";

interface MessageListProps {
  messages: Message[];
  channelName?: string;
  currentUserId?: string;
  channelId: string;
  selectedChannelId?: string;
  isAdmin: boolean;
  isOwner: boolean;
  members: any[];
}

export default function MessageList({
  messages,
  channelName,
  currentUserId,
  channelId,
  selectedChannelId,
  isAdmin,
  isOwner,
  members,
}: MessageListProps) {
  const [messageText, setMessageText] = useState("");
  const [editingMessageId, setEditingMessageId] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const queryClient = useQueryClient();
  const { startTyping, stopTyping } = useTypingIndicator(channelId);
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const { t } = useTranslation();

  const characterCount = [...messageText].length;
  const MAX_LENGTH = 2000;
  const isOverLimit = characterCount > MAX_LENGTH;
  const isNearLimit = characterCount > MAX_LENGTH * 0.9;

  const mutation = useMutation({
    mutationFn: sendMessage,
    onMutate: async (newMessage) => {
      await queryClient.cancelQueries({
        queryKey: ["messages", selectedChannelId],
      });
      const previousMessages = queryClient.getQueryData([
        "messages",
        selectedChannelId,
      ]);

      queryClient.setQueryData(
        ["messages", selectedChannelId],
        (old: Message[] = []) => [
          ...old,
          {
            id: `temp-${Date.now()}`,
            content: newMessage.content,
            channel_id: newMessage.channel_id,
            author_id: currentUserId,
            author_username: t("messages.you"),
            created_at: new Date().toISOString(),
          } as Message,
        ],
      );

      return { previousMessages };
    },
    onError: (error, newMessage, context) => {
      queryClient.setQueryData(
        ["messages", selectedChannelId],
        context?.previousMessages,
      );
      console.error("Erreur lors de l'envoi du message:", error);
    },
    onSettled: () => {
      queryClient.invalidateQueries({
        queryKey: ["messages", selectedChannelId],
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: deleteMessage,
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["messages", selectedChannelId],
      });
    },
    onError: (error) => {
      console.error("Erreur lors de la suppression:", error);
    },
  });
  const editMutation = useMutation({
    mutationFn: ({
      messageId,
      content,
    }: {
      messageId: string;
      content: string;
    }) => editMessage(messageId, content),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["messages", selectedChannelId],
      });
      setEditingMessageId(null);
      setMessageText("");
    },
    onError: (error) => {
      console.error("Erreur lors de l'édition:", error);
    },
  });

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleEditMessage = (messageId: string) => {
    const message = messages.find((m) => m.id === messageId);
    if (message) {
      setEditingMessageId(messageId);
      setMessageText(message.content);
      setTimeout(() => {
        const textarea = document.querySelector("textarea");
        if (textarea) {
          textarea.focus();
          textarea.setSelectionRange(
            textarea.value.length,
            textarea.value.length,
          );
        }
      }, 0);
    }
  };

  const handleCancelEdit = () => {
    setEditingMessageId(null);
    setMessageText("");
    const textarea = document.querySelector("textarea");
    if (textarea) {
      textarea.style.height = "48px";
    }
  };

  const handleDeleteMessage = (messageId: string) => {
    console.log("Tentative de suppression du message:", messageId);
    deleteMutation.mutate(messageId);
  };

  const handleSendMessage = () => {
    if (messageText.trim() === "" || isOverLimit) return;

    if (editingMessageId) {
      editMutation.mutate({
        messageId: editingMessageId,
        content: messageText,
      });
    } else {
      mutation.mutate({ channel_id: channelId, content: messageText });
    }
    setMessageText("");
    stopTyping();
    setEditingMessageId(null);
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
      typingTimeoutRef.current = null;
    }
    const textarea = document.querySelector("textarea");
    if (textarea) {
      textarea.style.height = "48px";
    }
  };

  const handleMessageTextChange = (
    e: React.ChangeEvent<HTMLTextAreaElement>,
  ) => {
    setMessageText(e.target.value);
    e.target.style.height = "auto";
    e.target.style.height = Math.min(e.target.scrollHeight, 120) + "px";

    if (e.target.value.length > 0) {
      startTyping();

      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }

      typingTimeoutRef.current = setTimeout(() => {
        stopTyping();
      }, 3000);
    } else {
      stopTyping();
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
        typingTimeoutRef.current = null;
      }
    }
  };

  useEffect(() => {
    return () => {
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
      stopTyping();
    };
  }, [channelId, stopTyping]);

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
    if (e.key === "Escape" && editingMessageId) {
      handleCancelEdit();
    }
  };

  const reversed = [...messages];

  return (
    <div className="flex-1 bg-white flex flex-col">
      <div className="p-4 border-b border-gray-200">
        <h2 className="text-gray-900 font-semibold flex items-center">
          <span className="mr-2">#</span>
          {channelName || t("messages.defaultChannel")}
        </h2>
      </div>

      <div className="flex-1 overflow-y-auto" ref={scrollRef}>
        <div className="p-4 space-y-4">
          {reversed.length === 0 && (
            <div className="text-gray-600 text-center">
              {t("messages.emptyChannel")} #{channelName}
            </div>
          )}
          {reversed.map((message) => {
            const authorMember = members.find(
              (m) => m.user_id === message.author_id,
            );
            const authorRole = authorMember?.role || "member";

            return (
              <MessageComponent
                key={message.id}
                message={message}
                isMyMessage={message.author_id === currentUserId}
                isAdmin={isAdmin}
                isOwner={isOwner}
                authorRole={authorRole}
                onEdit={handleEditMessage}
                onDelete={handleDeleteMessage}
              />
            );
          })}
        </div>
      </div>

      <div className="p-4 border-t border-gray-200">
        <TypingIndicator channelId={channelId || ""} />
        {editingMessageId && (
          <div className="mb-2 flex items-center justify-between bg-blue-50 border border-blue-200 rounded px-3 py-2">
            <span className="text-sm text-blue-700">
              {t("messages.editing")}
            </span>
            <button
              onClick={handleCancelEdit}
              className="text-blue-700 hover:text-blue-900"
              title={t("messages.cancelEdit")}
            >
              <X size={18} />
            </button>
          </div>
        )}
        {isNearLimit && (
          <div
            className={`mb-2 flex items-center gap-2 text-sm font-medium ${
              isOverLimit ? "text-danger bg-red-50 border-l-4 border-danger px-3 py-2 rounded" : "text-warning bg-orange-50 border-l-4 border-warning px-3 py-2 rounded"
            }`}
          >
            <AlertTriangle size={16} />
            <span>
              {isOverLimit
                ? t("messages.tooLong", {
                    count: characterCount,
                    max: MAX_LENGTH,
                    excess: characterCount - MAX_LENGTH,
                  })
                : t("messages.nearLimit", {
                    count: characterCount,
                    max: MAX_LENGTH,
                  })}
            </span>
          </div>
        )}

        <div className="flex justify-center items-center space-x-2 p-0">
          <div className="flex-1 relative mb-0 p-0">
            <textarea
              value={messageText}
              onChange={handleMessageTextChange}
              onKeyDown={handleKeyPress}
              placeholder={t("messages.placeholder", {
                channel: channelName || t("messages.defaultChannel"),
              })}
              className={`w-full h-full bg-white border rounded px-4 py-3 text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:border-transparent resize-none min-h-[48px] max-h-[120px] overflow-y-auto scrollbar-hide ${
                isOverLimit
                  ? "border-danger focus:ring-danger"
                  : isNearLimit
                    ? "border-warning focus:ring-warning"
                    : "border-gray-300 focus:ring-steel-blue"
              }`}
              rows={1}
            />

            {messageText.length > 0 && (
              <div
                className={`absolute bottom-2 right-2 text-xs font-semibold ${
                  isOverLimit
                    ? "text-danger"
                    : isNearLimit
                      ? "text-warning"
                      : "text-gray-400"
                }`}
              >
                {characterCount}/{MAX_LENGTH}
              </div>
            )}
          </div>

          <button
            onClick={handleSendMessage}
            disabled={messageText.trim() === "" || isOverLimit}
            className={`px-4 py-3  rounded transition-colors ${
              messageText.trim() === "" || isOverLimit
                ? " cursor-not-allowed text-gray-500"
                : "bg-bordeaux hover:bg-bordeaux-hover text-white"
            }`}
            title={isOverLimit ? t("messages.tooLongTitle") : t("messages.send")}
          >
            <Send size={18} />
          </button>
        </div>
      </div>
    </div>
  );
}
