"use client";

import { useState } from "react";
import Button from "@/components/ui/button";
import Input from "@/components/ui/input";
import { useMutation } from "@tanstack/react-query";
import { addChannels, updateChannel } from "@/lib/api/endpoints/channels";
import { useQueryClient } from "@tanstack/react-query";
import { Channel } from "@/types";
import { X } from "lucide-react";
import { useTranslation } from "@/lib/i18n/language-context";

interface CreateChannelModalProps {
  isOpen: boolean;
  onClose: () => void;
  serverId: string;
  channel: Channel | null;
  isEdit: boolean | null;
}

export default function ChannelModal({
  isOpen,
  onClose,
  serverId,
  channel,
  isEdit,
}: CreateChannelModalProps) {
  const [name, setName] = useState(channel?.name ?? "");
  const { t } = useTranslation();
  const buttonText = isEdit ? t("channelModal.buttonEdit") : t("channelModal.buttonCreate");
  const titleLabel = channel?.name ? t("channelModal.titleEdit") : t("channelModal.titleCreate");
  const MAX_LENGTH = 20;
  const isOverLimit = name.length > MAX_LENGTH;

  const queryClient = useQueryClient();
  const mutation = useMutation({
    mutationFn: addChannels,
    onSuccess: () => {
      console.log("Channel créé avec succès !");
      queryClient.invalidateQueries({ queryKey: ["channels"] });
    },
    onError: (error) => {
      console.error(error);
    },
  });

  const editMutation = useMutation({
    mutationFn: updateChannel,
    onSuccess: () => {
      console.log("canal modifié avec succès");
      queryClient.invalidateQueries({ queryKey: ["channels"] });
    },
    onError: (error) => {
      console.error(error);
    },
  });

  function handleSubmit() {
    if (isEdit && channel) {
      editMutation.mutate({ name: name, id: channel.id });
    } else {
      mutation.mutate({ name: name, server_id: serverId });
    }
  }

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/30 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg p-4 sm:p-6 w-full max-w-md shadow-xl border border-gray-200">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-lg sm:text-xl font-semibold text-gray-900">{titleLabel}</h2>
          <button
            onClick={onClose}
            className="text-gray-600 hover:text-gray-900"
          >
            <X size={20} />
          </button>
        </div>

        <div className="space-y-4">
          <div>
            <Input
              label={t("channelModal.nameLabel")}
              value={name}
              onChange={setName}
              required
            />
            {isOverLimit && (
              <p className="text-danger text-sm mt-1">
                Le nom ne peut pas dépasser {MAX_LENGTH} caractères ({name.length}/{MAX_LENGTH})
              </p>
            )}
          </div>

          <div className="flex space-x-3 pt-4">
            <button
              onClick={onClose}
              className="flex-1 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
            >
              {t("channelModal.cancel")}
            </button>
            <Button
              onClick={() => {
                handleSubmit();
                onClose();
              }}
              className="flex-1 disabled:opacity-50 disabled:cursor-not-allowed"
              disabled={isOverLimit || !name.trim()}
            >
              {buttonText}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
