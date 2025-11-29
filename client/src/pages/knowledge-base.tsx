import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Sidebar from "@/components/sidebar";
import FileUpload from "@/components/file-upload";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

export default function KnowledgeBase() {
  const [newArticleData, setNewArticleData] = useState({
    title: '',
    content: '',
    category: '',
    tags: [] as string[],
    status: 'active' as 'active' | 'draft' | 'archived',
  });
  
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: articles, isLoading } = useQuery({
    queryKey: ['/api/knowledge-base'],
  });

  const createArticleMutation = useMutation({
    mutationFn: async (data: typeof newArticleData) => {
      await apiRequest('POST', '/api/knowledge-base', data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/knowledge-base'] });
      toast({
        title: "Success",
        description: "Article created successfully",
      });
      setNewArticleData({
        title: '',
        content: '',
        category: '',
        tags: [],
        status: 'active',
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to create article",
        variant: "destructive",
      });
    },
  });

  const extractKnowledgeMutation = useMutation({
    mutationFn: async (content: string) => {
      const response = await apiRequest('POST', '/api/knowledge-base/extract', { content });
      return response.json();
    },
    onSuccess: (data) => {
      toast({
        title: "Knowledge Extracted",
        description: `Extracted ${data.questions?.length || 0} questions and ${data.topics?.length || 0} topics`,
      });
      
      // Auto-create articles from extracted data
      if (data.questions && data.answers) {
        data.questions.forEach((question: string, index: number) => {
          if (data.answers[index]) {
            createArticleMutation.mutate({
              title: question,
              content: data.answers[index],
              category: data.topics?.[0] || 'General',
              tags: data.topics || [],
              status: 'active',
            });
          }
        });
      }
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to extract knowledge",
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

  const activeArticles = articles?.filter((article: any) => article.status === 'active') || [];
  const draftArticles = articles?.filter((article: any) => article.status === 'draft') || [];
  const categories = [...new Set(articles?.map((article: any) => article.category).filter((c: any) => c && c.trim() !== ''))];

  return (
    <div className="min-h-screen flex bg-background">
      <Sidebar />
      
      <main className="flex-1 overflow-auto">
        {/* Header */}
        <header className="bg-card border-b border-border px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-bold text-foreground">Knowledge Base</h2>
              <p className="text-muted-foreground">Manage your bot's knowledge and FAQ content</p>
            </div>
            <div className="flex items-center space-x-4">
              <Dialog>
                <DialogTrigger asChild>
                  <Button variant="outline" data-testid="button-upload-docs">
                    <i className="fas fa-upload mr-2"></i>
                    Upload Documents
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Upload Documents</DialogTitle>
                  </DialogHeader>
                  <FileUpload 
                    onFileProcessed={(content) => extractKnowledgeMutation.mutate(content)}
                    acceptedTypes={['.pdf', '.doc', '.docx', '.txt']}
                  />
                </DialogContent>
              </Dialog>
              
              <Dialog>
                <DialogTrigger asChild>
                  <Button data-testid="button-add-article">
                    <i className="fas fa-plus mr-2"></i>
                    Add Article
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-2xl">
                  <DialogHeader>
                    <DialogTitle>Add New Article</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4">
                    <div>
                      <Label htmlFor="title">Title</Label>
                      <Input
                        id="title"
                        value={newArticleData.title}
                        onChange={(e) => setNewArticleData(prev => ({ ...prev, title: e.target.value }))}
                        placeholder="Article title"
                        data-testid="input-article-title"
                      />
                    </div>
                    <div>
                      <Label htmlFor="category">Category</Label>
                      <Input
                        id="category"
                        value={newArticleData.category}
                        onChange={(e) => setNewArticleData(prev => ({ ...prev, category: e.target.value }))}
                        placeholder="e.g., Billing, Technical, General"
                        data-testid="input-article-category"
                      />
                    </div>
                    <div>
                      <Label htmlFor="content">Content</Label>
                      <Textarea
                        id="content"
                        value={newArticleData.content}
                        onChange={(e) => setNewArticleData(prev => ({ ...prev, content: e.target.value }))}
                        placeholder="Article content"
                        rows={8}
                        data-testid="textarea-article-content"
                      />
                    </div>
                    <div>
                      <Label htmlFor="status">Status</Label>
                      <Select value={newArticleData.status} onValueChange={(value: any) => setNewArticleData(prev => ({ ...prev, status: value }))}>
                        <SelectTrigger data-testid="select-article-status">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="active">Active</SelectItem>
                          <SelectItem value="draft">Draft</SelectItem>
                          <SelectItem value="archived">Archived</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <Button 
                      onClick={() => createArticleMutation.mutate(newArticleData)}
                      disabled={createArticleMutation.isPending}
                      className="w-full"
                      data-testid="button-save-article"
                    >
                      {createArticleMutation.isPending ? 'Creating...' : 'Create Article'}
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>
            </div>
          </div>
        </header>

        <div className="p-6 space-y-6">
          {/* Stats Section */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <Card>
              <CardContent className="pt-6">
                <div className="flex justify-between items-center">
                  <div>
                    <p className="text-sm text-muted-foreground">Total Articles</p>
                    <p className="text-2xl font-bold" data-testid="text-total-articles">{articles?.length || 0}</p>
                  </div>
                  <i className="fas fa-file-alt text-primary text-2xl"></i>
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="pt-6">
                <div className="flex justify-between items-center">
                  <div>
                    <p className="text-sm text-muted-foreground">Active Articles</p>
                    <p className="text-2xl font-bold" data-testid="text-active-articles">{activeArticles.length}</p>
                  </div>
                  <i className="fas fa-check-circle text-green-600 text-2xl"></i>
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="pt-6">
                <div className="flex justify-between items-center">
                  <div>
                    <p className="text-sm text-muted-foreground">Categories</p>
                    <p className="text-2xl font-bold" data-testid="text-categories">{categories.length}</p>
                  </div>
                  <i className="fas fa-tags text-purple-600 text-2xl"></i>
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="pt-6">
                <div className="flex justify-between items-center">
                  <div>
                    <p className="text-sm text-muted-foreground">AI Accuracy</p>
                    <p className="text-2xl font-bold text-green-600" data-testid="text-ai-accuracy">94.2%</p>
                  </div>
                  <i className="fas fa-brain text-yellow-600 text-2xl"></i>
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Articles List */}
            <div className="lg:col-span-2">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                  <CardTitle>Knowledge Base Articles</CardTitle>
                  <div className="flex items-center space-x-2">
                    <Input 
                      placeholder="Search articles..." 
                      className="w-64" 
                      data-testid="input-search-articles"
                    />
                    <Select defaultValue="all">
                      <SelectTrigger className="w-32" data-testid="select-filter-category">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All</SelectItem>
                        {categories.map((category) => category ? (
                          <SelectItem key={category} value={category}>{category}</SelectItem>
                        ) : null)}
                      </SelectContent>
                    </Select>
                  </div>
                </CardHeader>
                <CardContent>
                  {articles?.length === 0 ? (
                    <div className="text-center text-muted-foreground py-8" data-testid="text-no-articles">
                      <i className="fas fa-book text-4xl mb-4"></i>
                      <p className="text-lg mb-2">No articles yet</p>
                      <p>Add your first article or upload documents to get started</p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {articles?.map((article: any) => (
                        <div key={article.id} className="flex items-center justify-between p-3 bg-muted rounded-lg" data-testid={`card-article-${article.id}`}>
                          <div className="flex items-center space-x-3">
                            <i className="fas fa-file-alt text-primary"></i>
                            <div>
                              <p className="text-sm font-medium text-foreground">{article.title}</p>
                              <p className="text-xs text-muted-foreground">{article.category}</p>
                              <div className="flex items-center space-x-1 mt-1">
                                {article.tags?.slice(0, 2).map((tag: string) => (
                                  <Badge key={tag} variant="outline" className="text-xs">
                                    {tag}
                                  </Badge>
                                ))}
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center space-x-2">
                            <Badge 
                              variant={
                                article.status === 'active' ? 'default' :
                                article.status === 'draft' ? 'secondary' : 'outline'
                              }
                            >
                              {article.status}
                            </Badge>
                            <Button variant="ghost" size="sm" data-testid={`button-edit-article-${article.id}`}>
                              <i className="fas fa-edit"></i>
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>

            {/* Quick Actions */}
            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Quick Upload</CardTitle>
                </CardHeader>
                <CardContent>
                  <div 
                    className="border-2 border-dashed border-border rounded-lg p-6 text-center cursor-pointer hover:border-primary/50 transition-colors"
                    data-testid="dropzone-documents"
                  >
                    <i className="fas fa-cloud-upload-alt text-3xl text-muted-foreground mb-4"></i>
                    <p className="text-sm text-foreground mb-2">Drag and drop your files here</p>
                    <p className="text-xs text-muted-foreground mb-4">Supports PDF, DOC, TXT formats</p>
                    <Button variant="secondary" size="sm" data-testid="button-choose-files">
                      Choose Files
                    </Button>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>AI Processing Stats</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Documents processed</span>
                      <span className="text-foreground font-medium" data-testid="text-processed-docs">12</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Questions extracted</span>
                      <span className="text-foreground font-medium" data-testid="text-extracted-questions">89</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Auto-generated articles</span>
                      <span className="text-foreground font-medium" data-testid="text-auto-articles">45</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Processing accuracy</span>
                      <span className="text-green-600 font-medium" data-testid="text-processing-accuracy">94.2%</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
