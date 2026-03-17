'use client';

import { useEffect, useState, useCallback } from 'react';
import { useSocket } from '@/lib/socket/use-socket';
import { SOCKET_EVENTS_EMIT, SOCKET_EVENTS_LISTEN } from '@/lib/constants/socket-events';
import { useUserStore } from '@/lib/store/auth-store';

interface TypingUser {
  user_id: string;
  username: string;
}

export function useTypingIndicator(channelId?: string) {
  const { socket, isConnected } = useSocket();
  const [typingUsers, setTypingUsers] = useState<TypingUser[]>([]);
  const user = useUserStore((state) => state.user);

  const startTyping = useCallback(() => {
    if (socket && isConnected && channelId && user) {
      socket.emit(SOCKET_EVENTS_EMIT.TYPING_START, { channel_id: channelId, user_id: user.id });
    }
  }, [socket, isConnected, channelId, user]);

  const stopTyping = useCallback(() => {
    if (socket && isConnected && channelId && user) {
      socket.emit(SOCKET_EVENTS_EMIT.TYPING_STOP, { channel_id: channelId, user_id: user.id });
    }
  }, [socket, isConnected, channelId, user]);

  useEffect(() => {
    if (!socket || !isConnected || !channelId || !user) return;

    const handleUserTyping = (data: { channel_id: string; user_id: string; username: string }) => {
      if (data.channel_id === channelId && data.user_id !== user.id) {
        setTypingUsers((prev) => {
          if (prev.some((u) => u.user_id === data.user_id)) return prev;
          return [...prev, { user_id: data.user_id, username: data.username }];
        });
      }
    };

    const handleUserStopTyping = (data: { channel_id: string; user_id: string }) => {
      if (data.channel_id === channelId) {
        setTypingUsers((prev) => prev.filter((u) => u.user_id !== data.user_id));
      }
    };

    socket.on(SOCKET_EVENTS_LISTEN.USER_TYPING, handleUserTyping);
    socket.on(SOCKET_EVENTS_LISTEN.USER_STOP_TYPING, handleUserStopTyping);

    return () => {
      socket.off(SOCKET_EVENTS_LISTEN.USER_TYPING, handleUserTyping);
      socket.off(SOCKET_EVENTS_LISTEN.USER_STOP_TYPING, handleUserStopTyping);
    };
  }, [socket, isConnected, channelId, user]);

  return { typingUsers, startTyping, stopTyping };
}
