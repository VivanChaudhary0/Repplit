import { useEffect, useRef, useState } from "react";
import { useLocation } from "wouter";
import { useUser } from "@/hooks/use-auth";
import { useMessages, useSendMessage, useChatSocket } from "@/hooks/use-messages";
import { Layout } from "@/components/layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Send, Loader2, User as UserIcon } from "lucide-react";
import { format } from "date-fns";
import { AnimatePresence, motion } from "framer-motion";

export default function ChatPage() {
  const [, setLocation] = useLocation();
  const { user, isLoading: isUserLoading } = useUser();
  const { data: messages, isLoading: isMessagesLoading } = useMessages();
  const sendMessageMutation = useSendMessage();
  const [inputValue, setInputValue] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);
  
  // Initialize socket connection
  useChatSocket();

  // Redirect if not logged in
  useEffect(() => {
    if (!isUserLoading && !user) {
      setLocation("/auth");
    }
  }, [user, isUserLoading, setLocation]);

  // Auto-scroll to bottom
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputValue.trim() || !user) return;

    sendMessageMutation.mutate(
      { content: inputValue },
      {
        onSuccess: () => setInputValue(""),
      }
    );
  };

  if (isUserLoading || !user) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-background">
        <Loader2 className="w-10 h-10 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <Layout>
      <div className="flex flex-col h-full bg-card md:rounded-2xl md:shadow-sm md:border md:border-border/50 overflow-hidden">
        {/* Chat Area */}
        <div 
          ref={scrollRef}
          className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50/50 dark:bg-zinc-900/50"
        >
          {isMessagesLoading ? (
            <div className="flex flex-col items-center justify-center h-full space-y-4">
              <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
              <p className="text-muted-foreground text-sm">Loading conversations...</p>
            </div>
          ) : messages?.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center space-y-4 p-8">
              <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center">
                <Send className="w-8 h-8 text-primary/60 ml-1" />
              </div>
              <div>
                <h3 className="text-lg font-semibold">No messages yet</h3>
                <p className="text-muted-foreground max-w-sm mt-1">
                  Be the first to say hello! Your messages are encrypted and secure.
                </p>
              </div>
            </div>
          ) : (
            <div className="flex flex-col justify-end min-h-full space-y-6">
              {messages?.map((msg, index) => {
                const isMe = msg.senderId === user.id;
                const showHeader = index === 0 || messages[index - 1].senderId !== msg.senderId;
                
                return (
                  <motion.div
                    key={msg.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3 }}
                    className={`flex ${isMe ? "justify-end" : "justify-start"}`}
                  >
                    <div className={`flex flex-col max-w-[85%] md:max-w-[70%] ${isMe ? "items-end" : "items-start"}`}>
                      {showHeader && !isMe && (
                        <div className="flex items-center space-x-2 mb-1 pl-1">
                          <div className="w-5 h-5 rounded-full bg-indigo-100 dark:bg-indigo-900 flex items-center justify-center">
                            <UserIcon className="w-3 h-3 text-indigo-600 dark:text-indigo-300" />
                          </div>
                          <span className="text-xs font-medium text-muted-foreground">
                            {msg.sender.displayName || msg.sender.username}
                          </span>
                        </div>
                      )}
                      
                      <div
                        className={`
                          relative px-4 py-3 rounded-2xl text-[15px] leading-relaxed shadow-sm
                          ${isMe 
                            ? "bg-primary text-primary-foreground rounded-tr-sm" 
                            : "bg-white dark:bg-zinc-800 border border-border/50 text-foreground rounded-tl-sm"
                          }
                        `}
                      >
                        {msg.content}
                      </div>
                      <span className="text-[10px] text-muted-foreground/60 mt-1 px-1">
                        {format(new Date(msg.createdAt!), "h:mm a")}
                      </span>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}
        </div>

        {/* Input Area */}
        <div className="p-4 bg-background border-t border-border/50">
          <form onSubmit={handleSend} className="flex items-center gap-3 max-w-4xl mx-auto">
            <div className="relative flex-1">
              <Input
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                placeholder="Type a message..."
                className="w-full pl-4 pr-12 py-6 rounded-full bg-secondary/30 border-transparent focus:border-primary/20 focus:bg-background transition-all shadow-inner"
                disabled={sendMessageMutation.isPending}
              />
            </div>
            
            <Button 
              type="submit" 
              size="icon" 
              className={`
                h-12 w-12 rounded-full shrink-0 transition-all duration-200 shadow-md
                ${inputValue.trim() ? 'bg-primary translate-y-0 opacity-100' : 'bg-muted text-muted-foreground translate-y-1 opacity-80 cursor-not-allowed'}
              `}
              disabled={!inputValue.trim() || sendMessageMutation.isPending}
            >
              {sendMessageMutation.isPending ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <Send className="w-5 h-5 ml-0.5" />
              )}
            </Button>
          </form>
        </div>
      </div>
    </Layout>
  );
}
