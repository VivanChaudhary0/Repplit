import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, ws } from "@shared/routes";
import { useEffect, useRef } from "react";
import type { InsertMessage, MessageWithSender } from "@shared/schema";
import { useToast } from "@/hooks/use-toast";

export function useMessages() {
  return useQuery({
    queryKey: [api.messages.list.path],
    queryFn: async () => {
      const res = await fetch(api.messages.list.path);
      if (!res.ok) throw new Error("Failed to fetch messages");
      return api.messages.list.responses[200].parse(await res.json());
    },
    refetchInterval: false, // We rely on WebSockets for updates
  });
}

export function useSendMessage() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (message: InsertMessage) => {
      const res = await fetch(api.messages.create.path, {
        method: api.messages.create.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(message),
      });

      if (!res.ok) throw new Error("Failed to send message");
      return api.messages.create.responses[201].parse(await res.json());
    },
    // We update the cache optimistically or wait for WS, but here we can invalidate to be safe
    // Ideally WS handles the "receive" part even for our own message if broadcasted back
    onSuccess: () => {
      // queryClient.invalidateQueries({ queryKey: [api.messages.list.path] });
    },
  });
}

export function useChatSocket() {
  const queryClient = useQueryClient();
  const socketRef = useRef<WebSocket | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const wsUrl = `${protocol}//${window.location.host}/ws`;
    
    socketRef.current = new WebSocket(wsUrl);

    socketRef.current.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        
        // Handle New Message
        if (data.type === 'newMessage') {
          const message = ws.broadcast.newMessage.parse(data.payload);
          
          queryClient.setQueryData<MessageWithSender[]>([api.messages.list.path], (old) => {
            if (!old) return [message];
            // Deduplicate just in case
            if (old.some(m => m.id === message.id)) return old;
            return [...old, message];
          });
        }
      } catch (error) {
        console.error("WebSocket message error:", error);
      }
    };

    socketRef.current.onerror = () => {
      console.error("WebSocket error");
      // Optional: toast error
    };

    return () => {
      if (socketRef.current) {
        socketRef.current.close();
      }
    };
  }, [queryClient, toast]);

  return socketRef.current;
}
