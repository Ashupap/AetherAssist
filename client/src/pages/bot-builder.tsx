import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Sidebar from "@/components/sidebar";
import FlowBuilder from "@/components/flow-builder";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import type { Chatbot, ConversationFlow } from "@shared/schema";

export default function BotBuilder() {
  const [selectedChatbot, setSelectedChatbot] = useState<string | null>(null);
  const [newChatbotData, setNewChatbotData] = useState({
    name: '',
    description: '',
    personality: 'helpful and friendly',
    welcomeMessage: 'Hello! How can I help you today?',
  });
  
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: chatbots, isLoading } = useQuery<Chatbot[]>({
    queryKey: ['/api/chatbots'],
  });

  const { data: flows } = useQuery<ConversationFlow[]>({
    queryKey: ['/api/chatbots', selectedChatbot, 'flows'],
    enabled: !!selectedChatbot,
  });

  const createChatbotMutation = useMutation({
    mutationFn: async (data: typeof newChatbotData) => {
      await apiRequest('POST', '/api/chatbots', data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/chatbots'] });
      toast({
        title: "Success",
        description: "Chatbot created successfully",
      });
      setNewChatbotData({
        name: '',
        description: '',
        personality: 'helpful and friendly',
        welcomeMessage: 'Hello! How can I help you today?',
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to create chatbot",
        variant: "destructive",
      });
    },
  });

  const createFlowMutation = useMutation({
    mutationFn: async (data: { name: string; template: string; flowData: any }) => {
      await apiRequest('POST', '/api/conversation-flows', {
        chatbotId: selectedChatbot,
        ...data,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/chatbots', selectedChatbot, 'flows'] });
      toast({
        title: "Success",
        description: "Conversation flow created successfully",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to create conversation flow",
        variant: "destructive",
      });
    },
  });

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  const templates = [
    { id: 'faq', name: 'FAQ Template', icon: 'fas fa-question-circle', color: 'text-primary', description: 'Handle common questions' },
    { id: 'order_support', name: 'Order Support', icon: 'fas fa-shopping-cart', color: 'text-green-600', description: 'Track & manage orders' },
    { id: 'troubleshooting', name: 'Troubleshooting', icon: 'fas fa-tools', color: 'text-yellow-600', description: 'Technical support flow' },
    { id: 'appointment', name: 'Appointment', icon: 'fas fa-calendar', color: 'text-purple-600', description: 'Schedule meetings' },
  ];

  return (
    <div className="min-h-screen flex bg-background">
      <Sidebar />
      
      <main className="flex-1 overflow-auto">
        {/* Header */}
        <header className="bg-card border-b border-border px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-bold text-foreground">Bot Builder</h2>
              <p className="text-muted-foreground">Create and customize your chatbot conversation flows</p>
            </div>
            <div className="flex items-center space-x-4">
              <Select value={selectedChatbot || ''} onValueChange={setSelectedChatbot}>
                <SelectTrigger className="w-64" data-testid="select-chatbot">
                  <SelectValue placeholder="Select a chatbot" />
                </SelectTrigger>
                <SelectContent>
                  {chatbots?.map((bot: any) => (
                    <SelectItem key={bot.id} value={bot.id}>
                      {bot.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              
              <Dialog>
                <DialogTrigger asChild>
                  <Button data-testid="button-create-chatbot">
                    <i className="fas fa-plus mr-2"></i>
                    New Bot
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Create New Chatbot</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4">
                    <div>
                      <Label htmlFor="name">Bot Name</Label>
                      <Input
                        id="name"
                        value={newChatbotData.name}
                        onChange={(e) => setNewChatbotData(prev => ({ ...prev, name: e.target.value }))}
                        placeholder="Enter bot name"
                        data-testid="input-bot-name"
                      />
                    </div>
                    <div>
                      <Label htmlFor="description">Description</Label>
                      <Textarea
                        id="description"
                        value={newChatbotData.description}
                        onChange={(e) => setNewChatbotData(prev => ({ ...prev, description: e.target.value }))}
                        placeholder="Describe your bot's purpose"
                        data-testid="textarea-bot-description"
                      />
                    </div>
                    <div>
                      <Label htmlFor="personality">Personality</Label>
                      <Input
                        id="personality"
                        value={newChatbotData.personality}
                        onChange={(e) => setNewChatbotData(prev => ({ ...prev, personality: e.target.value }))}
                        placeholder="e.g., helpful and friendly"
                        data-testid="input-bot-personality"
                      />
                    </div>
                    <div>
                      <Label htmlFor="welcomeMessage">Welcome Message</Label>
                      <Textarea
                        id="welcomeMessage"
                        value={newChatbotData.welcomeMessage}
                        onChange={(e) => setNewChatbotData(prev => ({ ...prev, welcomeMessage: e.target.value }))}
                        placeholder="First message customers see"
                        data-testid="textarea-welcome-message"
                      />
                    </div>
                    <Button 
                      onClick={() => createChatbotMutation.mutate(newChatbotData)}
                      disabled={createChatbotMutation.isPending}
                      className="w-full"
                      data-testid="button-save-chatbot"
                    >
                      {createChatbotMutation.isPending ? 'Creating...' : 'Create Chatbot'}
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>
            </div>
          </div>
        </header>

        <div className="p-6 space-y-6">
          {!selectedChatbot ? (
            <Card>
              <CardContent className="pt-6">
                <div className="text-center text-muted-foreground py-8" data-testid="text-select-chatbot">
                  <i className="fas fa-robot text-4xl mb-4"></i>
                  <p className="text-lg mb-2">Select a chatbot to start building</p>
                  <p>Choose a chatbot from the dropdown above or create a new one</p>
                </div>
              </CardContent>
            </Card>
          ) : (
            <>
              {/* Templates Section */}
              <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                  <CardTitle>Conversation Flow Templates</CardTitle>
                  <Button 
                    onClick={() => createFlowMutation.mutate({
                      name: 'Custom Flow',
                      template: 'custom',
                      flowData: { nodes: [], edges: [] }
                    })}
                    data-testid="button-new-flow"
                  >
                    <i className="fas fa-plus mr-2"></i>
                    New Flow
                  </Button>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    {templates.map((template) => (
                      <div
                        key={template.id}
                        className="bg-muted rounded-lg p-4 cursor-pointer hover:bg-accent border-2 border-dashed border-border transition-colors"
                        onClick={() => createFlowMutation.mutate({
                          name: template.name,
                          template: template.id,
                          flowData: { template: template.id, nodes: [], edges: [] }
                        })}
                        data-testid={`template-${template.id}`}
                      >
                        <div className="text-center">
                          <i className={`${template.icon} ${template.color} text-2xl mb-2`}></i>
                          <p className="text-sm font-medium">{template.name}</p>
                          <p className="text-xs text-muted-foreground">{template.description}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              {/* Flow Builder */}
              <Card>
                <CardHeader>
                  <CardTitle>Flow Builder</CardTitle>
                </CardHeader>
                <CardContent>
                  <FlowBuilder flows={flows || []} chatbotId={selectedChatbot} />
                </CardContent>
              </Card>
            </>
          )}
        </div>
      </main>
    </div>
  );
}
