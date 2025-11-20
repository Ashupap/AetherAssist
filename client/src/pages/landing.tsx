import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export default function Landing() {
  const [, setLocation] = useLocation();

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border bg-card">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
              <i className="fas fa-robot text-primary-foreground text-lg"></i>
            </div>
            <h1 className="text-xl font-bold text-foreground">ChatBot Pro</h1>
          </div>
          <Button 
            onClick={() => setLocation('/login')}
            data-testid="button-login"
          >
            Sign In
          </Button>
        </div>
      </header>

      {/* Hero Section */}
      <section className="py-20 px-4">
        <div className="container mx-auto text-center">
          <h2 className="text-5xl font-bold text-foreground mb-6">
            AI-Powered Customer Support
            <br />
            <span className="text-primary">Made Simple</span>
          </h2>
          <p className="text-xl text-muted-foreground mb-8 max-w-3xl mx-auto">
            Build intelligent chatbots that understand your customers, provide instant support, 
            and seamlessly escalate complex issues to your team. No coding required.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button 
              size="lg" 
              onClick={() => setLocation('/register')}
              data-testid="button-get-started"
            >
              Get Started Free
              <i className="fas fa-arrow-right ml-2"></i>
            </Button>
            <Button variant="outline" size="lg" data-testid="button-learn-more">
              Learn More
            </Button>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 px-4 bg-muted/30">
        <div className="container mx-auto">
          <div className="text-center mb-16">
            <h3 className="text-3xl font-bold text-foreground mb-4">
              Everything you need to automate customer support
            </h3>
            <p className="text-lg text-muted-foreground">
              Powerful features designed to help businesses of all sizes deliver exceptional customer service
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            <Card>
              <CardContent className="p-6">
                <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center mb-4">
                  <i className="fas fa-cogs text-blue-600 text-xl"></i>
                </div>
                <h4 className="text-xl font-semibold text-foreground mb-3">Drag & Drop Builder</h4>
                <p className="text-muted-foreground">
                  Create sophisticated conversation flows with our intuitive visual builder. 
                  No technical skills required.
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center mb-4">
                  <i className="fas fa-brain text-green-600 text-xl"></i>
                </div>
                <h4 className="text-xl font-semibold text-foreground mb-3">AI-Powered Responses</h4>
                <p className="text-muted-foreground">
                  Leverage advanced AI to understand customer intent and provide accurate, 
                  contextual responses automatically.
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center mb-4">
                  <i className="fas fa-book text-purple-600 text-xl"></i>
                </div>
                <h4 className="text-xl font-semibold text-foreground mb-3">Knowledge Base</h4>
                <p className="text-muted-foreground">
                  Upload your FAQs and documentation. AI automatically extracts knowledge 
                  to power your chatbot responses.
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="w-12 h-12 bg-yellow-100 rounded-lg flex items-center justify-center mb-4">
                  <i className="fas fa-comments text-yellow-600 text-xl"></i>
                </div>
                <h4 className="text-xl font-semibold text-foreground mb-3">Live Chat Widget</h4>
                <p className="text-muted-foreground">
                  Embed our customizable chat widget on any website. 
                  Seamlessly blend with your brand design.
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="w-12 h-12 bg-red-100 rounded-lg flex items-center justify-center mb-4">
                  <i className="fas fa-exclamation-triangle text-red-600 text-xl"></i>
                </div>
                <h4 className="text-xl font-semibold text-foreground mb-3">Smart Escalations</h4>
                <p className="text-muted-foreground">
                  Automatically flag complex queries for human review. 
                  Never lose a customer to an unanswered question.
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="w-12 h-12 bg-indigo-100 rounded-lg flex items-center justify-center mb-4">
                  <i className="fas fa-chart-bar text-indigo-600 text-xl"></i>
                </div>
                <h4 className="text-xl font-semibold text-foreground mb-3">Analytics Dashboard</h4>
                <p className="text-muted-foreground">
                  Track performance metrics, customer satisfaction, and identify 
                  improvement opportunities with detailed analytics.
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 px-4">
        <div className="container mx-auto text-center">
          <div className="max-w-3xl mx-auto">
            <h3 className="text-4xl font-bold text-foreground mb-6">
              Ready to transform your customer support?
            </h3>
            <p className="text-xl text-muted-foreground mb-8">
              Join thousands of businesses already using ChatBot Pro to deliver 
              exceptional customer experiences 24/7.
            </p>
            <Button 
              size="lg" 
              onClick={() => window.location.href = '/api/login'}
              data-testid="button-start-free-trial"
            >
              Start Your Free Trial
              <i className="fas fa-arrow-right ml-2"></i>
            </Button>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border bg-card py-12 px-4">
        <div className="container mx-auto text-center">
          <div className="flex items-center justify-center space-x-3 mb-4">
            <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
              <i className="fas fa-robot text-primary-foreground text-lg"></i>
            </div>
            <h1 className="text-xl font-bold text-foreground">ChatBot Pro</h1>
          </div>
          <p className="text-muted-foreground">
            © 2025 ChatBot Pro. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}
