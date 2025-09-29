import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import Sidebar from "@/components/sidebar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

export default function ConversationHistory() {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterDateRange, setFilterDateRange] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  const { data: conversations, isLoading } = useQuery({
    queryKey: ['/api/conversations'],
  });

  const { data: messages } = useQuery({
    queryKey: ['/api/conversations', 'selected', 'messages'],
    enabled: false, // Only fetch when needed
  });

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  const filteredConversations = conversations?.filter((conversation: any) => {
    const matchesSearch = !searchQuery || 
      conversation.customerName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      conversation.customerEmail?.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesStatus = filterStatus === 'all' || conversation.status === filterStatus;
    
    // Date filtering logic would go here
    const matchesDate = filterDateRange === 'all'; // Simplified for now
    
    return matchesSearch && matchesStatus && matchesDate;
  }) || [];

  const totalPages = Math.ceil(filteredConversations.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginatedConversations = filteredConversations.slice(startIndex, startIndex + itemsPerPage);

  const getStatusVariant = (status: string) => {
    switch (status) {
      case 'active': return 'secondary';
      case 'resolved': return 'default';
      case 'escalated': return 'destructive';
      default: return 'outline';
    }
  };

  const fetchConversationMessages = async (conversationId: string) => {
    // This would fetch messages for the selected conversation
    // For now, returning mock data
    return [
      { id: '1', sender: 'bot', content: 'Hello! How can I help you today?', timestamp: new Date() },
      { id: '2', sender: 'customer', content: 'I need help with my order', timestamp: new Date() },
      { id: '3', sender: 'bot', content: 'I\'d be happy to help! Can you provide your order number?', timestamp: new Date() },
    ];
  };

  return (
    <div className="min-h-screen flex bg-background">
      <Sidebar />
      
      <main className="flex-1 overflow-auto">
        {/* Header */}
        <header className="bg-card border-b border-border px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-bold text-foreground">Conversation History</h2>
              <p className="text-muted-foreground">View and analyze all customer conversations</p>
            </div>
            <div className="flex items-center space-x-4">
              <Button variant="outline" data-testid="button-export-conversations">
                <i className="fas fa-download mr-2"></i>
                Export
              </Button>
            </div>
          </div>
        </header>

        <div className="p-6 space-y-6">
          {/* Stats Overview */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Total Conversations</p>
                    <p className="text-2xl font-bold" data-testid="text-total-conversations">{conversations?.length || 0}</p>
                  </div>
                  <i className="fas fa-comments text-blue-600 text-2xl"></i>
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Active</p>
                    <p className="text-2xl font-bold text-yellow-600" data-testid="text-active-conversations">
                      {conversations?.filter((c: any) => c.status === 'active')?.length || 0}
                    </p>
                  </div>
                  <i className="fas fa-clock text-yellow-600 text-2xl"></i>
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Resolved</p>
                    <p className="text-2xl font-bold text-green-600" data-testid="text-resolved-conversations">
                      {conversations?.filter((c: any) => c.status === 'resolved')?.length || 0}
                    </p>
                  </div>
                  <i className="fas fa-check-circle text-green-600 text-2xl"></i>
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Avg Duration</p>
                    <p className="text-2xl font-bold" data-testid="text-avg-duration">
                      {conversations?.length > 0 
                        ? Math.round(conversations.reduce((acc: number, conv: any) => acc + (conv.duration || 0), 0) / conversations.length / 60)
                        : 0}m
                    </p>
                  </div>
                  <i className="fas fa-stopwatch text-purple-600 text-2xl"></i>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Filters */}
          <Card>
            <CardHeader>
              <CardTitle>Filters</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap items-center gap-4">
                <div className="flex items-center space-x-2">
                  <Input
                    placeholder="Search conversations..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-64"
                    data-testid="input-search-conversations"
                  />
                </div>
                
                <Select value={filterStatus} onValueChange={setFilterStatus}>
                  <SelectTrigger className="w-32" data-testid="select-filter-status">
                    <SelectValue placeholder="Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Status</SelectItem>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="resolved">Resolved</SelectItem>
                    <SelectItem value="escalated">Escalated</SelectItem>
                  </SelectContent>
                </Select>
                
                <Select value={filterDateRange} onValueChange={setFilterDateRange}>
                  <SelectTrigger className="w-32" data-testid="select-filter-date">
                    <SelectValue placeholder="Date Range" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Time</SelectItem>
                    <SelectItem value="today">Today</SelectItem>
                    <SelectItem value="week">This Week</SelectItem>
                    <SelectItem value="month">This Month</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>

          {/* Conversations Table */}
          <Card>
            <CardHeader>
              <CardTitle>Conversations ({filteredConversations.length})</CardTitle>
            </CardHeader>
            <CardContent>
              {filteredConversations.length === 0 ? (
                <div className="text-center text-muted-foreground py-8" data-testid="text-no-conversations">
                  <i className="fas fa-comments text-4xl mb-4"></i>
                  <p className="text-lg mb-2">No conversations found</p>
                  <p>Try adjusting your filters or search terms</p>
                </div>
              ) : (
                <>
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead className="border-b border-border">
                        <tr className="text-left">
                          <th className="pb-3 text-sm font-medium text-muted-foreground">Customer</th>
                          <th className="pb-3 text-sm font-medium text-muted-foreground">Status</th>
                          <th className="pb-3 text-sm font-medium text-muted-foreground">Duration</th>
                          <th className="pb-3 text-sm font-medium text-muted-foreground">Satisfaction</th>
                          <th className="pb-3 text-sm font-medium text-muted-foreground">Started</th>
                          <th className="pb-3 text-sm font-medium text-muted-foreground">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="text-sm">
                        {paginatedConversations.map((conversation: any) => (
                          <tr key={conversation.id} className="border-b border-border" data-testid={`conversation-row-${conversation.id}`}>
                            <td className="py-4">
                              <div className="flex items-center space-x-3">
                                <div className="w-8 h-8 bg-muted rounded-full flex items-center justify-center">
                                  <i className="fas fa-user text-muted-foreground text-sm"></i>
                                </div>
                                <div>
                                  <p className="font-medium text-foreground">
                                    {conversation.customerName || 'Anonymous'}
                                  </p>
                                  <p className="text-muted-foreground text-xs">
                                    {conversation.customerEmail || 'No email'}
                                  </p>
                                </div>
                              </div>
                            </td>
                            <td className="py-4">
                              <Badge variant={getStatusVariant(conversation.status)}>
                                {conversation.status}
                              </Badge>
                            </td>
                            <td className="py-4 text-muted-foreground">
                              {conversation.duration 
                                ? `${Math.floor(conversation.duration / 60)}m ${conversation.duration % 60}s`
                                : '-'
                              }
                            </td>
                            <td className="py-4">
                              {conversation.satisfaction ? (
                                <div className="flex items-center space-x-1">
                                  <i className="fas fa-star text-yellow-400 text-xs"></i>
                                  <span className="text-foreground">{conversation.satisfaction}</span>
                                </div>
                              ) : (
                                <span className="text-muted-foreground">-</span>
                              )}
                            </td>
                            <td className="py-4 text-muted-foreground">
                              {new Date(conversation.startedAt).toLocaleDateString()}
                            </td>
                            <td className="py-4">
                              <div className="flex items-center space-x-2">
                                <Dialog>
                                  <DialogTrigger asChild>
                                    <Button variant="ghost" size="sm" data-testid={`button-view-conversation-${conversation.id}`}>
                                      <i className="fas fa-eye"></i>
                                    </Button>
                                  </DialogTrigger>
                                  <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
                                    <DialogHeader>
                                      <DialogTitle>Conversation Details</DialogTitle>
                                    </DialogHeader>
                                    <div className="space-y-4">
                                      <div className="grid grid-cols-2 gap-4">
                                        <div>
                                          <p className="text-sm font-medium">Customer</p>
                                          <p className="text-sm text-muted-foreground">
                                            {conversation.customerName || 'Anonymous'}
                                          </p>
                                        </div>
                                        <div>
                                          <p className="text-sm font-medium">Email</p>
                                          <p className="text-sm text-muted-foreground">
                                            {conversation.customerEmail || 'Not provided'}
                                          </p>
                                        </div>
                                        <div>
                                          <p className="text-sm font-medium">Status</p>
                                          <Badge variant={getStatusVariant(conversation.status)}>
                                            {conversation.status}
                                          </Badge>
                                        </div>
                                        <div>
                                          <p className="text-sm font-medium">Duration</p>
                                          <p className="text-sm text-muted-foreground">
                                            {conversation.duration 
                                              ? `${Math.floor(conversation.duration / 60)}m ${conversation.duration % 60}s`
                                              : 'N/A'
                                            }
                                          </p>
                                        </div>
                                      </div>
                                      
                                      <div>
                                        <p className="text-sm font-medium mb-2">Messages</p>
                                        <div className="bg-muted rounded-lg p-4 h-64 overflow-y-auto">
                                          <p className="text-sm text-muted-foreground text-center">
                                            Message history would be displayed here
                                          </p>
                                        </div>
                                      </div>
                                    </div>
                                  </DialogContent>
                                </Dialog>
                                
                                <Button variant="ghost" size="sm" data-testid={`button-download-conversation-${conversation.id}`}>
                                  <i className="fas fa-download"></i>
                                </Button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Pagination */}
                  <div className="flex items-center justify-between mt-6">
                    <p className="text-sm text-muted-foreground">
                      Showing {startIndex + 1}-{Math.min(startIndex + itemsPerPage, filteredConversations.length)} of {filteredConversations.length} conversations
                    </p>
                    <div className="flex items-center space-x-2">
                      <Button 
                        variant="outline" 
                        size="sm"
                        onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                        disabled={currentPage === 1}
                        data-testid="button-prev-page"
                      >
                        Previous
                      </Button>
                      <span className="text-sm text-muted-foreground">
                        Page {currentPage} of {totalPages}
                      </span>
                      <Button 
                        variant="outline" 
                        size="sm"
                        onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                        disabled={currentPage === totalPages}
                        data-testid="button-next-page"
                      >
                        Next
                      </Button>
                    </div>
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
