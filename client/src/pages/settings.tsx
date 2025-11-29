import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Sidebar from "@/components/sidebar";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useAuth } from "@/hooks/useAuth";
import { Bot, Loader2, CheckCircle, XCircle, Key, AlertTriangle } from "lucide-react";

interface AIProvider {
  id: string;
  name: string;
  models: string[];
  default: string;
}

interface AISettings {
  id: string;
  userId: string;
  defaultProvider: string;
  defaultModel: string;
  fallbackProvider: string | null;
  fallbackModel: string | null;
  openaiEnabled: boolean;
  openaiApiKey: string | null;
  claudeEnabled: boolean;
  claudeApiKey: string | null;
  geminiEnabled: boolean;
  geminiApiKey: string | null;
}

export default function Settings() {
  const { user } = useAuth();
  const { toast } = useToast();

  const [generalSettings, setGeneralSettings] = useState({
    companyName: 'My Company',
    supportEmail: 'support@company.com',
    timezone: 'UTC',
    language: 'en',
  });

  const [notificationSettings, setNotificationSettings] = useState({
    emailNotifications: true,
    escalationAlerts: true,
    dailyReports: false,
    weeklyReports: true,
    newConversations: true,
    systemUpdates: false,
  });

  const [apiSettings, setApiSettings] = useState({
    webhookUrl: '',
    apiKey: '••••••••••••••••',
    rateLimit: 1000,
    enableWebhooks: false,
  });

  const [aiSettings, setAiSettings] = useState<AISettings>({
    id: '',
    userId: '',
    defaultProvider: 'openai',
    defaultModel: 'gpt-5',
    fallbackProvider: null,
    fallbackModel: null,
    openaiEnabled: true,
    openaiApiKey: null,
    claudeEnabled: false,
    claudeApiKey: null,
    geminiEnabled: false,
    geminiApiKey: null,
  });

  const [newApiKeys, setNewApiKeys] = useState({
    openai: '',
    claude: '',
    gemini: '',
  });

  const { data: providers = [] } = useQuery<AIProvider[]>({
    queryKey: ['/api/ai/providers'],
    select: (data: any) => data.providers || [],
  });

  const { data: existingSettings, isLoading: settingsLoading } = useQuery<AISettings>({
    queryKey: ['/api/ai/settings'],
  });

  useEffect(() => {
    if (existingSettings) {
      setAiSettings(existingSettings);
    }
  }, [existingSettings]);

  const updateAiSettingsMutation = useMutation({
    mutationFn: async (data: Partial<AISettings> & { openaiApiKey?: string; claudeApiKey?: string; geminiApiKey?: string }) => {
      await apiRequest('PUT', '/api/ai/settings', data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/ai/settings'] });
      toast({
        title: "Success",
        description: "AI settings updated successfully",
      });
      setNewApiKeys({ openai: '', claude: '', gemini: '' });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to update AI settings",
        variant: "destructive",
      });
    },
  });

  const getModelsForProvider = (providerId: string) => {
    const provider = providers.find(p => p.id === providerId);
    return provider?.models || [];
  };

  const updateSettingsMutation = useMutation({
    mutationFn: async (data: any) => {
      await apiRequest('PUT', '/api/settings', data);
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Settings updated successfully",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to update settings",
        variant: "destructive",
      });
    },
  });

  const generateApiKeyMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest('POST', '/api/settings/generate-api-key');
      return response.json();
    },
    onSuccess: (data) => {
      setApiSettings(prev => ({ ...prev, apiKey: data.apiKey }));
      toast({
        title: "New API Key Generated",
        description: "Please save this key as it won't be shown again",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to generate API key",
        variant: "destructive",
      });
    },
  });

  return (
    <div className="min-h-screen flex bg-background">
      <Sidebar />
      
      <main className="flex-1 overflow-auto">
        {/* Header */}
        <header className="bg-card border-b border-border px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-bold text-foreground">Settings</h2>
              <p className="text-muted-foreground">Manage your account and application preferences</p>
            </div>
          </div>
        </header>

        <div className="p-6">
          <Tabs defaultValue="general" className="space-y-6">
            <TabsList className="grid w-full grid-cols-6">
              <TabsTrigger value="general" data-testid="tab-general">General</TabsTrigger>
              <TabsTrigger value="ai" data-testid="tab-ai">AI & Models</TabsTrigger>
              <TabsTrigger value="notifications" data-testid="tab-notifications">Notifications</TabsTrigger>
              <TabsTrigger value="api" data-testid="tab-api">API & Integrations</TabsTrigger>
              <TabsTrigger value="billing" data-testid="tab-billing">Billing</TabsTrigger>
              <TabsTrigger value="security" data-testid="tab-security">Security</TabsTrigger>
            </TabsList>

            {/* General Settings */}
            <TabsContent value="general" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Profile Information</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="firstName">First Name</Label>
                      <Input 
                        id="firstName" 
                        value={user?.firstName || ''} 
                        readOnly
                        className="bg-muted"
                        data-testid="input-first-name"
                      />
                    </div>
                    <div>
                      <Label htmlFor="lastName">Last Name</Label>
                      <Input 
                        id="lastName" 
                        value={user?.lastName || ''} 
                        readOnly
                        className="bg-muted"
                        data-testid="input-last-name"
                      />
                    </div>
                  </div>
                  <div>
                    <Label htmlFor="email">Email</Label>
                    <Input 
                      id="email" 
                      value={user?.email || ''} 
                      readOnly
                      className="bg-muted"
                      data-testid="input-email"
                    />
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Company Settings</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <Label htmlFor="companyName">Company Name</Label>
                    <Input
                      id="companyName"
                      value={generalSettings.companyName}
                      onChange={(e) => setGeneralSettings(prev => ({ ...prev, companyName: e.target.value }))}
                      data-testid="input-company-name"
                    />
                  </div>
                  <div>
                    <Label htmlFor="supportEmail">Support Email</Label>
                    <Input
                      id="supportEmail"
                      type="email"
                      value={generalSettings.supportEmail}
                      onChange={(e) => setGeneralSettings(prev => ({ ...prev, supportEmail: e.target.value }))}
                      data-testid="input-support-email"
                    />
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="timezone">Timezone</Label>
                      <Input
                        id="timezone"
                        value={generalSettings.timezone}
                        onChange={(e) => setGeneralSettings(prev => ({ ...prev, timezone: e.target.value }))}
                        data-testid="input-timezone"
                      />
                    </div>
                    <div>
                      <Label htmlFor="language">Language</Label>
                      <Input
                        id="language"
                        value={generalSettings.language}
                        onChange={(e) => setGeneralSettings(prev => ({ ...prev, language: e.target.value }))}
                        data-testid="input-language"
                      />
                    </div>
                  </div>
                  <Button 
                    onClick={() => updateSettingsMutation.mutate(generalSettings)}
                    data-testid="button-save-general"
                  >
                    Save Changes
                  </Button>
                </CardContent>
              </Card>
            </TabsContent>

            {/* AI & Models Settings */}
            <TabsContent value="ai" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Bot className="h-5 w-5" />
                    AI Provider Configuration
                  </CardTitle>
                  <CardDescription>
                    Configure AI providers for your chatbots. Enable multiple providers for redundancy and choose default models.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  {settingsLoading ? (
                    <div className="flex items-center justify-center py-8">
                      <Loader2 className="h-6 w-6 animate-spin" />
                    </div>
                  ) : (
                    <>
                      {/* Default Provider Selection */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <Label htmlFor="defaultProvider">Default AI Provider</Label>
                          <Select
                            value={aiSettings.defaultProvider}
                            onValueChange={(value) => setAiSettings(prev => ({ ...prev, defaultProvider: value }))}
                          >
                            <SelectTrigger data-testid="select-default-provider">
                              <SelectValue placeholder="Select provider" />
                            </SelectTrigger>
                            <SelectContent>
                              {providers.map((provider) => (
                                <SelectItem key={provider.id} value={provider.id}>
                                  {provider.name}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                        <div>
                          <Label htmlFor="defaultModel">Default Model</Label>
                          <Select
                            value={aiSettings.defaultModel}
                            onValueChange={(value) => setAiSettings(prev => ({ ...prev, defaultModel: value }))}
                          >
                            <SelectTrigger data-testid="select-default-model">
                              <SelectValue placeholder="Select model" />
                            </SelectTrigger>
                            <SelectContent>
                              {getModelsForProvider(aiSettings.defaultProvider).map((model) => (
                                <SelectItem key={model} value={model}>
                                  {model}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      </div>

                      {/* Fallback Provider Selection */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <Label htmlFor="fallbackProvider">Fallback Provider (Optional)</Label>
                          <Select
                            value={aiSettings.fallbackProvider || 'none'}
                            onValueChange={(value) => setAiSettings(prev => ({ 
                              ...prev, 
                              fallbackProvider: value === 'none' ? null : value 
                            }))}
                          >
                            <SelectTrigger data-testid="select-fallback-provider">
                              <SelectValue placeholder="Select fallback" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="none">None</SelectItem>
                              {providers.filter(p => p.id !== aiSettings.defaultProvider).map((provider) => (
                                <SelectItem key={provider.id} value={provider.id}>
                                  {provider.name}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <p className="text-sm text-muted-foreground mt-1">
                            Used when the primary provider fails
                          </p>
                        </div>
                        {aiSettings.fallbackProvider && (
                          <div>
                            <Label htmlFor="fallbackModel">Fallback Model</Label>
                            <Select
                              value={aiSettings.fallbackModel || ''}
                              onValueChange={(value) => setAiSettings(prev => ({ ...prev, fallbackModel: value }))}
                            >
                              <SelectTrigger data-testid="select-fallback-model">
                                <SelectValue placeholder="Select model" />
                              </SelectTrigger>
                              <SelectContent>
                                {getModelsForProvider(aiSettings.fallbackProvider).map((model) => (
                                  <SelectItem key={model} value={model}>
                                    {model}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                        )}
                      </div>
                    </>
                  )}
                </CardContent>
              </Card>

              {/* Provider API Keys */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Key className="h-5 w-5" />
                    Provider API Keys
                  </CardTitle>
                  <CardDescription>
                    Configure API keys for each AI provider. Keys are stored securely and encrypted.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  {/* OpenAI */}
                  <div className="border rounded-lg p-4 space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 bg-green-100 dark:bg-green-900 rounded-lg flex items-center justify-center">
                          <span className="text-green-600 dark:text-green-400 font-bold">O</span>
                        </div>
                        <div>
                          <h4 className="font-medium">OpenAI</h4>
                          <p className="text-sm text-muted-foreground">GPT-5, GPT-4.1, and more</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        {aiSettings.openaiApiKey ? (
                          <span className="text-sm text-green-600 flex items-center gap-1">
                            <CheckCircle className="h-4 w-4" /> Configured
                          </span>
                        ) : (
                          <span className="text-sm text-yellow-600 flex items-center gap-1">
                            <AlertTriangle className="h-4 w-4" /> Using Default
                          </span>
                        )}
                        <Switch
                          checked={aiSettings.openaiEnabled}
                          onCheckedChange={(checked) => setAiSettings(prev => ({ ...prev, openaiEnabled: checked }))}
                          data-testid="switch-openai-enabled"
                        />
                      </div>
                    </div>
                    {aiSettings.openaiEnabled && (
                      <div>
                        <Label htmlFor="openaiApiKey">API Key (Optional - Uses platform key if not set)</Label>
                        <Input
                          id="openaiApiKey"
                          type="password"
                          placeholder="sk-..."
                          value={newApiKeys.openai}
                          onChange={(e) => setNewApiKeys(prev => ({ ...prev, openai: e.target.value }))}
                          data-testid="input-openai-api-key"
                        />
                      </div>
                    )}
                  </div>

                  {/* Google Gemini */}
                  <div className="border rounded-lg p-4 space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 bg-blue-100 dark:bg-blue-900 rounded-lg flex items-center justify-center">
                          <span className="text-blue-600 dark:text-blue-400 font-bold">G</span>
                        </div>
                        <div>
                          <h4 className="font-medium">Google Gemini</h4>
                          <p className="text-sm text-muted-foreground">Gemini 2.5 Pro, Flash, and more</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        {aiSettings.geminiApiKey ? (
                          <span className="text-sm text-green-600 flex items-center gap-1">
                            <CheckCircle className="h-4 w-4" /> Configured
                          </span>
                        ) : !aiSettings.geminiEnabled ? null : (
                          <span className="text-sm text-red-600 flex items-center gap-1">
                            <XCircle className="h-4 w-4" /> Key Required
                          </span>
                        )}
                        <Switch
                          checked={aiSettings.geminiEnabled}
                          onCheckedChange={(checked) => setAiSettings(prev => ({ ...prev, geminiEnabled: checked }))}
                          data-testid="switch-gemini-enabled"
                        />
                      </div>
                    </div>
                    {aiSettings.geminiEnabled && (
                      <div>
                        <Label htmlFor="geminiApiKey">API Key</Label>
                        <Input
                          id="geminiApiKey"
                          type="password"
                          placeholder="AIza..."
                          value={newApiKeys.gemini}
                          onChange={(e) => setNewApiKeys(prev => ({ ...prev, gemini: e.target.value }))}
                          data-testid="input-gemini-api-key"
                        />
                      </div>
                    )}
                  </div>

                  {/* Anthropic Claude */}
                  <div className="border rounded-lg p-4 space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 bg-orange-100 dark:bg-orange-900 rounded-lg flex items-center justify-center">
                          <span className="text-orange-600 dark:text-orange-400 font-bold">C</span>
                        </div>
                        <div>
                          <h4 className="font-medium">Anthropic Claude</h4>
                          <p className="text-sm text-muted-foreground">Claude Opus 4.1, Sonnet 4.5, and more</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        {aiSettings.claudeApiKey ? (
                          <span className="text-sm text-green-600 flex items-center gap-1">
                            <CheckCircle className="h-4 w-4" /> Configured
                          </span>
                        ) : !aiSettings.claudeEnabled ? null : (
                          <span className="text-sm text-red-600 flex items-center gap-1">
                            <XCircle className="h-4 w-4" /> Key Required
                          </span>
                        )}
                        <Switch
                          checked={aiSettings.claudeEnabled}
                          onCheckedChange={(checked) => setAiSettings(prev => ({ ...prev, claudeEnabled: checked }))}
                          data-testid="switch-claude-enabled"
                        />
                      </div>
                    </div>
                    {aiSettings.claudeEnabled && (
                      <div>
                        <Label htmlFor="claudeApiKey">API Key</Label>
                        <Input
                          id="claudeApiKey"
                          type="password"
                          placeholder="sk-ant-..."
                          value={newApiKeys.claude}
                          onChange={(e) => setNewApiKeys(prev => ({ ...prev, claude: e.target.value }))}
                          data-testid="input-claude-api-key"
                        />
                      </div>
                    )}
                  </div>

                  <Button
                    onClick={() => {
                      const updates: any = {
                        defaultProvider: aiSettings.defaultProvider,
                        defaultModel: aiSettings.defaultModel,
                        fallbackProvider: aiSettings.fallbackProvider,
                        fallbackModel: aiSettings.fallbackModel,
                        openaiEnabled: aiSettings.openaiEnabled,
                        claudeEnabled: aiSettings.claudeEnabled,
                        geminiEnabled: aiSettings.geminiEnabled,
                      };
                      if (newApiKeys.openai) updates.openaiApiKey = newApiKeys.openai;
                      if (newApiKeys.claude) updates.claudeApiKey = newApiKeys.claude;
                      if (newApiKeys.gemini) updates.geminiApiKey = newApiKeys.gemini;
                      updateAiSettingsMutation.mutate(updates);
                    }}
                    disabled={updateAiSettingsMutation.isPending}
                    data-testid="button-save-ai-settings"
                  >
                    {updateAiSettingsMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                    Save AI Settings
                  </Button>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Notifications Settings */}
            <TabsContent value="notifications" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Email Notifications</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <Label>Email Notifications</Label>
                      <p className="text-sm text-muted-foreground">Receive notifications via email</p>
                    </div>
                    <Switch
                      checked={notificationSettings.emailNotifications}
                      onCheckedChange={(checked) => setNotificationSettings(prev => ({ ...prev, emailNotifications: checked }))}
                      data-testid="switch-email-notifications"
                    />
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <div>
                      <Label>Escalation Alerts</Label>
                      <p className="text-sm text-muted-foreground">Get notified when issues are escalated</p>
                    </div>
                    <Switch
                      checked={notificationSettings.escalationAlerts}
                      onCheckedChange={(checked) => setNotificationSettings(prev => ({ ...prev, escalationAlerts: checked }))}
                      data-testid="switch-escalation-alerts"
                    />
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <div>
                      <Label>New Conversations</Label>
                      <p className="text-sm text-muted-foreground">Notify when new conversations start</p>
                    </div>
                    <Switch
                      checked={notificationSettings.newConversations}
                      onCheckedChange={(checked) => setNotificationSettings(prev => ({ ...prev, newConversations: checked }))}
                      data-testid="switch-new-conversations"
                    />
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Report Settings</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <Label>Daily Reports</Label>
                      <p className="text-sm text-muted-foreground">Receive daily performance reports</p>
                    </div>
                    <Switch
                      checked={notificationSettings.dailyReports}
                      onCheckedChange={(checked) => setNotificationSettings(prev => ({ ...prev, dailyReports: checked }))}
                      data-testid="switch-daily-reports"
                    />
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <div>
                      <Label>Weekly Reports</Label>
                      <p className="text-sm text-muted-foreground">Receive weekly analytics summaries</p>
                    </div>
                    <Switch
                      checked={notificationSettings.weeklyReports}
                      onCheckedChange={(checked) => setNotificationSettings(prev => ({ ...prev, weeklyReports: checked }))}
                      data-testid="switch-weekly-reports"
                    />
                  </div>

                  <Button 
                    onClick={() => updateSettingsMutation.mutate(notificationSettings)}
                    data-testid="button-save-notifications"
                  >
                    Save Notification Settings
                  </Button>
                </CardContent>
              </Card>
            </TabsContent>

            {/* API Settings */}
            <TabsContent value="api" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>API Configuration</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <Label htmlFor="apiKey">API Key</Label>
                    <div className="flex items-center space-x-2">
                      <Input
                        id="apiKey"
                        value={apiSettings.apiKey}
                        readOnly
                        className="bg-muted"
                        data-testid="input-api-key"
                      />
                      <Button 
                        variant="outline"
                        onClick={() => generateApiKeyMutation.mutate()}
                        data-testid="button-generate-api-key"
                      >
                        Generate New
                      </Button>
                    </div>
                  </div>
                  
                  <div>
                    <Label htmlFor="rateLimit">Rate Limit (requests/hour)</Label>
                    <Input
                      id="rateLimit"
                      type="number"
                      value={apiSettings.rateLimit}
                      onChange={(e) => setApiSettings(prev => ({ ...prev, rateLimit: parseInt(e.target.value) }))}
                      data-testid="input-rate-limit"
                    />
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Webhooks</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <Label>Enable Webhooks</Label>
                      <p className="text-sm text-muted-foreground">Send notifications to external systems</p>
                    </div>
                    <Switch
                      checked={apiSettings.enableWebhooks}
                      onCheckedChange={(checked) => setApiSettings(prev => ({ ...prev, enableWebhooks: checked }))}
                      data-testid="switch-enable-webhooks"
                    />
                  </div>
                  
                  {apiSettings.enableWebhooks && (
                    <div>
                      <Label htmlFor="webhookUrl">Webhook URL</Label>
                      <Input
                        id="webhookUrl"
                        placeholder="https://your-app.com/webhook"
                        value={apiSettings.webhookUrl}
                        onChange={(e) => setApiSettings(prev => ({ ...prev, webhookUrl: e.target.value }))}
                        data-testid="input-webhook-url"
                      />
                    </div>
                  )}

                  <Button 
                    onClick={() => updateSettingsMutation.mutate(apiSettings)}
                    data-testid="button-save-api"
                  >
                    Save API Settings
                  </Button>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Billing Settings */}
            <TabsContent value="billing" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Current Plan</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-medium">Professional Plan</h3>
                      <p className="text-sm text-muted-foreground">$29/month • Up to 10,000 conversations</p>
                    </div>
                    <Button variant="outline" data-testid="button-upgrade-plan">Upgrade</Button>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4">
                    <div className="text-center">
                      <p className="text-2xl font-bold">8,432</p>
                      <p className="text-sm text-muted-foreground">Conversations Used</p>
                    </div>
                    <div className="text-center">
                      <p className="text-2xl font-bold">1,568</p>
                      <p className="text-sm text-muted-foreground">Conversations Remaining</p>
                    </div>
                    <div className="text-center">
                      <p className="text-2xl font-bold">84%</p>
                      <p className="text-sm text-muted-foreground">Usage This Month</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Billing Information</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium">Next Billing Date</p>
                      <p className="text-sm text-muted-foreground">October 15, 2024</p>
                    </div>
                    <div className="text-right">
                      <p className="font-medium">$29.00</p>
                      <p className="text-sm text-muted-foreground">Monthly</p>
                    </div>
                  </div>
                  
                  <div className="flex items-center justify-between pt-4 border-t">
                    <Button variant="outline" data-testid="button-view-invoices">View Invoices</Button>
                    <Button variant="outline" data-testid="button-update-payment">Update Payment Method</Button>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Security Settings */}
            <TabsContent value="security" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Account Security</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <Label>Two-Factor Authentication</Label>
                      <p className="text-sm text-muted-foreground">Add an extra layer of security to your account</p>
                    </div>
                    <Button variant="outline" data-testid="button-setup-2fa">Setup</Button>
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <div>
                      <Label>Password</Label>
                      <p className="text-sm text-muted-foreground">Last changed 2 months ago</p>
                    </div>
                    <Button variant="outline" data-testid="button-change-password">Change Password</Button>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Session Management</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between p-3 border rounded-lg">
                      <div>
                        <p className="font-medium">Current Session</p>
                        <p className="text-sm text-muted-foreground">Chrome on MacOS • Active now</p>
                      </div>
                      <span className="text-xs bg-green-100 text-green-800 px-2 py-1 rounded">Current</span>
                    </div>
                  </div>
                  
                  <Button variant="destructive" className="w-full" data-testid="button-logout-all">
                    Log Out All Other Sessions
                  </Button>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Data Export</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <p className="text-sm text-muted-foreground">
                    Export all your data including conversations, analytics, and settings.
                  </p>
                  <Button variant="outline" data-testid="button-export-data">
                    <i className="fas fa-download mr-2"></i>
                    Export Data
                  </Button>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </main>
    </div>
  );
}
