import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Sidebar from "@/components/sidebar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { useAuth } from "@/hooks/useAuth";

export default function Settings() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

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
            <TabsList className="grid w-full grid-cols-5">
              <TabsTrigger value="general" data-testid="tab-general">General</TabsTrigger>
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
