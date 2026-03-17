"use client";

import { Member, Server } from "@/types";
import { useState } from "react";
import ServerModal from "@/components/modals/server-modal";
import { ScrollArea } from "@/components/ui/scroll-area";
import ContextMenu from "@/components/chat/context-menu";
import { useMutation } from "@tanstack/react-query";
import { leaveServer, deleteServer } from "@/lib/api/endpoints/servers";
import { useQueryClient } from "@tanstack/react-query";
import { Plus, LogOut } from "lucide-react";
import { useUserStore } from "@/lib/store/auth-store";
import { useTranslation } from "@/lib/i18n/language-context";

interface ServerListProps {
  servers: Server[];
  selectedServerId?: string;
  onServerSelect: (serverId: string) => void;
  members: Member[];
  onServerLeave?: () => void;
  onLogout?: () => void;
}

export default function ServerList({
  servers,
  selectedServerId,
  onServerSelect,
  members,
  onServerLeave,
  onLogout,
}: ServerListProps) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [contextMenu, setContextMenu] = useState<{
    x: number;
    y: number;
    server: Server;
  } | null>(null);
  const [isEdit, setIsEdit] = useState(false);
  const [serverToEdit, setServerToEdit] = useState<Server | null>(null);
  const queryClient = useQueryClient();
  const me = useUserStore.getState().user;
  const { t } = useTranslation();

  const mutation = useMutation({
    mutationFn: leaveServer,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["servers"] });
      if (onServerLeave) {
        onServerLeave();
      }
    },
  });

  const deleteMutation = useMutation({
    mutationFn: deleteServer,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["servers"] });
      if (onServerLeave) {
        onServerLeave();
      }
    },
  });

  const handleContextMenu = (e: React.MouseEvent, server: Server) => {
    e.preventDefault();
    setContextMenu({ x: e.clientX, y: e.clientY, server });
  };
  const closeContextMenu = () => {
    setContextMenu(null);
  };

  const handleLeaveServer = (server: Server) => {
    mutation.mutate(server.id);
    closeContextMenu();
  };

  const handleRemoveServer = (server: Server) => {
    deleteMutation.mutate(server.id);
    closeContextMenu();
  };

  const handleEditServer = (server: Server) => {
    console.log("Option du server:", server.name);
    setServerToEdit(server);
    setIsEdit(true);
    setIsModalOpen(true);
    closeContextMenu();
  };

  return (
    <>
      <div className="w-16 bg-sidebar-bg flex flex-col items-center h-full">
        <ScrollArea className="flex-1 py-3" hideScrollbar>
          <div className="flex flex-col items-center space-y-2">
            {servers.map((server) => (
              <div
                key={server.id}
                onClick={() => onServerSelect(server.id)}
                className={`w-10 h-10 sm:w-12 sm:h-12 rounded-full flex items-center justify-center cursor-pointer transition-all ${
                  selectedServerId === server.id
                    ? "bg-bordeaux text-white"
                    : "bg-sidebar-hover hover:bg-bordeaux-hover hover:text-white text-gray-700"
                }`}
                onContextMenu={(e) => handleContextMenu(e, server)}
              >
                {server.icon_url ? (
                  <img
                    src={server.icon_url}
                    alt={server.name}
                    className="w-8 h-8 rounded-full"
                  />
                ) : (
                  <span className="text-sm font-semibold">
                    {server.name.charAt(0).toUpperCase()}
                  </span>
                )}
              </div>
            ))}

            <div className="w-full h-px bg-gray-300 mx-2" />

            <div
              onClick={() => setIsModalOpen(true)}
              className="w-12 h-12 rounded-full flex items-center justify-center cursor-pointer transition-all bg-bordeaux hover:bg-bordeaux-hover text-white hover:text-white"
            >
              <Plus size={20} />
            </div>
          </div>
        </ScrollArea>

        {onLogout && (
          <button
            onClick={onLogout}
            className="flex justify-center items-center p-3 w-full bg-sidebar-bg hover:bg-sidebar-hover transition-colors flex-shrink-0"
            title="Se déconnecter"
          >
            <LogOut size={20} className="text-bordeaux" />
          </button>
        )}
      </div>

      <ServerModal
        key={`${isModalOpen}-${serverToEdit?.id}-${isEdit}`}
        isOpen={isModalOpen}
        isEdit={isEdit}
        server={serverToEdit || null}
        onClose={() => {
          setIsModalOpen(false);
          setIsEdit(false);
          setServerToEdit(null);
        }}
        onServerJoined={onServerSelect}
      />

      {contextMenu && me?.id == contextMenu.server.owner_id && (
        <ContextMenu
          x={contextMenu.x}
          y={contextMenu.y}
          title={contextMenu.server.name}
          items={[
            {
              label: t("serverList.editServer"),
              onClick: () => handleEditServer(contextMenu.server),
            },
            {
              label: t("serverList.deleteServer"),
              onClick: () => handleRemoveServer(contextMenu.server),
              variant: "danger",
            },
          ]}
          onClose={closeContextMenu}
        />
      )}
      {contextMenu && me?.id != contextMenu.server.owner_id && (
        <ContextMenu
          x={contextMenu.x}
          y={contextMenu.y}
          title={contextMenu.server.name}
          items={[
            {
              label: t("serverList.leaveServer"),
              onClick: () => handleLeaveServer(contextMenu.server),
            },
          ]}
          onClose={closeContextMenu}
        />
      )}
    </>
  );
}
