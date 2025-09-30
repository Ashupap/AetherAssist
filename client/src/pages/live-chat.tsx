import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import Sidebar from "@/components/sidebar";
import ChatWidget from "@/components/chat-widget";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import type { Chatbot, Conversation } from "@shared/schema";

export default function LiveChat() {
  const [selectedChatbot, setSelectedChatbot] = useState<string | null>(null);
  const [widgetSettings, setWidgetSettings] = useState({
    position: 'bottom-right',
    themeColor: '#3B82F6',
    welcomeMessage: 'Hello! How can I help you today?',
    showOnMobile: true,
    autoOpen: false,
  });

  const { data: chatbots, isLoading } = useQuery<Chatbot[]>({
    queryKey: ['/api/chatbots'],
  });

  const { data: conversations } = useQuery<Conversation[]>({
    queryKey: ['/api/conversations'],
    refetchInterval: 30000, // Refresh every 30 seconds
  });

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  const activeConversations = conversations?.filter((conv: any) => conv.status === 'active')?.length || 0;
  const selectedBot = chatbots?.find((bot: any) => bot.id === selectedChatbot);

  const generateEmbedCode = () => {
    if (!selectedChatbot) return '';
    return `<script>
  (function() {
    var chatWidget = document.createElement('div');
    chatWidget.id = 'chatbot-widget-${selectedChatbot}';
    chatWidget.style.cssText = 'position: fixed; ${widgetSettings.position.includes('bottom') ? 'bottom: 20px' : 'top: 20px'}; ${widgetSettings.position.includes('right') ? 'right: 20px' : 'left: 20px'}; z-index: 9999;';
    document.body.appendChild(chatWidget);
    
    var script = document.createElement('script');
    script.src = '${window.location.origin}/widget.js';
    script.setAttribute('data-chatbot-id', '${selectedChatbot}');
    script.setAttribute('data-theme-color', '${widgetSettings.themeColor}');
    script.setAttribute('data-welcome-message', '${widgetSettings.welcomeMessage}');
    document.head.appendChild(script);
  })();
</script>`;
  };

  return (
    <div className="min-h-screen flex bg-background">
      <Sidebar />
      
      <main className="flex-1 overflow-auto">
        {/* Header */}
        <header className="bg-card border-b border-border px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-bold text-foreground">Live Chat</h2>
              <p className="text-muted-foreground">Manage your chat widget and monitor live conversations</p>
            </div>
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-2">
                <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                <span className="text-sm text-green-600" data-testid="status-online">Online</span>
              </div>
              <Badge variant="secondary" data-testid="badge-active-chats">
                {activeConversations} Active Chats
              </Badge>
              <Select value={selectedChatbot || ''} onValueChange={setSelectedChatbot}>
                <SelectTrigger className="w-64" data-testid="select-widget-chatbot">
                  <SelectValue placeholder="Select chatbot for widget" />
                </SelectTrigger>
                <SelectContent>
                  {chatbots?.map((bot: any) => (
                    <SelectItem key={bot.id} value={bot.id}>
                      {bot.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </header>

        <div className="p-6 space-y-6">
          {!selectedChatbot ? (
            <Card>
              <CardContent className="pt-6">
                <div className="text-center text-muted-foreground py-8" data-testid="text-select-chatbot-widget">
                  <i className="fas fa-comments text-4xl mb-4"></i>
                  <p className="text-lg mb-2">Select a chatbot to configure the widget</p>
                  <p>Choose a chatbot from the dropdown above to get started</p>
                </div>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Widget Preview */}
              <div className="lg:col-span-2">
                <Card>
                  <CardHeader>
                    <CardTitle>Widget Preview</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="bg-gradient-to-br from-blue-50 to-purple-50 rounded-lg p-4 h-96 relative" data-testid="widget-preview-area">
                      <div className="h-full flex items-center justify-center text-muted-foreground">
                        <p>Your website content would appear here</p>
                      </div>
                      
                      {/* Chat widget positioned based on settings */}
                      <div 
                        className={`absolute ${
                          widgetSettings.position === 'bottom-right' ? 'bottom-4 right-4' :
                          widgetSettings.position === 'bottom-left' ? 'bottom-4 left-4' :
                          widgetSettings.position === 'bottom-center' ? 'bottom-4 left-1/2 transform -translate-x-1/2' :
                          'top-4 right-4'
                        }`}
                        data-testid="chat-widget-positioned"
                      >
                        <ChatWidget 
                          chatbot={selectedBot}
                          settings={widgetSettings}
                          isPreview={true}
                        />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Widget Settings */}
              <Card>
                <CardHeader>
                  <CardTitle>Widget Settings</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <Label htmlFor="position">Widget Position</Label>
                    <Select value={widgetSettings.position} onValueChange={(value) => setWidgetSettings(prev => ({ ...prev, position: value }))}>
                      <SelectTrigger data-testid="select-widget-position">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="bottom-right">Bottom Right</SelectItem>
                        <SelectItem value="bottom-left">Bottom Left</SelectItem>
                        <SelectItem value="bottom-center">Bottom Center</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  
                  <div>
                    <Label htmlFor="themeColor">Theme Color</Label>
                    <div className="flex items-center space-x-2">
                      <input 
                        type="color" 
                        value={widgetSettings.themeColor}
                        onChange={(e) => setWidgetSettings(prev => ({ ...prev, themeColor: e.target.value }))}
                        className="w-8 h-8 rounded border border-border"
                        data-testid="input-theme-color"
                      />
                      <Input 
                        value={widgetSettings.themeColor}
                        onChange={(e) => setWidgetSettings(prev => ({ ...prev, themeColor: e.target.value }))}
                        className="flex-1"
                        data-testid="input-theme-color-text"
                      />
                    </div>
                  </div>
                  
                  <div>
                    <Label htmlFor="welcomeMessage">Welcome Message</Label>
                    <Textarea 
                      value={widgetSettings.welcomeMessage}
                      onChange={(e) => setWidgetSettings(prev => ({ ...prev, welcomeMessage: e.target.value }))}
                      className="h-20"
                      data-testid="textarea-welcome-message"
                    />
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <Label htmlFor="showOnMobile">Show on mobile</Label>
                    <Switch 
                      checked={widgetSettings.showOnMobile}
                      onCheckedChange={(checked) => setWidgetSettings(prev => ({ ...prev, showOnMobile: checked }))}
                      data-testid="switch-show-mobile"
                    />
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <Label htmlFor="autoOpen">Auto-open on page load</Label>
                    <Switch 
                      checked={widgetSettings.autoOpen}
                      onCheckedChange={(checked) => setWidgetSettings(prev => ({ ...prev, autoOpen: checked }))}
                      data-testid="switch-auto-open"
                    />
                  </div>
                  
                  <div className="pt-4">
                    <Dialog>
                      <DialogTrigger asChild>
                        <Button className="w-full" data-testid="button-get-embed-code">
                          <i className="fas fa-code mr-2"></i>
                          Get Embed Code
                        </Button>
                      </DialogTrigger>
                      <DialogContent className="max-w-2xl">
                        <DialogHeader>
                          <DialogTitle>Embed Code</DialogTitle>
                        </DialogHeader>
                        <div className="space-y-4">
                          <p className="text-sm text-muted-foreground">
                            Copy and paste this code into your website's HTML, just before the closing &lt;/body&gt; tag.
                          </p>
                          <div className="relative">
                            <pre className="bg-muted p-4 rounded-lg text-sm overflow-x-auto" data-testid="embed-code-display">
                              <code>{generateEmbedCode()}</code>
                            </pre>
                            <Button 
                              size="sm" 
                              className="absolute top-2 right-2"
                              onClick={() => navigator.clipboard.writeText(generateEmbedCode())}
                              data-testid="button-copy-embed-code"
                            >
                              <i className="fas fa-copy"></i>
                            </Button>
                          </div>
                        </div>
                      </DialogContent>
                    </Dialog>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          {/* Live Conversations */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Live Conversations</CardTitle>
              <Badge variant="secondary" data-testid="badge-total-conversations">
                {conversations?.length || 0} Total
              </Badge>
            </CardHeader>
            <CardContent>
              {conversations?.length === 0 ? (
                <div className="text-center text-muted-foreground py-8" data-testid="text-no-conversations">
                  <i className="fas fa-comments text-4xl mb-4"></i>
                  <p className="text-lg mb-2">No conversations yet</p>
                  <p>Conversations will appear here when customers start chatting with your bot</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {conversations?.slice(0, 5).map((conversation: any) => (
                    <div key={conversation.id} className="flex items-center justify-between p-3 bg-muted rounded-lg" data-testid={`conversation-${conversation.id}`}>
                      <div className="flex items-center space-x-3">
                        <div className="w-8 h-8 bg-primary rounded-full flex items-center justify-center">
                          <i className="fas fa-user text-primary-foreground text-sm"></i>
                        </div>
                        <div>
                          <p className="text-sm font-medium text-foreground">
                            {conversation.customerName || 'Anonymous Customer'}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {conversation.customerEmail || 'No email provided'}
                          </p>
                          <div className="flex items-center space-x-2 mt-1">
                            <Badge 
                              variant={
                                conversation.status === 'active' ? 'default' :
                                conversation.status === 'resolved' ? 'secondary' : 'destructive'
                              }
                              className="text-xs"
                            >
                              {conversation.status}
                            </Badge>
                            <span className="text-xs text-muted-foreground">
                              {new Date(conversation.startedAt).toLocaleTimeString()}
                            </span>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Button variant="ghost" size="sm" data-testid={`button-view-conversation-${conversation.id}`}>
                          <i className="fas fa-eye"></i>
                        </Button>
                        <Button variant="ghost" size="sm" data-testid={`button-join-conversation-${conversation.id}`}>
                          <i className="fas fa-reply"></i>
                        </Button>
                      </div>
                    </div>
                  ))}
                  {(conversations?.length || 0) > 5 && (
                    <Button variant="ghost" className="w-full" data-testid="button-view-all-conversations">
                      View all {conversations?.length || 0} conversations
                    </Button>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
