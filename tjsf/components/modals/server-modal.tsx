"use client";

import { useState } from "react";
import Button from "@/components/ui/button";
import Input from "@/components/ui/input";
import { useMutation } from "@tanstack/react-query";
import { addServers, joinServer } from "@/lib/api/endpoints/servers";
import { useQueryClient } from "@tanstack/react-query";
import { Server } from "@/types";
import { updateServer } from "@/lib/api/endpoints/servers";
import { X } from "lucide-react";
import { getChannels } from "@/lib/api/endpoints/channels";
import { sendMessage } from "@/lib/api/endpoints/messages";
import { useTranslation } from "@/lib/i18n/language-context";

interface CreateServerModalProps {
  isOpen: boolean;
  onClose: () => void;
  server: Server | null;
  isEdit?: boolean;
  onServerJoined?: (serverId: string) => void;
}

export default function ServerModal({
  isOpen,
  onClose,
  server,
  isEdit,
  onServerJoined,
}: CreateServerModalProps) {
  const [name, setName] = useState(server?.name ?? "");
  const [description, setDescription] = useState("");
  const [joinCode, setJoinCode] = useState("");
  const [joinError, setJoinError] = useState("");
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const MAX_LENGTH = 20;
  const isOverLimit = name.length > MAX_LENGTH;

  const buttonText = isEdit ? t("serverModal.buttonEdit") : t("serverModal.buttonCreate");
  const labelTitle = isEdit ? t("serverModal.titleEdit") : t("serverModal.titleCreate");
  const labelSubTitle = isEdit ? t("serverModal.subtitleEdit") : t("serverModal.subtitleCreate");

  const mutation = useMutation({
    mutationFn: addServers,
    onSuccess: async (data: Server) => {
      console.log("Serveur créé avec succès !");
      await queryClient.invalidateQueries({ queryKey: ["servers"] });

      onClose();

      if (onServerJoined) {
        setTimeout(() => onServerJoined(data.id), 100);
      }
    },
    onError: (error) => {
      console.error(error);
    },
  });

  const joinServerMutation = useMutation({
    mutationFn: joinServer,
    onSuccess: (data: Server) => {
      queryClient.invalidateQueries({ queryKey: ["servers"] });
      setJoinError("");
      if (data.id && onServerJoined) {
        onServerJoined(data.id);
      }
      onClose();
    },
    onError: (error: any) => {
      setJoinError(error.message || t("errors.serverJoinError"));
    },
  });

  const editMutation = useMutation({
    mutationFn: updateServer,
    onSuccess: () => {
      console.log("canal modifié avec succès");
      queryClient.invalidateQueries({ queryKey: ["servers"] });
    },
    onError: (error) => {
      console.error(error);
    },
  });

  function handleSubmit() {
    if (isEdit && server) {
      editMutation.mutate({
        name: name,
        id: server.id,
        description: description,
      });
      onClose();
    } else {
      mutation.mutate({ name: name, description: description });
    }
  }
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/30 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg p-4 sm:p-6 w-full max-w-md shadow-xl border border-gray-200 max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-lg sm:text-xl font-semibold text-gray-900">{labelTitle}</h2>
          <button
            onClick={onClose}
            className="text-gray-600 hover:text-gray-900"
          >
            <X size={20} />
          </button>
        </div>

        <div className="space-y-6">
          <div className="space-y-4">
            <h3 className="text-lg font-medium text-gray-900">
              {labelSubTitle}
            </h3>
            <div>
              <Input
                label={t("serverModal.nameLabel")}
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

            <Input
              label={t("serverModal.descriptionLabel")}
              value={description}
              onChange={setDescription}
            />

            <Button
              onClick={handleSubmit}
              className="w-full"
              disabled={isOverLimit || !name.trim()}
            >
              {buttonText}
            </Button>
          </div>
          {!isEdit && !server && (
            <>
              <div className="flex items-center">
                <div className="flex-1 h-px bg-gray-300"></div>
                <span className="px-4 text-gray-600 text-sm">{t("serverModal.or")}</span>
                <div className="flex-1 h-px bg-gray-300"></div>
              </div>

              <div className="space-y-4">
                <h3 className="text-lg font-medium text-gray-900">
                  {t("serverModal.joinServer")}
                </h3>
                <Input
                  label={t("serverModal.inviteCode")}
                  value={joinCode}
                  onChange={setJoinCode}
                  placeholder={t("serverModal.inviteCodePlaceholder")}
                />
                {joinError && (
                  <div className="text-danger text-sm font-medium bg-red-50 border-l-4 border-danger px-3 py-2 rounded">
                    {joinError}
                  </div>
                )}

                <Button
                  onClick={() => joinServerMutation.mutate({ invite_code: joinCode })}
                  className="w-full"
                >
                  {t("serverModal.joinButton")}
                </Button>
              </div>

              <div className="flex justify-center pt-4">
                      <button
                          onClick={onClose}
                          className="px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
                      >
                          {t('serverModal.cancel')}
                      </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
