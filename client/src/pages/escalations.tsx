import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Sidebar from "@/components/sidebar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { useState } from "react";
import type { Escalation, Conversation, UpdateEscalation } from "@shared/schema";

export default function Escalations() {
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterPriority, setFilterPriority] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: escalations, isLoading } = useQuery<Escalation[]>({
    queryKey: ['/api/escalations'],
  });

  const { data: conversations } = useQuery<Conversation[]>({
    queryKey: ['/api/conversations'],
  });

  const updateEscalationMutation = useMutation({
    mutationFn: async ({ id, updates }: { id: string; updates: UpdateEscalation }) => {
      await apiRequest('PUT', `/api/escalations/${id}`, updates);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/escalations'] });
      toast({
        title: "Success",
        description: "Escalation updated successfully",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to update escalation",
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

  const filteredEscalations = escalations?.filter((escalation: any) => {
    const matchesStatus = filterStatus === 'all' || escalation.status === filterStatus;
    const matchesPriority = filterPriority === 'all' || escalation.priority === filterPriority;
    const matchesSearch = !searchQuery || 
      escalation.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      escalation.description?.toLowerCase().includes(searchQuery.toLowerCase());
    
    return matchesStatus && matchesPriority && matchesSearch;
  }) || [];

  const pendingCount = escalations?.filter((e: any) => e.status === 'pending')?.length || 0;
  const inProgressCount = escalations?.filter((e: any) => e.status === 'in_progress')?.length || 0;
  const resolvedCount = escalations?.filter((e: any) => e.status === 'resolved')?.length || 0;

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'urgent': return 'bg-red-500';
      case 'high': return 'bg-red-400';
      case 'medium': return 'bg-yellow-500';
      case 'low': return 'bg-green-500';
      default: return 'bg-gray-500';
    }
  };

  const getStatusVariant = (status: string) => {
    switch (status) {
      case 'pending': return 'destructive';
      case 'in_progress': return 'secondary';
      case 'resolved': return 'default';
      default: return 'outline';
    }
  };

  return (
    <div className="min-h-screen flex bg-background">
      <Sidebar />
      
      <main className="flex-1 overflow-auto">
        {/* Header */}
        <header className="bg-card border-b border-border px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-bold text-foreground">Escalations</h2>
              <p className="text-muted-foreground">Manage and resolve complex customer issues</p>
            </div>
            <div className="flex items-center space-x-4">
              <Badge variant="destructive" data-testid="badge-pending-escalations">
                {pendingCount} Pending
              </Badge>
              <Badge variant="secondary" data-testid="badge-in-progress-escalations">
                {inProgressCount} In Progress
              </Badge>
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
                    <p className="text-sm text-muted-foreground">Total Escalations</p>
                    <p className="text-2xl font-bold" data-testid="text-total-escalations">{escalations?.length || 0}</p>
                  </div>
                  <i className="fas fa-exclamation-triangle text-yellow-600 text-2xl"></i>
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Pending</p>
                    <p className="text-2xl font-bold text-red-600" data-testid="text-pending-escalations">{pendingCount}</p>
                  </div>
                  <i className="fas fa-clock text-red-600 text-2xl"></i>
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">In Progress</p>
                    <p className="text-2xl font-bold text-yellow-600" data-testid="text-inprogress-escalations">{inProgressCount}</p>
                  </div>
                  <i className="fas fa-spinner text-yellow-600 text-2xl"></i>
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Resolved</p>
                    <p className="text-2xl font-bold text-green-600" data-testid="text-resolved-escalations">{resolvedCount}</p>
                  </div>
                  <i className="fas fa-check-circle text-green-600 text-2xl"></i>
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
                  <Label>Search:</Label>
                  <Input
                    placeholder="Search escalations..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-64"
                    data-testid="input-search-escalations"
                  />
                </div>
                
                <div className="flex items-center space-x-2">
                  <Label>Status:</Label>
                  <Select value={filterStatus} onValueChange={setFilterStatus}>
                    <SelectTrigger className="w-32" data-testid="select-filter-status">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All</SelectItem>
                      <SelectItem value="pending">Pending</SelectItem>
                      <SelectItem value="in_progress">In Progress</SelectItem>
                      <SelectItem value="resolved">Resolved</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                
                <div className="flex items-center space-x-2">
                  <Label>Priority:</Label>
                  <Select value={filterPriority} onValueChange={setFilterPriority}>
                    <SelectTrigger className="w-32" data-testid="select-filter-priority">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All</SelectItem>
                      <SelectItem value="urgent">Urgent</SelectItem>
                      <SelectItem value="high">High</SelectItem>
                      <SelectItem value="medium">Medium</SelectItem>
                      <SelectItem value="low">Low</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Escalations List */}
          <Card>
            <CardHeader>
              <CardTitle>Escalations ({filteredEscalations.length})</CardTitle>
            </CardHeader>
            <CardContent>
              {filteredEscalations.length === 0 ? (
                <div className="text-center text-muted-foreground py-8" data-testid="text-no-escalations">
                  <i className="fas fa-check-circle text-4xl mb-4 text-green-500"></i>
                  <p className="text-lg mb-2">No escalations found</p>
                  <p>Great! All issues have been resolved or no escalations match your filters.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {filteredEscalations.map((escalation: any) => (
                    <div key={escalation.id} className="border border-border rounded-lg p-4" data-testid={`escalation-${escalation.id}`}>
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center space-x-3 mb-2">
                            <div className={`w-3 h-3 ${getPriorityColor(escalation.priority)} rounded-full`}></div>
                            <h3 className="font-medium text-foreground">{escalation.title}</h3>
                            <Badge variant={getStatusVariant(escalation.status)}>
                              {escalation.status.replace('_', ' ')}
                            </Badge>
                            <Badge variant="outline">
                              {escalation.priority}
                            </Badge>
                          </div>
                          
                          {escalation.description && (
                            <p className="text-sm text-muted-foreground mb-3">
                              {escalation.description}
                            </p>
                          )}
                          
                          <div className="flex items-center space-x-4 text-xs text-muted-foreground">
                            <span>Created: {new Date(escalation.createdAt).toLocaleDateString()}</span>
                            {escalation.resolvedAt && (
                              <span>Resolved: {new Date(escalation.resolvedAt).toLocaleDateString()}</span>
                            )}
                          </div>
                        </div>
                        
                        <div className="flex items-center space-x-2 ml-4">
                          {escalation.status !== 'resolved' && (
                            <>
                              <Button 
                                variant="outline" 
                                size="sm"
                                onClick={() => updateEscalationMutation.mutate({
                                  id: escalation.id,
                                  updates: { status: 'in_progress' }
                                })}
                                disabled={escalation.status === 'in_progress'}
                                data-testid={`button-start-${escalation.id}`}
                              >
                                <i className="fas fa-play mr-1"></i>
                                Start
                              </Button>
                              <Button 
                                variant="default" 
                                size="sm"
                                onClick={() => updateEscalationMutation.mutate({
                                  id: escalation.id,
                                  updates: { status: 'resolved', resolvedAt: new Date().toISOString() }
                                })}
                                data-testid={`button-resolve-${escalation.id}`}
                              >
                                <i className="fas fa-check mr-1"></i>
                                Resolve
                              </Button>
                            </>
                          )}
                          
                          <Dialog>
                            <DialogTrigger asChild>
                              <Button variant="ghost" size="sm" data-testid={`button-view-${escalation.id}`}>
                                <i className="fas fa-eye"></i>
                              </Button>
                            </DialogTrigger>
                            <DialogContent className="max-w-2xl">
                              <DialogHeader>
                                <DialogTitle>Escalation Details</DialogTitle>
                              </DialogHeader>
                              <div className="space-y-4">
                                <div>
                                  <Label>Title</Label>
                                  <p className="text-sm">{escalation.title}</p>
                                </div>
                                <div>
                                  <Label>Description</Label>
                                  <p className="text-sm">{escalation.description || 'No description provided'}</p>
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                  <div>
                                    <Label>Priority</Label>
                                    <p className="text-sm capitalize">{escalation.priority}</p>
                                  </div>
                                  <div>
                                    <Label>Status</Label>
                                    <p className="text-sm capitalize">{escalation.status.replace('_', ' ')}</p>
                                  </div>
                                </div>
                                <div>
                                  <Label>Created</Label>
                                  <p className="text-sm">{new Date(escalation.createdAt).toLocaleString()}</p>
                                </div>
                                {escalation.resolvedAt && (
                                  <div>
                                    <Label>Resolved</Label>
                                    <p className="text-sm">{new Date(escalation.resolvedAt).toLocaleString()}</p>
                                  </div>
                                )}
                              </div>
                            </DialogContent>
                          </Dialog>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
