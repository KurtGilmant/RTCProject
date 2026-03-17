"use client";
import { useChat } from "@/hooks/use-chat";
import ChatLayout from "@/components/chat/chat-layout";

export default function Chat() {
  const chatState = useChat();

  return (
    <ChatLayout
      servers={chatState.servers}
      channels={chatState.channels}
      messages={chatState.messages}
      members={chatState.members}
      user={chatState.user}
      selectedServer={chatState.selectedServer}
      selectedChannel={chatState.selectedChannel}
      selectedServerId={chatState.selectedServerId}
      selectedChannelId={chatState.selectedChannelId}
      isOwner={chatState.isOwner}
      isAdmin={chatState.isAdmin}
      onServerSelect={chatState.handleServerSelect}
      onServerLeave={chatState.handleServerLeave}
      onChannelSelect={chatState.setSelectedChannelId}
      onLogout={chatState.handleLogout}
    />
  );
}
