import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface ChatWidgetProps {
  chatbot: any;
  settings: {
    themeColor: string;
    welcomeMessage: string;
    showOnMobile: boolean;
    autoOpen: boolean;
  };
  isPreview?: boolean;
}

interface Message {
  id: string;
  sender: 'bot' | 'customer';
  content: string;
  timestamp: Date;
}

export default function ChatWidget({ chatbot, settings, isPreview = false }: ChatWidgetProps) {
  const [isOpen, setIsOpen] = useState(settings.autoOpen || isPreview);
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      sender: 'bot',
      content: settings.welcomeMessage,
      timestamp: new Date(),
    },
  ]);
  const [inputValue, setInputValue] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const sendMessage = async () => {
    if (!inputValue.trim() || !chatbot) return;

    const customerMessage: Message = {
      id: Date.now().toString(),
      sender: 'customer',
      content: inputValue,
      timestamp: new Date(),
    };

    setMessages(prev => [...prev, customerMessage]);
    setInputValue('');
    setIsTyping(true);

    try {
      // In preview mode, simulate a response
      if (isPreview) {
        setTimeout(() => {
          const botMessage: Message = {
            id: (Date.now() + 1).toString(),
            sender: 'bot',
            content: "This is a preview response. In the live widget, I'll provide intelligent AI-powered answers based on your knowledge base.",
            timestamp: new Date(),
          };
          setMessages(prev => [...prev, botMessage]);
          setIsTyping(false);
        }, 1500);
        return;
      }

      // Real API call for live widget
      const response = await fetch(`/api/chat/${chatbot.id}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          message: inputValue,
          conversationId,
        }),
      });

      const data = await response.json();
      
      if (!conversationId) {
        setConversationId(data.conversationId);
      }

      const botMessage: Message = {
        id: (Date.now() + 1).toString(),
        sender: 'bot',
        content: data.response,
        timestamp: new Date(),
      };

      setMessages(prev => [...prev, botMessage]);
    } catch (error) {
      console.error('Chat error:', error);
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        sender: 'bot',
        content: "I'm sorry, I'm experiencing technical difficulties. Please try again.",
        timestamp: new Date(),
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsTyping(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  if (!isOpen) {
    return (
      <button
        onClick={() => setIsOpen(true)}
        className="w-14 h-14 rounded-full flex items-center justify-center text-white shadow-lg hover:scale-105 transition-transform"
        style={{ backgroundColor: settings.themeColor }}
        data-testid="chat-widget-toggle"
      >
        <i className="fas fa-comments text-xl"></i>
      </button>
    );
  }

  return (
    <div className="bg-card border border-border rounded-lg shadow-lg w-80 h-96 flex flex-col" data-testid="chat-widget-open">
      {/* Header */}
      <div 
        className="p-4 rounded-t-lg flex items-center justify-between text-white"
        style={{ backgroundColor: settings.themeColor }}
      >
        <div className="flex items-center space-x-2">
          <div className="w-8 h-8 bg-white rounded-full flex items-center justify-center">
            <i className="fas fa-robot" style={{ color: settings.themeColor }}></i>
          </div>
          <span className="font-medium">{chatbot?.name || 'Support Assistant'}</span>
        </div>
        {!isPreview && (
          <button 
            onClick={() => setIsOpen(false)}
            className="text-white hover:text-gray-200 transition-colors"
            data-testid="chat-widget-close"
          >
            <i className="fas fa-times"></i>
          </button>
        )}
      </div>

      {/* Messages */}
      <div className="flex-1 p-4 overflow-y-auto space-y-3" data-testid="chat-messages">
        {messages.map((message) => (
          <div key={message.id} className={`flex ${message.sender === 'customer' ? 'justify-end' : 'justify-start'}`}>
            <div
              className={`max-w-xs px-3 py-2 rounded-lg text-sm ${
                message.sender === 'customer'
                  ? 'text-white'
                  : 'bg-muted text-foreground'
              }`}
              style={message.sender === 'customer' ? { backgroundColor: settings.themeColor } : {}}
            >
              {message.content}
            </div>
          </div>
        ))}
        
        {isTyping && (
          <div className="flex justify-start">
            <div className="bg-muted text-foreground px-3 py-2 rounded-lg text-sm">
              <i className="fas fa-circle animate-pulse"></i>
              <i className="fas fa-circle animate-pulse mx-1"></i>
              <i className="fas fa-circle animate-pulse"></i>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="p-4 border-t border-border">
        <div className="flex items-center space-x-2">
          <Input
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="Type your message..."
            className="flex-1"
            data-testid="chat-input"
          />
          <Button 
            onClick={sendMessage}
            disabled={!inputValue.trim() || isTyping}
            size="sm"
            style={{ backgroundColor: settings.themeColor }}
            data-testid="chat-send-button"
          >
            <i className="fas fa-paper-plane"></i>
          </Button>
        </div>
      </div>
    </div>
  );
}
