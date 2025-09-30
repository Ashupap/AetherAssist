# AI-Powered Customer Support Chatbots SaaS

## Overview

This is a full-stack SaaS platform for building and deploying AI-powered customer support chatbots. The application enables businesses to create intelligent chatbots with natural language processing capabilities, customize conversation flows, manage knowledge bases, and monitor customer interactions in real-time. The platform supports omnichannel deployment, automated escalation to human agents, and comprehensive analytics for performance tracking.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture

**Framework**: React with TypeScript using Vite as the build tool and development server.

**UI Component System**: Utilizes shadcn/ui components built on Radix UI primitives with Tailwind CSS for styling. The design system follows a "new-york" style variant with a neutral color scheme and CSS variables for theming.

**Routing**: Client-side routing implemented with Wouter, providing a lightweight alternative to React Router.

**State Management**: TanStack Query (React Query) handles server state management, API calls, and caching. Query keys follow RESTful patterns (e.g., `['/api/chatbots']`).

**Form Handling**: React Hook Form with Zod validation through @hookform/resolvers for type-safe form management.

**Key Pages**:
- Landing page with authentication flow
- Dashboard for overview metrics
- Bot Builder for chatbot creation and configuration
- Knowledge Base management
- Live Chat interface with real-time conversations
- Analytics and reporting
- Escalations management
- Conversation history
- Settings

### Backend Architecture

**Framework**: Express.js server with TypeScript, using ESM module format.

**API Design**: RESTful API structure with routes organized by resource type (chatbots, conversations, knowledge base, escalations).

**Development/Production Split**: Vite middleware integrated in development mode for HMR; static file serving in production with built assets.

**Error Handling**: Centralized error middleware that normalizes error responses and provides consistent JSON error messages.

**Request Logging**: Custom middleware logs API requests with path, method, status code, duration, and response preview.

**WebSocket Support**: WebSocket server for real-time chat functionality, running alongside HTTP server.

### Database Architecture

**ORM**: Drizzle ORM configured for type-safe database operations with schema-first approach.

**Database Provider**: Neon Serverless PostgreSQL with WebSocket support for serverless environments.

**Connection Pooling**: Uses Neon's connection pooling with WebSocket constructor override for compatibility.

**Schema Location**: Shared schema definitions in `shared/schema.ts` for use across client and server.

**Migrations**: Drizzle Kit manages schema migrations with output to `./migrations` directory.

**Key Tables**:
- `users`: User profiles from authentication
- `sessions`: Server-side session storage for authentication
- `chatbots`: Chatbot configurations and personalities
- `conversationFlows`: Customizable conversation workflows
- `knowledgeBaseArticles`: Content for AI responses
- `conversations`: Customer interaction sessions
- `messages`: Individual chat messages with sentiment and confidence scores
- `escalations`: Cases requiring human intervention
- `extractedEntities`: Named entities extracted from messages (names, emails, phones, products, orders, organizations)
- `teams`: Team organizations with owner tracking
- `teamMembers`: Junction table for team membership with role-based access (admin, manager, agent)
- `teamChatbots`: Junction table for chatbot assignments to teams

### Authentication & Authorization

**Provider**: Replit Auth using OpenID Connect (OIDC) protocol.

**Strategy**: Passport.js with openid-client strategy for authentication flow.

**Session Management**: Express session with connect-pg-simple for PostgreSQL-backed session storage. Sessions persist for 7 days with httpOnly, secure cookies.

**User Model**: OIDC claims stored and synchronized with local user table. User information extracted from JWT claims (`req.user.claims.sub` for user ID).

**Protected Routes**: `isAuthenticated` middleware guards API endpoints requiring authentication.

**Session Security**: Session secret from environment variable; CSRF protection through httpOnly cookies.

**Role-Based Access Control (RBAC)**: Team-based permission system with four roles:
- **Owner**: Full control over team, can transfer ownership, delete team
- **Admin**: Can manage team settings, add/remove members, assign chatbots
- **Manager**: Can view team data and manage operational tasks
- **Agent**: Read-only access to team resources

