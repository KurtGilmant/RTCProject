"use client";

import { Message } from "@/types";
import { useState } from "react";
import { formatDate } from "@/lib/utils/format-date";
import { Edit, Trash2 } from "lucide-react";
import { useTranslation } from "@/lib/i18n/language-context";

interface MessageProps {
  message: Message;
  isMyMessage: boolean;
  isAdmin?: boolean;
  isOwner?: boolean;
  authorRole?: string;
  onEdit?: (messageId: string) => void;
  onDelete?: (messageId: string) => void;
}

export default function MessageComponent({
  message,
  isMyMessage,
  isAdmin,
  isOwner,
  authorRole,
  onEdit,
  onDelete,
}: MessageProps) {
  const [showMenu, setShowMenu] = useState(false);
  const { t, language } = useTranslation();
  const canEdit = isMyMessage;

  if (message.author_id === "system") {
    const parts = message.content.split(":");
    const type = parts[1] as "joined" | "kicked" | "banned";
    const username = parts.slice(2).join(":");
    const text = t(`system.${type}`, { username });
    return (
      <div className="flex items-center justify-center my-3 px-4">
        <div className="h-px flex-1 bg-gray-200" />
        <span className="mx-3 text-xs text-gray-400 italic">{text}</span>
        <div className="h-px flex-1 bg-gray-200" />
      </div>
    );
  }
  const canDelete =
    isMyMessage || isOwner || (isAdmin && authorRole === "member");

  if (isMyMessage) {
    return (
      <div
        className="flex justify-end group relative"
        onMouseEnter={() => setShowMenu(true)}
        onMouseLeave={() => setShowMenu(false)}
      >
        <div className="max-w-xs lg:max-w-md">
          <div className="bg-bordeaux rounded-lg px-4 py-2">
            <p className="text-white text-sm break-words whitespace-pre-wrap">
              {message.content}
            </p>
          </div>
          <div className="flex justify-end mt-1">
            <span className="text-xs text-gray-500">
              {formatDate(message.created_at)}
            </span>
          </div>
          {message.edited && (
            <span className="text-xs text-gray-400 italic">(modifié)</span>
          )}
        </div>

        {showMenu && (canEdit || canDelete) && (
          <div
            className="absolute right-0 top-0 -mt-2 -mr-2 bg-white rounded-lg shadow-lg border border-gray-200 flex"
            onMouseEnter={() => setShowMenu(true)}
          >
            {canEdit && (
              <button
                onClick={() => onEdit?.(message.id)}
                className="text-gray-500 hover:text-blue-600 p-1"
                title={t("messages.editButton")}
              >
                <Edit size={16} />
              </button>
            )}
            {canDelete && (
              <button
                onClick={() => onDelete?.(message.id)}
                className="p-2 text-gray-400 hover:text-danger hover:bg-red-50 rounded-r-lg transition-colors"
                title={t("messages.deleteButton")}
              >
                <Trash2 size={16} />
              </button>
            )}
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      className="flex items-start space-x-3 group relative"
      onMouseEnter={() => setShowMenu(true)}
      onMouseLeave={() => setShowMenu(false)}
    >
      <div className="flex-shrink-0">
        {message.author_avatar_url ? (
          <img
            src={message.author_avatar_url}
            alt={message.author_username}
            className="w-10 h-10 rounded-full"
          />
        ) : (
          <div className="w-10 h-10 bg-gray-600 rounded-full flex items-center justify-center">
            <span className="text-sm text-white font-semibold">
              {message.author_username?.charAt(0).toUpperCase()}
            </span>
          </div>
        )}
      </div>

      <div className="flex-1 min-w-0 max-w-xs lg:max-w-md">
        <div className="flex items-baseline space-x-2 mb-1">
          <span className="text-gray-900 font-medium">
            {message.author_username}
          </span>
          <span className="text-xs text-gray-500">
            {formatDate(message.created_at, language)}
          </span>
          {showMenu && canDelete && (
            <button
              onClick={() => onDelete?.(message.id)}
              className="ml-2 p-1.5 text-gray-500 hover:text-white bg-white hover:bg-danger border border-gray-300 hover:border-danger rounded transition-all shadow-sm"
              title="Supprimer"
            >
              <Trash2 size={14} />
            </button>
          )}
        </div>
        <p className="text-gray-700 text-sm break-words whitespace-pre-wrap">
          {message.content}
        </p>
        {message.edited && (
          <span className="text-xs text-gray-400 italic">{t("messages.edited")}</span>
        )}
      </div>
    </div>
  );
}
