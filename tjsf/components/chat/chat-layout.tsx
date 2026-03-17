"use client";

import { useState } from "react";
import ServerList from "@/components/chat/server-list";
import ChannelList from "@/components/chat/channel-list";
import MessageList from "@/components/chat/message-list";
import MembersList from "@/components/chat/members-list";
import { LogOut, Menu, Users, Hash, X } from "lucide-react";
import { Server, Channel, Message, Member, User } from "@/types";
import { useResponsive } from "@/hooks/use-responsive";
import { useTranslation } from "@/lib/i18n/language-context";

type MobilePanel = 'servers' | 'channels' | 'messages' | 'members' | null;

interface ChatLayoutProps {
  servers: Server[];
  channels: Channel[];
  messages: Message[];
  members: Member[];
  user?: User;
  selectedServer?: Server;
  selectedChannel?: Channel;
  selectedServerId?: string;
  selectedChannelId?: string;
  isOwner: boolean;
  isAdmin: boolean;
  onServerSelect: (serverId: string) => void;
  onServerLeave: () => void;
  onChannelSelect: (channelId: string) => void;
  onLogout: () => void;
}

export default function ChatLayout({
  servers,
  channels,
  messages,
  members,
  user,
  selectedServer,
  selectedChannel,
  selectedServerId,
  selectedChannelId,
  isOwner,
  isAdmin,
  onServerSelect,
  onServerLeave,
  onChannelSelect,
  onLogout,
}: ChatLayoutProps) {
  const { isMobile, isTablet } = useResponsive();
  const [mobilePanel, setMobilePanel] = useState<MobilePanel>('messages');
  const [showMobileMenu, setShowMobileMenu] = useState(false);
  const { t } = useTranslation();

  const handleServerSelect = (serverId: string) => {
    onServerSelect(serverId);
    if (isMobile) {
      setMobilePanel('channels');
      setShowMobileMenu(false);
    }
  };

  const handleChannelSelect = (channelId: string) => {
    onChannelSelect(channelId);
    if (isMobile) {
      setMobilePanel('messages');
    }
  };

  if (isMobile) {
    return (
      <div className="flex flex-col h-screen overflow-hidden">
        <div className="flex items-center justify-between bg-sidebar-bg border-b border-gray-200 p-3">
          <button
            onClick={() => setShowMobileMenu(!showMobileMenu)}
            className="p-2 hover:bg-sidebar-hover rounded-lg transition-colors"
          >
            <Menu size={24} />
          </button>
          
          <div className="flex-1 text-center font-semibold text-gray-900">
            {selectedChannel?.name ? `# ${selectedChannel.name}` : selectedServer?.name || 'Chat'}
          </div>

          {selectedServerId && (
            <button
              onClick={() => setMobilePanel(mobilePanel === 'members' ? 'messages' : 'members')}
              className="p-2 hover:bg-sidebar-hover rounded-lg transition-colors"
            >
              <Users size={24} />
            </button>
          )}
        </div>

        {showMobileMenu && (
          <div className="fixed inset-0 z-50 bg-black bg-opacity-50" onClick={() => setShowMobileMenu(false)}>
            <div className="w-80 h-full bg-white flex" onClick={(e) => e.stopPropagation()}>
              <ServerList
                servers={servers}
                selectedServerId={selectedServerId}
                onServerSelect={handleServerSelect}
                members={members}
                onServerLeave={onServerLeave}
                onLogout={onLogout}
              />
              {selectedServerId && (
                <div className="flex-1">
                  <ChannelList
                    channels={channels}
                    selectedChannelId={selectedChannelId}
                    onChannelSelect={handleChannelSelect}
                    serverName={selectedServer?.name}
                    serverId={selectedServer?.id ?? selectedServerId}
                    members={members}
                  />
                </div>
              )}
            </div>
          </div>
        )}

        <div className="flex-1 overflow-hidden">
          {mobilePanel === 'members' && selectedServerId ? (
            <MembersList members={members} serverId={selectedServerId} />
          ) : selectedChannelId && user ? (
            <MessageList
              messages={messages}
              channelName={selectedChannel?.name}
              currentUserId={user.id}
              channelId={selectedChannel?.id ?? selectedChannelId}
              selectedChannelId={selectedChannelId}
              isAdmin={isAdmin}
              isOwner={isOwner}
              members={members}
            />
          ) : !selectedServerId ? (
            <div className="flex-1 flex items-center justify-center bg-white h-full">
              <div className="text-center text-gray-400 px-4">
                <h2 className="text-xl mb-2">{t("chat.selectServer")}</h2>
                <p>{t("chat.selectServerHintMobile")}</p>
              </div>
            </div>
          ) : (
            <div className="flex-1 flex items-center justify-center bg-white h-full">
              <div className="text-center text-gray-400 px-4">
                <h2 className="text-xl mb-2">{t("chat.selectChannel")}</h2>
                <p>{t("chat.selectChannelHintMobile")}</p>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  if (isTablet) {
    return (
      <div className="flex h-screen overflow-hidden">
        <ServerList
          servers={servers}
          selectedServerId={selectedServerId}
          onServerSelect={onServerSelect}
          members={members}
          onServerLeave={onServerLeave}
          onLogout={onLogout}
        />

        {selectedServerId && (
          <ChannelList
            channels={channels}
            selectedChannelId={selectedChannelId}
            onChannelSelect={onChannelSelect}
            serverName={selectedServer?.name}
            serverId={selectedServer?.id ?? selectedServerId}
            members={members}
          />
        )}

        {!selectedServerId && (
          <div className="flex-1 flex items-center justify-center bg-white">
            <div className="text-center text-gray-400">
              <h2 className="text-xl mb-2">{t("chat.selectServer")}</h2>
              <p>{t("chat.selectServerHint")}</p>
            </div>
          </div>
        )}

        {selectedServerId && !selectedChannelId && (
          <div className="flex-1 flex items-center justify-center bg-white">
            <div className="text-center text-gray-400">
              <h2 className="text-xl mb-2">{t("chat.selectChannel")}</h2>
              <p>{t("chat.selectChannelHint")}</p>
            </div>
          </div>
        )}

        {selectedChannelId && user && (
          <div className="flex-1 flex">
            <MessageList
              messages={messages}
              channelName={selectedChannel?.name}
              currentUserId={user.id}
              channelId={selectedChannel?.id ?? selectedChannelId}
              selectedChannelId={selectedChannelId}
              isAdmin={isAdmin}
              isOwner={isOwner}
              members={members}
            />
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="flex h-screen overflow-hidden">
      <ServerList
        servers={servers}
        selectedServerId={selectedServerId}
        onServerSelect={onServerSelect}
        members={members}
        onServerLeave={onServerLeave}
        onLogout={onLogout}
      />

      {selectedServerId && (
        <ChannelList
          channels={channels}
          selectedChannelId={selectedChannelId}
          onChannelSelect={onChannelSelect}
          serverName={selectedServer?.name}
          serverId={selectedServer?.id ?? selectedServerId}
          members={members}
        />
      )}

      {!selectedServerId && (
        <div className="flex-1 flex items-center justify-center bg-white">
          <div className="text-center text-bordeaux opacity-70">
            <h2 className="text-xl mb-2">{t("chat.selectServer")}</h2>
            <p>{t("chat.selectServerHint")}</p>
          </div>
        </div>
      )}

      {selectedServerId && !selectedChannelId && (
        <div className="flex-1 flex items-center justify-center bg-white">
          <div className="text-center text-gray-400">
            <h2 className="text-xl mb-2">{t("chat.selectChannel")}</h2>
            <p>{t("chat.selectChannelHint")}</p>
          </div>
        </div>
      )}

      {selectedChannelId && user && (
        <MessageList
          messages={messages}
          channelName={selectedChannel?.name}
          currentUserId={user.id}
          channelId={selectedChannel?.id ?? selectedChannelId}
          selectedChannelId={selectedChannelId}
          isAdmin={isAdmin}
          isOwner={isOwner}
          members={members}
        />
      )}

      {selectedServerId && (
        <MembersList members={members} serverId={selectedServerId} />
      )}
    </div>
  );
}