**Permission Enforcement**: All team management endpoints validate user roles through `getUserTeamRole()` before allowing operations. Update operations use separate schemas that exclude privileged fields (e.g., `updateTeamSchema` omits `ownerId` to prevent privilege escalation).

### AI/NLP Integration

**Provider**: OpenAI API for natural language processing capabilities.

**Model**: Configured to use GPT-5 (per code comments indicating latest model as of August 2025).

**Core Functions**:
- `generateChatResponse`: Main chatbot response generation with context awareness, knowledge base integration, and personality customization
- `analyzeSentiment`: Analyzes customer message emotions, returns rating (1-5 scale) and confidence score (0-1). Integrated into chat flow and persisted with messages for analytics.
- `extractEntities`: Named entity recognition extracting names, emails, phone numbers, product IDs, order numbers, and organizations from customer messages. Entities stored in `extractedEntities` table linked to conversations and messages.
- `extractKnowledgeFromDocument`: Document processing for knowledge base, extracts questions, answers, and topics from uploaded documents

**Response Format**: Structured JSON responses including the message, escalation flag, and confidence score (0-1 scale).

**Personality System**: Chatbots configured with tone, style, helpfulness, and formality parameters that influence AI responses.

**Context Management**: Maintains last 5 messages for conversation context in API calls.

**Error Handling**: All OpenAI calls wrapped in try-catch with safe fallbacks (default responses, neutral sentiment, empty entities) to ensure service resilience even with API failures.

### Multilingual Support

**Language Detection**: Automatic detection of customer message language using OpenAI's GPT-5 model, returning ISO 639-1 language codes (en, es, fr, de, zh, ja, ar, hi, pt, ru, etc.).

**Translation System**: Real-time translation powered by OpenAI for seamless multilingual conversations:
- Customer messages translated from detected language to chatbot's default language for processing
- Bot responses translated back to customer's detected language
- Original and translated content stored separately for reference

**Configuration**: Per-chatbot language settings:
- `supportedLanguages`: Array of languages the chatbot can handle
- `defaultLanguage`: Primary language for internal processing and knowledge base
- `autoTranslate`: Toggle to enable/disable automatic translation

**Data Storage**: Language information tracked at multiple levels:
- Conversation level: `detectedLanguage` set on first message
- Message level: `detectedLanguage` and `originalContent` for each message

**Processing Flow**: All NLP operations (sentiment analysis, entity extraction) run on translated text to ensure consistency and accuracy across languages.

### Email Integration

**Email Service**: Escalation notification system using nodemailer for SMTP email delivery.

**Configuration**: Environment variable-based SMTP setup:
- `SMTP_HOST`: Mail server hostname
- `SMTP_PORT`: Mail server port (465 for SSL, others for TLS/STARTTLS)
- `SMTP_USER`: Authentication username
- `SMTP_PASS`: Authentication password
- `FROM_EMAIL`: Sender email address
- `FROM_NAME`: Sender display name

**Notification Triggers**:
- **Escalation Creation**: Automatic email sent when escalations are created (both manual and AI-triggered)
- **Status Updates**: Email notifications when escalation status changes (pending → in_progress → resolved)

**Email Content**:
- HTML and plain text versions for compatibility
- Priority badges (low/medium/high/urgent) with color coding
- Customer information and conversation details
- Direct links to escalation details in the application
- Professional responsive design optimized for mobile and desktop

**Error Handling**: Email failures are logged but don't block escalation creation or updates. The system operates normally even without email configuration.

### WhatsApp Integration

**Service Provider**: Twilio WhatsApp Business API for multi-channel messaging support.

**Configuration**: Environment variable-based setup:
- `TWILIO_ACCOUNT_SID`: Twilio account identifier
- `TWILIO_AUTH_TOKEN`: Authentication token for API calls
- `TWILIO_WHATSAPP_NUMBER`: WhatsApp Business phone number (format: +1234567890)

**Webhook Endpoint**: `/api/whatsapp/webhook/:chatbotId` receives incoming WhatsApp messages from Twilio.

