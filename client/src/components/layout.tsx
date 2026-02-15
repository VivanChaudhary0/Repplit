import { useUser, useLogout } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { LogOut, MessageSquare } from "lucide-react";
import { Link } from "wouter";

export function Layout({ children }: { children: React.ReactNode }) {
  const { user } = useUser();
  const logoutMutation = useLogout();

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container flex h-16 items-center justify-between px-4 max-w-5xl mx-auto">
          <Link href="/" className="flex items-center gap-2 font-bold text-xl text-primary hover:opacity-80 transition-opacity">
            <div className="bg-primary/10 p-2 rounded-lg">
              <MessageSquare className="h-5 w-5 text-primary" />
            </div>
            <span>ChatApp</span>
          </Link>

          {user && (
            <div className="flex items-center gap-4">
              <span className="hidden md:inline-block text-sm text-muted-foreground font-medium">
                {user.displayName || user.username}
              </span>
              <Button 
                variant="ghost" 
                size="icon" 
                onClick={() => logoutMutation.mutate()}
                title="Log out"
                className="text-muted-foreground hover:text-destructive transition-colors"
              >
                <LogOut className="h-5 w-5" />
              </Button>
            </div>
          )}
        </div>
      </header>

      <main className="flex-1 container max-w-5xl mx-auto px-0 md:px-4 py-0 md:py-6 h-[calc(100vh-4rem)]">
        {children}
      </main>
    </div>
  );
}
