import { Link, useLocation } from "wouter";
import { useAuth } from "@/hooks/useAuth";

export default function Sidebar() {
  const [location] = useLocation();
  const { user } = useAuth();

  const menuItems = [
    { path: "/", icon: "fas fa-tachometer-alt", label: "Dashboard" },
    { path: "/bot-builder", icon: "fas fa-cogs", label: "Bot Builder" },
    { path: "/knowledge-base", icon: "fas fa-book", label: "Knowledge Base" },
    { path: "/live-chat", icon: "fas fa-comments", label: "Live Chat" },
    { path: "/analytics", icon: "fas fa-chart-bar", label: "Analytics" },
    { path: "/escalations", icon: "fas fa-exclamation-triangle", label: "Escalations" },
    { path: "/conversation-history", icon: "fas fa-history", label: "Conversation History" },
    { path: "/settings", icon: "fas fa-cog", label: "Settings" },
  ];

  return (
    <aside className="w-64 bg-card border-r border-border hidden lg:block">
      <div className="p-6 border-b border-border">
        <div className="flex items-center space-x-3">
          <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
            <i className="fas fa-robot text-primary-foreground text-lg"></i>
          </div>
          <h1 className="text-xl font-bold text-foreground">ChatBot Pro</h1>
        </div>
      </div>
      
      <nav className="p-4 space-y-2">
        {menuItems.map((item) => (
          <Link key={item.path} href={item.path}>
            <a 
              className={`flex items-center space-x-3 px-3 py-2 rounded-md transition-colors ${
                location === item.path 
                  ? "bg-primary text-primary-foreground" 
                  : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
              }`}
              data-testid={`nav-${item.label.toLowerCase().replace(/\s+/g, '-')}`}
            >
              <i className={`${item.icon} w-5`}></i>
              <span>{item.label}</span>
            </a>
          </Link>
        ))}
      </nav>
      
      <div className="absolute bottom-4 left-4 right-4">
        <div className="bg-muted rounded-lg p-4">
          <div className="flex items-center space-x-3">
            <img 
              src={user?.profileImageUrl || "https://images.unsplash.com/photo-1494790108755-2616b612b786?w=40&h=40&fit=crop&crop=face"}
              alt="User avatar" 
              className="w-10 h-10 rounded-full object-cover"
            />
            <div>
              <p className="text-sm font-medium" data-testid="user-name">
                {user?.firstName ? `${user.firstName} ${user.lastName || ''}`.trim() : user?.email || 'User'}
              </p>
              <p className="text-xs text-muted-foreground" data-testid="user-email">
                {user?.email || 'user@example.com'}
              </p>
            </div>
          </div>
          <button 
            onClick={() => window.location.href = '/api/logout'}
            className="w-full mt-3 text-xs text-muted-foreground hover:text-foreground transition-colors"
            data-testid="button-logout"
          >
            Sign Out
          </button>
        </div>
      </div>
    </aside>
  );
}