**Message Flow**:
- **Incoming Messages**: Parsed from Twilio webhook, customer identified by phone number
- **Conversation Management**: Lookup or create conversations based on chatbot ID and customer phone
- **Full NLP Pipeline**: Language detection, translation, sentiment analysis, entity extraction
- **AI Response Generation**: Context-aware responses using knowledge base and personality settings
- **Outbound Messages**: Sent via Twilio API with translation to customer's language

**Features Supported**:
- Text messages with automatic language translation
- Sentiment tracking and entity extraction from WhatsApp conversations
- Automated workflow triggers based on message content
- Escalation creation for low-confidence responses
- Email notifications for WhatsApp-originated escalations

**Future Enhancements**: Twilio signature verification, async processing for webhook reliability, media message support.

### Facebook Messenger Integration

**Service Provider**: Meta's Facebook Messenger Platform API for social media messaging support.

**Configuration**: Environment variable-based setup:
- `FACEBOOK_PAGE_ACCESS_TOKEN`: Page access token from Facebook App Dashboard
- `FACEBOOK_VERIFY_TOKEN`: Custom verification token for webhook setup
- `FACEBOOK_APP_SECRET`: App secret for webhook signature verification (optional)

**Webhook Endpoints**:
- GET `/api/messenger/webhook`: Webhook verification for Facebook to confirm endpoint ownership
- POST `/api/messenger/webhook/:chatbotId`: Receives incoming Messenger messages

**Message Flow**:
- **Incoming Messages**: Parsed from Facebook webhook, customer identified by sender ID (PSID)
- **Conversation Management**: Lookup or create conversations based on chatbot ID and sender ID
- **Typing Indicators**: Visual feedback shown to users while bot processes message
- **Full NLP Pipeline**: Language detection, translation, sentiment analysis, entity extraction
- **AI Response Generation**: Context-aware responses using knowledge base and personality settings
- **Outbound Messages**: Sent via Facebook Graph API with translation to customer's language

**Features Supported**:
- Text messages with automatic language translation
- Typing indicators for improved user experience
- Sentiment tracking and entity extraction from Messenger conversations
- Automated workflow triggers based on message content
- Escalation creation for low-confidence responses
- Email notifications for Messenger-originated escalations
- Early webhook response to prevent timeout issues

**Future Enhancements**: POST webhook signature verification (X-Hub-Signature-256), idempotency checks using message IDs, echo message filtering to prevent loops, attachment and postback support.

## External Dependencies

### Third-Party Services

**Replit Platform Services**:
- Replit Auth (OIDC): User authentication and identity management
- Replit environment variables: `REPL_ID`, `REPLIT_DOMAINS`, `ISSUER_URL`
- Development tooling: Cartographer and dev banner plugins (dev mode only)

**OpenAI API**: 
- Natural language processing
- Chatbot response generation
- Sentiment analysis
- Knowledge extraction
- Requires `OPENAI_API_KEY` environment variable

**Neon Database**:
- Serverless PostgreSQL hosting
- WebSocket-based connections for edge compatibility
- Requires `DATABASE_URL` environment variable

### Development Dependencies

**Vite Plugins**:
- @vitejs/plugin-react: React Fast Refresh and JSX transformation
- @replit/vite-plugin-runtime-error-modal: Error overlay in development
- @replit/vite-plugin-cartographer: Development navigation aid
- @replit/vite-plugin-dev-banner: Development environment indicator

**Build Tools**:
- esbuild: Server-side bundling for production
- tsx: TypeScript execution for development server
- Drizzle Kit: Database schema management and migrations

### UI Component Libraries

**Radix UI Primitives**: Comprehensive set of accessible, unstyled components including dialogs, dropdowns, tooltips, forms, navigation, and data display components.

**Supporting Libraries**:
- Tailwind CSS: Utility-first styling
- class-variance-authority: Component variant management
- cmdk: Command palette interface
- react-day-picker: Date selection
- vaul: Drawer component
- lucide-react: Icon system

### Utility Libraries

- date-fns: Date manipulation and formatting
- nanoid: Unique ID generation
- memoizee: Function memoization for performance
- ws: WebSocket implementation for Node.js
- drizzle-zod: Zod schema generation from Drizzle tables