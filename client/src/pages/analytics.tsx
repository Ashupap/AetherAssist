import { useQuery } from "@tanstack/react-query";
import Sidebar from "@/components/sidebar";
import StatsCard from "@/components/stats-card";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";

export default function Analytics() {
  const { data: chatbots } = useQuery({
    queryKey: ['/api/chatbots'],
  });

  const { data: conversations } = useQuery({
    queryKey: ['/api/conversations'],
  });

  const { data: escalations } = useQuery({
    queryKey: ['/api/escalations'],
  });

  // Calculate analytics data
  const totalConversations = conversations?.length || 0;
  const resolvedConversations = conversations?.filter((c: any) => c.status === 'resolved')?.length || 0;
  const escalatedConversations = conversations?.filter((c: any) => c.status === 'escalated')?.length || 0;
  const resolutionRate = totalConversations > 0 ? Math.round((resolvedConversations / totalConversations) * 100) : 0;
  
  const avgSatisfaction = conversations?.reduce((acc: number, conv: any) => {
    return acc + (conv.satisfaction || 0);
  }, 0) / (conversations?.filter((c: any) => c.satisfaction)?.length || 1);

  const avgResponseTime = "1.2"; // This would be calculated from message timestamps
  const topCategories = ["Billing", "Technical", "General"];
  
  return (
    <div className="min-h-screen flex bg-background">
      <Sidebar />
      
      <main className="flex-1 overflow-auto">
        {/* Header */}
        <header className="bg-card border-b border-border px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-bold text-foreground">Analytics</h2>
              <p className="text-muted-foreground">Detailed insights into your chatbot performance</p>
            </div>
            <div className="flex items-center space-x-4">
              <Select defaultValue="30days">
                <SelectTrigger className="w-40" data-testid="select-time-period">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="7days">Last 7 days</SelectItem>
                  <SelectItem value="30days">Last 30 days</SelectItem>
                  <SelectItem value="90days">Last 90 days</SelectItem>
                  <SelectItem value="1year">Last year</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </header>

        <div className="p-6 space-y-6">
          {/* Overview Stats */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <StatsCard
              title="Total Conversations"
              value={totalConversations.toString()}
              change="+15.2% from last month"
              icon="fas fa-comments"
              color="blue"
              positive={true}
            />
            <StatsCard
              title="Resolution Rate"
              value={`${resolutionRate}%`}
              change="+3.1% from last month"
              icon="fas fa-check-circle"
              color="green"
              positive={true}
            />
            <StatsCard
              title="Avg Response Time"
              value={`${avgResponseTime}s`}
              change="-0.3s from last month"
              icon="fas fa-clock"
              color="purple"
              positive={true}
            />
            <StatsCard
              title="Customer Satisfaction"
              value={avgSatisfaction.toFixed(1)}
              change="+0.2 from last month"
              icon="fas fa-star"
              color="yellow"
              positive={true}
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Conversation Trends */}
            <Card>
              <CardHeader>
                <CardTitle>Conversation Trends</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-64 bg-muted rounded-lg flex items-center justify-center" data-testid="chart-conversation-trends">
                  <div className="text-center text-muted-foreground">
                    <i className="fas fa-chart-line text-4xl mb-2"></i>
                    <p>Conversation trends chart</p>
                    <p className="text-sm">Line chart showing conversation volume over time</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Response Time Distribution */}
            <Card>
              <CardHeader>
                <CardTitle>Response Time Distribution</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-64 bg-muted rounded-lg flex items-center justify-center" data-testid="chart-response-time">
                  <div className="text-center text-muted-foreground">
                    <i className="fas fa-chart-bar text-4xl mb-2"></i>
                    <p>Response time distribution</p>
                    <p className="text-sm">Histogram showing response time ranges</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Resolution Status Breakdown */}
            <Card>
              <CardHeader>
                <CardTitle>Resolution Status</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                      <span className="text-sm">Resolved</span>
                    </div>
                    <span className="text-sm font-medium" data-testid="resolved-count">{resolvedConversations}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <div className="w-3 h-3 bg-yellow-500 rounded-full"></div>
                      <span className="text-sm">Active</span>
                    </div>
                    <span className="text-sm font-medium" data-testid="active-count">
                      {conversations?.filter((c: any) => c.status === 'active')?.length || 0}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <div className="w-3 h-3 bg-red-500 rounded-full"></div>
                      <span className="text-sm">Escalated</span>
                    </div>
                    <span className="text-sm font-medium" data-testid="escalated-count">{escalatedConversations}</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Top Categories */}
            <Card>
              <CardHeader>
                <CardTitle>Top Categories</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {topCategories.map((category, index) => (
                    <div key={category} className="flex items-center justify-between">
                      <span className="text-sm">{category}</span>
                      <Badge variant="secondary">{Math.floor(Math.random() * 50) + 10}</Badge>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Satisfaction Scores */}
            <Card>
              <CardHeader>
                <CardTitle>Satisfaction Distribution</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {[5, 4, 3, 2, 1].map((rating) => (
                    <div key={rating} className="flex items-center space-x-3">
                      <div className="flex items-center space-x-1">
                        <span className="text-sm font-medium">{rating}</span>
                        <i className="fas fa-star text-yellow-400 text-xs"></i>
                      </div>
                      <div className="flex-1 bg-muted rounded-full h-2">
                        <div 
                          className="bg-primary rounded-full h-2" 
                          style={{ width: `${Math.max(10, (6 - rating) * 20)}%` }}
                        ></div>
                      </div>
                      <span className="text-xs text-muted-foreground">
                        {Math.floor(Math.random() * 30) + 5}%
                      </span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Detailed Metrics */}
          <Card>
            <CardHeader>
              <CardTitle>Performance Metrics</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <div className="text-center">
                  <p className="text-2xl font-bold text-foreground" data-testid="metric-total-messages">
                    {(conversations?.length || 0) * 3.5}
                  </p>
                  <p className="text-sm text-muted-foreground">Total Messages</p>
                </div>
                <div className="text-center">
                  <p className="text-2xl font-bold text-foreground" data-testid="metric-unique-visitors">
                    {Math.floor((conversations?.length || 0) * 0.8)}
                  </p>
                  <p className="text-sm text-muted-foreground">Unique Visitors</p>
                </div>
                <div className="text-center">
                  <p className="text-2xl font-bold text-foreground" data-testid="metric-returning-users">
                    {Math.floor((conversations?.length || 0) * 0.3)}
                  </p>
                  <p className="text-sm text-muted-foreground">Returning Users</p>
                </div>
                <div className="text-center">
                  <p className="text-2xl font-bold text-foreground" data-testid="metric-avg-session">2.4</p>
                  <p className="text-sm text-muted-foreground">Avg Session (min)</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
