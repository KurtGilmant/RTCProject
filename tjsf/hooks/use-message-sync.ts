'use client';

import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useSocket } from '@/lib/socket/use-socket';
import { SOCKET_EVENTS_LISTEN } from '@/lib/constants/socket-events';
import { Message } from '@/types';

export function useMessageSync(channelId?: string) {
  const { socket, isConnected } = useSocket();
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!socket || !isConnected || !channelId) return;

    const handleNewMessage = (message: Message) => {
      if (message.channel_id === channelId) {
        queryClient.setQueryData<Message[]>(
          ['messages', channelId],
          (old = []) => [...old, message]
        );
      }
    };

    const handleMessageDeleted = (data: { message_id: string; channel_id: string }) => {
      if (data.channel_id === channelId) {
        queryClient.setQueryData<Message[]>(
          ['messages', channelId],
          (old = []) => old.filter((msg) => msg.id !== data.message_id)
        );
      }
    };

      const handleMessageEdited = (message: Message) => {
          if (message.channel_id === channelId) {
              queryClient.setQueryData<Message[]>(
                  ['messages', channelId],
                  (old = []) => old.map((m) => (m.id === message.id ? message : m))
              );
          }
      };

    socket.on(SOCKET_EVENTS_LISTEN.NEW_MESSAGE, handleNewMessage);
    socket.on(SOCKET_EVENTS_LISTEN.MESSAGE_DELETED, handleMessageDeleted);
      socket.on(SOCKET_EVENTS_LISTEN.MESSAGE_EDITED, handleMessageEdited);

    return () => {
      socket.off(SOCKET_EVENTS_LISTEN.NEW_MESSAGE, handleNewMessage);
      socket.off(SOCKET_EVENTS_LISTEN.MESSAGE_DELETED, handleMessageDeleted);
        socket.off(SOCKET_EVENTS_LISTEN.MESSAGE_EDITED, handleMessageEdited);
    };
  }, [socket, isConnected, channelId, queryClient]);
}
