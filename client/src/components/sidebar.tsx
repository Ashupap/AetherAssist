import { Link, useLocation } from "wouter";
import { useAuth } from "@/hooks/useAuth";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { users } from "@shared/schema";

type User = typeof users.$inferSelect;

export default function Sidebar() {
  const [location, setLocation] = useLocation();
  const { user } = useAuth();
  const typedUser = user as User | undefined;

  const handleLogout = async () => {
    try {
      await apiRequest("POST", "/api/auth/logout");
      queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
      setLocation("/login");
    } catch (error) {
      console.error("Logout failed:", error);
      // Still clear query cache and redirect even if server logout fails
      queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
      setLocation("/login");
    }
  };

  const menuItems = [
    { path: "/", icon: "fas fa-tachometer-alt", label: "Dashboard" },
    { path: "/bot-builder", icon: "fas fa-cogs", label: "Bot Builder" },
    { path: "/knowledge-base", icon: "fas fa-book", label: "Knowledge Base" },
    { path: "/live-chat", icon: "fas fa-comments", label: "Live Chat" },
    { path: "/analytics", icon: "fas fa-chart-bar", label: "Analytics" },
    { path: "/escalations", icon: "fas fa-exclamation-triangle", label: "Escalations" },
    { path: "/conversation-history", icon: "fas fa-history", label: "Conversation History" },
    { path: "/teams", icon: "fas fa-users", label: "Teams" },
    { path: "/settings", icon: "fas fa-cog", label: "Settings" },
  ];

  return (
    <aside className="w-64 bg-card border-r border-border hidden lg:block flex flex-col h-screen">
      <div className="p-6 border-b border-border">
        <div className="flex items-center space-x-3">
          <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
            <i className="fas fa-robot text-primary-foreground text-lg"></i>
          </div>
          <h1 className="text-xl font-bold text-foreground">ChatBot Pro</h1>
        </div>
      </div>
      
      <nav className="p-4 space-y-2 flex-1 overflow-y-auto">
        {menuItems.map((item) => (
          <Link 
            key={item.path} 
            href={item.path}
            className={`flex items-center space-x-3 px-3 py-2 rounded-md transition-colors ${
              location === item.path 
                ? "bg-primary text-primary-foreground" 
                : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
            }`}
            data-testid={`nav-${item.label.toLowerCase().replace(/\s+/g, '-')}`}
          >
            <i className={`${item.icon} w-5`}></i>
            <span>{item.label}</span>
          </Link>
        ))}
      </nav>
      
      <div className="p-4 border-t border-border">
        <div className="bg-muted rounded-lg p-3">
          <div className="flex items-center space-x-3 mb-3">
            <img 
              src={typedUser?.profileImageUrl || "https://images.unsplash.com/photo-1494790108755-2616b612b786?w=40&h=40&fit=crop&crop=face"}
              alt="User avatar" 
              className="w-10 h-10 rounded-full object-cover"
            />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate" data-testid="user-name">
                {typedUser?.firstName ? `${typedUser.firstName} ${typedUser.lastName || ''}`.trim() : typedUser?.email || 'User'}
              </p>
              <p className="text-xs text-muted-foreground truncate" data-testid="user-email">
                {typedUser?.email || 'user@example.com'}
              </p>
            </div>
          </div>
          <button 
            onClick={handleLogout}
            className="w-full px-3 py-2 text-sm font-medium text-white bg-red-600 hover:bg-red-700 rounded-md transition-colors"
            data-testid="button-logout"
          >
            Sign Out
          </button>
        </div>
      </div>
    </aside>
  );
}
