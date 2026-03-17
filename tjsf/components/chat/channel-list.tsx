"use client";

import { Channel, Member, Server } from "@/types";
import { useState } from "react";
import ChannelModal from "@/components/modals/channel-modal";
import InviteUserModal from "@/components/modals/invite-user-modal";
import { ScrollArea } from "@/components/ui/scroll-area";
import ContextMenu from "@/components/chat/context-menu";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useQueryClient } from "@tanstack/react-query";
import { deleteChannel } from "@/lib/api/endpoints/channels";
import { getServers } from "@/lib/api/endpoints/servers";
import { useUserRole } from "@/hooks/use-user-role";
import { Plus, UserPlus } from "lucide-react";
import Profile from "@/components/chat/profile"
import { useTranslation } from "@/lib/i18n/language-context";

interface ChannelListProps {
  channels: Channel[];
  selectedChannelId?: string;
  onChannelSelect: (channelId: string) => void;
  serverName?: string;
  serverId: string;
  members: Member[];
}

export default function ChannelList({
  channels,
  selectedChannelId,
  onChannelSelect,
  serverName,
  serverId,
  members,
}: ChannelListProps) {
  const [isChannelModalOpen, setIsChannelModalOpen] = useState(false);
  const [isEdit, setIsEdit] = useState(false);
  const [selectedChannel, setSelectedChannel] = useState<Channel | null>(null);
  const [contextMenu, setContextMenu] = useState<{
    x: number;
    y: number;
    channel: Channel;
  } | null>(null);
  const [isInviteModalOpen, setIsInviteModalOpen] = useState(false);
  const queryClient = useQueryClient();
  const { isOwner, isAdmin } = useUserRole(members);
  const { t } = useTranslation();

  const serversQuery = useQuery<Server[]>({
    queryKey: ['servers'],
    queryFn: getServers,
  });

  const deleteMutation = useMutation({
    mutationFn: deleteChannel,
    onSuccess: () => {
      console.log("Channels mis à jour");
      queryClient.invalidateQueries({ queryKey: ["channels", serverId] });
    },
    onError: (error) => {
      console.error(error);
    },
  });

  const handleContextMenu = (e: React.MouseEvent, channel: Channel) => {
    e.preventDefault();
    setContextMenu({ x: e.clientX, y: e.clientY, channel });
  };
  const closeContextMenu = () => {
    setContextMenu(null);
  };
  const handleOptionChannel = (channel: Channel) => {
    console.log("Option du channel:", channel.name);
    setIsEdit(true);
    setSelectedChannel(channel);
    setIsChannelModalOpen(true);
    closeContextMenu();
  };
  const handleDeleteChannel = (channel: Channel) => {
    console.log("Suppression du channel:", channel.name);
    deleteMutation.mutate(channel.id);
    closeContextMenu();
  };
  return (
    <>
      <div className="w-60 bg-sidebar-bg flex flex-col">
        <div className="p-4 border-b border-gray-300">
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-gray-900 font-semibold truncate">
                {serverName || t("channels.server")}
            </h2>
            {(isOwner || isAdmin) && (
              <button
                onClick={() => setIsInviteModalOpen(true)}
                className="text-gray-600 hover:text-bordeaux-hover text-lg font-bold flex-shrink-0"
                title={t("channels.inviteUser")}
              >
                <UserPlus size={16} />
              </button>
            )}
          </div>
          {serversQuery.data?.find(s => s.id === serverId)?.description && (
            <p className="text-xs text-gray-600 line-clamp-2">
              {serversQuery.data.find(s => s.id === serverId)?.description}
            </p>
          )}
        </div>

        <ScrollArea className="flex-1">
          <div className="p-2 flex-1">
            <div className="mb-4">
              <div className="flex items-center justify-between px-2 mb-2">
                <h3 className="text-xs font-semibold text-gray-600 uppercase tracking-wide">
                  {t("channels.textChannels")}
                </h3>
                {(isOwner || isAdmin) && (
                  <button
                    onClick={() => setIsChannelModalOpen(true)}
                    className="text-gray-600 hover:text-bordeaux-hover text-lg font-bold"
                    title={t("channels.createChannel")}
                  >
                    <Plus size={16} />
                  </button>
                )}
              </div>
              {channels.map((channel) => (
                <div
                  key={channel.id}
                  onClick={() => onChannelSelect(channel.id)}
                  className={`flex items-center px-2 py-1 rounded cursor-pointer transition-colors ${
                    selectedChannelId === channel.id
                      ? "bg-sidebar-hover text-gray-900"
                      : "text-gray-600 hover:bg-sidebar-hover hover:text-gray-900"
                  }`}
                  onContextMenu={(e) => handleContextMenu(e, channel)}
                >
                  <span className="mr-2">#</span>
                  <span className="text-sm">{channel.name}</span>
                </div>
              ))}
            </div>
          </div>
        </ScrollArea>

        <Profile/>
      </div>

      <ChannelModal
        key={`${isChannelModalOpen}-${selectedChannel?.id}-${isEdit}`}
        isOpen={isChannelModalOpen}
        onClose={() => {
          setIsChannelModalOpen(false);
          setSelectedChannel(null);
          setIsEdit(false);
        }}
        serverId={serverId}
        isEdit={isEdit}
        channel={selectedChannel || null}
      />

      <InviteUserModal
        isOpen={isInviteModalOpen}
        onClose={() => setIsInviteModalOpen(false)}
        serverId={serverId}
      />
      {contextMenu &&
        (isOwner || isAdmin) &&
        contextMenu.channel != channels[0] && (
          <ContextMenu
            x={contextMenu.x}
            y={contextMenu.y}
            title={contextMenu.channel.name}
            items={[
              {
                label: t("channels.options"),
                onClick: () => handleOptionChannel(contextMenu.channel),
              },
              {
                label: t("channels.delete"),
                onClick: () => handleDeleteChannel(contextMenu.channel),
              },
            ]}
            onClose={closeContextMenu}
          />
        )}
    </>
  );
}
