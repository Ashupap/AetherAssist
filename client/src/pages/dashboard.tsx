import { useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import Sidebar from "@/components/sidebar";
import StatsCard from "@/components/stats-card";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

import React from 'react';

export default function Dashboard() {
  const [, setLocation] = useLocation();
  const { data: chatbots, isLoading: loadingChatbots } = useQuery({
    queryKey: ['/api/chatbots'],
  });

  const { data: conversations, isLoading: loadingConversations } = useQuery({
    queryKey: ['/api/conversations'],
  });

  const { data: escalations, isLoading: loadingEscalations } = useQuery({
    queryKey: ['/api/escalations'],
  });

  // Get stats for the first chatbot (or aggregate later)
  const firstChatbot = chatbots?.[0];
  const { data: stats } = useQuery({
    queryKey: ['/api/chatbots', firstChatbot?.id, 'stats'],
    enabled: !!firstChatbot,
  });

  const pendingEscalations = escalations?.filter(e => e.status === 'pending')?.length || 0;
  const recentConversations = conversations?.slice(0, 3) || [];
  const recentEscalations = escalations?.slice(0, 3) || [];

  // Generate chart data from conversations (moved before early return to avoid hooks order violation)
  const chartData = React.useMemo(() => {
    if (!conversations || conversations.length === 0) {
      // Return sample data if no conversations
      return [
        { date: '6 days ago', conversations: 2 },
        { date: '5 days ago', conversations: 5 },
        { date: '4 days ago', conversations: 3 },
        { date: '3 days ago', conversations: 7 },
        { date: '2 days ago', conversations: 4 },
        { date: 'Yesterday', conversations: 6 },
        { date: 'Today', conversations: 3 },
      ];
    }

    // Group conversations by date
    const groupedByDate: Record<string, number> = {};
    conversations.forEach((conv: any) => {
      const date = new Date(conv.createdAt).toLocaleDateString();
      groupedByDate[date] = (groupedByDate[date] || 0) + 1;
    });

    // Convert to chart format (last 7 days)
    const last7Days = Array.from({ length: 7 }, (_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - (6 - i));
      return d.toLocaleDateString();
    });

    return last7Days.map((date, index) => ({
      date: index === 6 ? 'Today' : index === 5 ? 'Yesterday' : `${6 - index} days ago`,
      conversations: groupedByDate[date] || 0,
    }));
  }, [conversations]);

  // Loading state check moved after all hooks to prevent hooks order violation
  if (loadingChatbots) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex bg-background">
      <Sidebar />
      
      <main className="flex-1 overflow-auto">
        {/* Header */}
        <header className="bg-card border-b border-border px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-bold text-foreground">Dashboard</h2>
              <p className="text-muted-foreground">Monitor your chatbot performance and customer interactions</p>
            </div>
            <div className="flex items-center space-x-4">
              <button className="relative p-2 text-muted-foreground hover:bg-accent rounded-lg" data-testid="button-notifications">
                <i className="fas fa-bell text-lg"></i>
                {pendingEscalations > 0 && (
                  <span className="absolute -top-1 -right-1 w-5 h-5 bg-destructive text-destructive-foreground text-xs rounded-full flex items-center justify-center">
                    {pendingEscalations}
                  </span>
                )}
              </button>
              <Button data-testid="button-create-bot" onClick={() => setLocation("/bot-builder")}>
                <i className="fas fa-plus mr-2"></i>
                Create Bot
              </Button>
            </div>
          </div>
        </header>

        <div className="p-6 space-y-6">
          {/* Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <StatsCard
              title="Total Conversations"
              value={stats?.totalConversations?.toString() || "0"}
              change="+15.2% from last month"
              icon="fas fa-comments"
              color="blue"
              positive={true}
            />
            <StatsCard
              title="Avg Response Time"
              value={`${stats?.avgResponseTime || 1.2}s`}
              change="-0.3s from last month"
              icon="fas fa-clock"
              color="green"
              positive={true}
            />
            <StatsCard
              title="Resolution Rate"
              value={`${stats?.resolutionRate || 87}%`}
              change="+3.1% from last month"
              icon="fas fa-check-circle"
              color="purple"
              positive={true}
            />
            <StatsCard
              title="Customer Satisfaction"
              value={stats?.avgSatisfaction?.toFixed(1) || "4.8"}
              change="+0.2 from last month"
              icon="fas fa-star"
              color="yellow"
              positive={true}
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Conversation Chart */}
            <div className="lg:col-span-2">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                  <CardTitle>Conversation Volume</CardTitle>
                  <Select defaultValue="7days">
                    <SelectTrigger className="w-40" data-testid="select-time-range">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="7days">Last 7 days</SelectItem>
                      <SelectItem value="30days">Last 30 days</SelectItem>
                      <SelectItem value="90days">Last 90 days</SelectItem>
                    </SelectContent>
                  </Select>
                </CardHeader>
                <CardContent>
                  <div className="h-64" data-testid="chart-conversation-volume">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={chartData}>
                        <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                        <XAxis 
                          dataKey="date" 
                          className="text-xs"
                          tick={{ fill: 'hsl(var(--muted-foreground))' }}
                        />
                        <YAxis 
                          className="text-xs"
                          tick={{ fill: 'hsl(var(--muted-foreground))' }}
                        />
                        <Tooltip 
                          contentStyle={{ 
                            backgroundColor: 'hsl(var(--card))',
                            border: '1px solid hsl(var(--border))',
                            borderRadius: '8px',
                          }}
                        />
                        <Line 
                          type="monotone" 
                          dataKey="conversations" 
                          stroke="hsl(var(--primary))" 
                          strokeWidth={2}
                          dot={{ fill: 'hsl(var(--primary))' }}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Recent Escalations */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle>Recent Escalations</CardTitle>
                <Badge variant="destructive" data-testid="badge-pending-escalations">
                  {pendingEscalations} pending
                </Badge>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {recentEscalations.length === 0 ? (
                    <div className="text-center text-muted-foreground py-8" data-testid="text-no-escalations">
                      <i className="fas fa-check-circle text-3xl mb-2 text-green-500"></i>
                      <p>No recent escalations</p>
                    </div>
                  ) : (
                    recentEscalations.map((escalation) => (
                      <div key={escalation.id} className="flex items-start space-x-3 p-3 bg-muted rounded-lg" data-testid={`card-escalation-${escalation.id}`}>
                        <div className={`w-2 h-2 rounded-full mt-2 ${
                          escalation.priority === 'urgent' ? 'bg-red-500' :
                          escalation.priority === 'high' ? 'bg-destructive' :
                          escalation.priority === 'medium' ? 'bg-yellow-500' : 'bg-green-500'
                        }`}></div>
                        <div className="flex-1">
                          <p className="text-sm font-medium text-foreground">{escalation.title}</p>
                          <p className="text-xs text-muted-foreground">Priority: {escalation.priority}</p>
                          <p className="text-xs text-muted-foreground">
                            {new Date(escalation.createdAt).toLocaleDateString()}
                          </p>
                        </div>
                        <Button variant="ghost" size="sm" data-testid={`button-view-escalation-${escalation.id}`}>
                          <i className="fas fa-arrow-right text-sm"></i>
                        </Button>
                      </div>
                    ))
                  )}
                  {recentEscalations.length > 0 && (
                    <Button variant="ghost" className="w-full" data-testid="button-view-all-escalations">
                      View all escalations
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Recent Conversations */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Recent Conversations</CardTitle>
              <Button variant="outline" data-testid="button-view-all-conversations">
                View All
              </Button>
            </CardHeader>
            <CardContent>
              {recentConversations.length === 0 ? (
                <div className="text-center text-muted-foreground py-8" data-testid="text-no-conversations">
                  <i className="fas fa-comments text-3xl mb-2"></i>
                  <p>No conversations yet</p>
                  <p className="text-sm">Create a chatbot to start receiving conversations</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="border-b border-border">
                      <tr className="text-left">
                        <th className="pb-3 text-sm font-medium text-muted-foreground">Customer</th>
                        <th className="pb-3 text-sm font-medium text-muted-foreground">Status</th>
                        <th className="pb-3 text-sm font-medium text-muted-foreground">Duration</th>
                        <th className="pb-3 text-sm font-medium text-muted-foreground">Satisfaction</th>
                        <th className="pb-3 text-sm font-medium text-muted-foreground">Date</th>
                        <th className="pb-3 text-sm font-medium text-muted-foreground">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="text-sm">
                      {recentConversations.map((conversation) => (
                        <tr key={conversation.id} className="border-b border-border" data-testid={`row-conversation-${conversation.id}`}>
                          <td className="py-4">
                            <div className="flex items-center space-x-3">
                              <div className="w-8 h-8 bg-muted rounded-full flex items-center justify-center">
                                <i className="fas fa-user text-muted-foreground"></i>
                              </div>
                              <div>
                                <p className="font-medium text-foreground">{conversation.customerName || 'Anonymous'}</p>
                                <p className="text-muted-foreground">{conversation.customerEmail || 'No email'}</p>
                              </div>
                            </div>
                          </td>
                          <td className="py-4">
                            <Badge 
                              variant={
                                conversation.status === 'resolved' ? 'default' :
                                conversation.status === 'escalated' ? 'destructive' : 'secondary'
                              }
                            >
                              {conversation.status}
                            </Badge>
                          </td>
                          <td className="py-4 text-muted-foreground">
                            {conversation.duration ? `${Math.floor(conversation.duration / 60)}m ${conversation.duration % 60}s` : '-'}
                          </td>
                          <td className="py-4">
                            {conversation.satisfaction ? (
                              <div className="flex items-center space-x-1">
                                <i className="fas fa-star text-yellow-400"></i>
                                <span className="text-foreground">{conversation.satisfaction}</span>
                              </div>
                            ) : '-'}
                          </td>
                          <td className="py-4 text-muted-foreground">
                            {new Date(conversation.startedAt).toLocaleDateString()}
                          </td>
                          <td className="py-4">
                            <Button variant="ghost" size="sm" data-testid={`button-view-conversation-${conversation.id}`}>
                              <i className="fas fa-eye"></i>
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
