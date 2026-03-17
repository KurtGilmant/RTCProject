'use client';

import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useSocket } from '@/lib/socket/use-socket';
import { useRouter } from 'next/navigation';
import { SOCKET_EVENTS_LISTEN } from '@/lib/constants/socket-events';
import { Channel, Member, Message } from '@/types';
import {useUserStore} from "@/lib/store/auth-store";

export function useMemberSync(serverId?: string) {
  const { socket, isConnected } = useSocket();
  const queryClient = useQueryClient();
  const router = useRouter();
  const user = useUserStore.getState().user

  useEffect(() => {
    if (!socket || !isConnected || !serverId) return;

    const injectSystemMessage = (channelId: string, type: 'joined' | 'kicked' | 'banned', username: string) => {
      const systemMsg: Message = {
        id: `system-${Date.now()}-${type}`,
        author_id: 'system',
        channel_id: channelId,
        content: `__system__:${type}:${username}`,
        author_username: 'system',
        author_avatar_url: '',
        edited: false,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      queryClient.setQueryData<Message[]>(
        ['messages', channelId],
        (old = []) => [...old, systemMsg]
      );
    };

    const getFirstChannelId = (sid: string): string | undefined => {
      const channels = queryClient.getQueryData<Channel[]>(['channels', sid]);
      return channels?.[0]?.id;
    };

    const handleMemberJoined = (data: { server_id: string; user: Member }) => {
      if (data.server_id === serverId) {
        queryClient.setQueryData<Member[]>(
          ['members', serverId],
          (old = []) => [...old, data.user]
        );
        const firstChannelId = getFirstChannelId(serverId);
        if (firstChannelId) {
          injectSystemMessage(firstChannelId, 'joined', data.user.username);
        }
      }
    };

    const handleMemberLeft = (data: { server_id: string; user_id: string }) => {
      if (data.server_id === serverId) {
        queryClient.setQueryData<Member[]>(
          ['members', serverId],
          (old = []) => old.filter((m) => m.user_id !== data.user_id)
        );
      }
    };
      const handleMemberKicked = (data: { server_id: string; member_id: string }) => {
          if (data.server_id === serverId) {
              if (data.member_id === user?.id) {
                  queryClient.invalidateQueries({ queryKey: ['servers'] });
                  queryClient.invalidateQueries({ queryKey: ['members', serverId] });
                  queryClient.invalidateQueries({ queryKey: ['channels', serverId] });
              } else {
                  const members = queryClient.getQueryData<Member[]>(['members', serverId]);
                  const kickedMember = members?.find((m: Member) => m.user_id === data.member_id);
                  queryClient.setQueryData<Member[]>(
                      ['members', serverId],
                      (old = []) => old.filter((m) => m.user_id !== data.member_id)
                  );
                  const firstChannelId = getFirstChannelId(serverId);
                  if (firstChannelId && kickedMember) {
                      injectSystemMessage(firstChannelId, 'kicked', kickedMember.username);
                  }
              }
          }
      };

      const handleMemberBanned = (data: { server_id: string; member_id: string }) => {
          if (data.server_id === serverId) {
              if (data.member_id === user?.id) {
                  queryClient.invalidateQueries({ queryKey: ['servers'] });
                  queryClient.invalidateQueries({ queryKey: ['members', serverId] });
                  queryClient.invalidateQueries({ queryKey: ['channels', serverId] });
              } else {
                  const members = queryClient.getQueryData<Member[]>(['members', serverId]);
                  const bannedMember = members?.find((m: Member) => m.user_id === data.member_id);
                  queryClient.setQueryData<Member[]>(
                      ['members', serverId],
                      (old = []) => old.filter((m) => m.user_id !== data.member_id)
                  );
                  const firstChannelId = getFirstChannelId(serverId);
                  if (firstChannelId && bannedMember) {
                      injectSystemMessage(firstChannelId, 'banned', bannedMember.username);
                  }
              }
          }
      };

    const handleUserStatusChanged = (data: { server_id: string; user_id: string; status: string }) => {
      if (data.server_id === serverId) {
        queryClient.setQueryData<Member[]>(
          ['members', serverId],
          (old = []) => old.map((m) => 
            m.user_id === data.user_id ? { ...m, status: data.status as any } : m
          )
        );
      }
    };

    const handleMemberRoleChanged = (data: { server_id: string; user_id: string; role: string }) => {
      if (data.server_id === serverId) {
        queryClient.setQueryData<Member[]>(
          ['members', serverId],
          (old = []) => old.map((m) => 
            m.user_id === data.user_id ? { ...m, role: data.role as any } : m
          )
        );
      }
    };

    socket.on(SOCKET_EVENTS_LISTEN.MEMBER_JOINED, handleMemberJoined);
    socket.on(SOCKET_EVENTS_LISTEN.MEMBER_LEFT, handleMemberLeft);
      socket.on(SOCKET_EVENTS_LISTEN.MEMBER_KICKED, handleMemberKicked);
      socket.on(SOCKET_EVENTS_LISTEN.MEMBER_BANNED, handleMemberBanned);
    socket.on(SOCKET_EVENTS_LISTEN.MEMBER_ROLE_CHANGED, handleMemberRoleChanged);
    socket.on(SOCKET_EVENTS_LISTEN.USER_STATUS_CHANGED, handleUserStatusChanged);

    return () => {
      socket.off(SOCKET_EVENTS_LISTEN.MEMBER_JOINED, handleMemberJoined);
      socket.off(SOCKET_EVENTS_LISTEN.MEMBER_LEFT, handleMemberLeft);
        socket.off(SOCKET_EVENTS_LISTEN.MEMBER_KICKED, handleMemberKicked);
        socket.off(SOCKET_EVENTS_LISTEN.MEMBER_BANNED, handleMemberBanned);
      socket.off(SOCKET_EVENTS_LISTEN.MEMBER_ROLE_CHANGED, handleMemberRoleChanged);
      socket.off(SOCKET_EVENTS_LISTEN.USER_STATUS_CHANGED, handleUserStatusChanged);
    };
  }, [socket, isConnected, serverId, queryClient]);
}
