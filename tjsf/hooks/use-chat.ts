'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { useAuthStore, useUserStore } from '@/lib/store/auth-store';
import { getServers } from '@/lib/api/endpoints/servers';
import { getChannels } from '@/lib/api/endpoints/channels';
import { getMessages } from '@/lib/api/endpoints/messages';
import { getMembers } from '@/lib/api/endpoints/members';
import { getMe } from '@/lib/api/endpoints/users';
import { useSocket } from '@/lib/socket/use-socket';
import { useMessageSync } from './use-message-sync';
import { useChannelSync } from './use-channel-sync';
import { useMemberSync } from './use-member-sync';
import { useUserStatus } from './use-user-status';
import { useUserRole } from './use-user-role';
import { SOCKET_EVENTS_EMIT } from '@/lib/constants/socket-events';
import {Channel, Member, Message, Server, User} from "@/types";

export function useChat() {
  const router = useRouter();
  const token = useAuthStore((state) => state.token);
    const hasHydrated = useAuthStore((state) => state._hasHydrated);
  const [selectedServerId, setSelectedServerId] = useState<string | undefined>();
  const [selectedChannelId, setSelectedChannelId] = useState<string | undefined>();
  
  const { socket, isConnected } = useSocket();

  
  useEffect(() => {
    if (hasHydrated && !token) {
      router.push('/login');
    }
  }, [hasHydrated, token, router]);

  const userQuery = useQuery<User>({
    queryKey: ['me'],
    queryFn: getMe,
    enabled: hasHydrated && !!token
  });

  useEffect(() => {
    if (userQuery.data) {
      useUserStore.getState().setUser(userQuery.data);
    }
  }, [userQuery.data]);

  const serversQuery = useQuery<Server[]>({
    queryKey: ['servers'], 
    queryFn: getServers,
    enabled: hasHydrated && !!token
  });

  const channelsQuery = useQuery<Channel[]>({
    queryKey: ['channels', selectedServerId], 
    queryFn: () => getChannels(selectedServerId!),
    enabled: !!selectedServerId && hasHydrated && !!token
  });

  const messagesQuery = useQuery<Message[]>({
    queryKey: ['messages', selectedChannelId],
    queryFn: () => getMessages(selectedChannelId!),
    enabled: !!selectedChannelId && hasHydrated && !!token
  });

  const membersQuery = useQuery<Member[]>({
    queryKey: ['members', selectedServerId],
    queryFn: () => getMembers(selectedServerId!),
    enabled: !!selectedServerId && hasHydrated && !!token
  });

  useEffect(() => {
    if (serversQuery.data && selectedServerId) {
      const serverExists = serversQuery.data.some(s => s.id === selectedServerId);
      if (!serverExists) {
        setSelectedServerId(undefined);
        setSelectedChannelId(undefined);
      }
    }
  }, [serversQuery.data, selectedServerId]);

  useEffect(() => {
    if (channelsQuery.data && channelsQuery.data.length > 0 && selectedServerId) {
      if (!selectedChannelId || !channelsQuery.data.find(c => c.id === selectedChannelId)) {
        setSelectedChannelId(channelsQuery.data[0].id);
      }
    }
  }, [channelsQuery.data, selectedServerId]);

  useMessageSync(selectedChannelId);
  useChannelSync(selectedServerId);
  useMemberSync(selectedServerId);
  useUserStatus(selectedServerId);
  
  useEffect(() => {
    if (!socket || !isConnected) return;
    
    if (selectedServerId) {
      socket.emit(SOCKET_EVENTS_EMIT.JOIN_SERVER, { server_id: selectedServerId });
      return () => {
        socket.emit(SOCKET_EVENTS_EMIT.LEAVE_SERVER, { server_id: selectedServerId });
      };
    }
  }, [socket, isConnected, selectedServerId]);
  
  useEffect(() => {
    if (!socket || !isConnected) return;
    
    if (selectedChannelId) {
      socket.emit(SOCKET_EVENTS_EMIT.JOIN_CHANNEL, { channel_id: selectedChannelId });
      return () => {
        socket.emit(SOCKET_EVENTS_EMIT.LEAVE_CHANNEL, { channel_id: selectedChannelId });
      };
    }
  }, [socket, isConnected, selectedChannelId]);

  const selectedServer = serversQuery.data?.find(s => s.id === selectedServerId);
  const selectedChannel = channelsQuery.data?.find(s => s.id === selectedChannelId);
  const { isOwner, isAdmin } = useUserRole(membersQuery.data || []);

  const handleServerSelect = (serverId: string) => {
    if (serverId !== selectedServerId) {
      setSelectedChannelId(undefined);
      setSelectedServerId(serverId);
    }
  };

  const handleServerLeave = () => {
    setSelectedServerId(undefined);
    setSelectedChannelId(undefined);
  };

  const handleLogout = () => {
    useAuthStore.getState().logout();
    useUserStore.getState().clearUser();
    router.push('/');
  };

  return {
    servers: serversQuery.data || [],
    channels: channelsQuery.data || [],
    messages: messagesQuery.data || [],
    members: membersQuery.data || [],
    user: userQuery.data,
    selectedServer,
    selectedChannel,
    selectedServerId,
    selectedChannelId,
    isOwner,
    isAdmin,
    handleServerSelect,
    handleServerLeave,
    setSelectedChannelId,
    handleLogout,
  };
}
