# AI-Powered Customer Support Chatbots SaaS

## Overview
This SaaS platform provides tools for businesses to build, deploy, and manage AI-powered customer support chatbots. It offers natural language processing, customizable conversation flows, knowledge base management, real-time customer interaction monitoring, and comprehensive analytics. The platform supports omnichannel deployment and automated escalation to human agents, aiming to enhance customer service efficiency and effectiveness.

## User Preferences
Preferred communication style: Simple, everyday language.

## System Architecture

### UI/UX Decisions
The frontend uses React with TypeScript and Vite. It features `shadcn/ui` components built on Radix UI, styled with Tailwind CSS, following a "new-york" design variant with a neutral color scheme and CSS variables for theming. Client-side routing is handled by Wouter, and state management for server data uses TanStack Query. Forms are managed with React Hook Form and Zod for validation. The Dashboard component follows React hooks rules with all hooks called before any conditional returns, preventing hooks order violations. Analytics visualizations use Recharts for the conversation volume LineChart with real data or sample fallback.

### Technical Implementations
The backend is an Express.js server with TypeScript, using an ESM module format and a RESTful API design. It incorporates centralized error handling, custom request logging, and a comprehensive structured logging system for webhook operations, including metrics tracking and an analytics API. Real-time chat functionality is provided via a WebSocket server.

The database uses Neon Serverless PostgreSQL with Drizzle ORM for type-safe operations and schema migrations. Key tables include `users`, `chatbots`, `conversationFlows`, `knowledgeBaseArticles`, `conversations`, `messages`, `escalations`, `extractedEntities`, `teams`, and `teamMembers`.

Authentication uses a custom email/password system with bcrypt hashing (cost factor 12) and PostgreSQL-backed session storage via connect-pg-simple. Key security features include:
- Email verification required for new accounts (tokens stored in users table)
- Refresh token rotation for "Remember Me" functionality (7-day expiry)
- Rate limiting (5 attempts per 15 minutes) and account lockout (30 minutes after 5 failed attempts)
- Secure session cookies (httpOnly, sameSite=strict, secure in production)
- Password requirements: 8+ characters with uppercase, lowercase, number, and special character
All protected routes use `req.session.userId` for user identification. The custom auth middleware is defined in `server/customAuth.ts`.

Role-Based Access Control (RBAC) is implemented with `Owner`, `Admin`, `Manager`, and `Agent` roles, enforcing permissions at the team level. The requireTeamRole middleware validates team membership via storage.getUserTeamRole(userId, teamId), preventing cross-team privilege escalation. POST /api/teams allows any authenticated user to create teams (no RBAC), while PUT/DELETE /api/teams/:id and team member management routes require team membership validation.

AI/NLP integration uses a multi-provider architecture supporting OpenAI (GPT-5, GPT-4.1), Google Gemini (2.5 Pro, Flash), and Anthropic Claude (Opus 4.1, Sonnet 4.5). The `server/aiService.ts` implements a unified `AIProvider` interface with provider-specific adapters and an `AIOrchestrator` for fallback management. Users can configure default and fallback providers via the "AI & Models" tab in Settings. Per-chatbot overrides are supported via `aiProvider` and `aiModel` fields. The `aiSettings` table stores user-level AI configuration including enabled providers, API keys (encrypted), and fallback chains. Features include chat response generation, sentiment analysis, named entity recognition, language detection, and translation.

Multilingual support is provided through OpenAI for automatic language detection and real-time translation, allowing chatbots to process and respond in multiple languages while storing original and translated content.

Email integration uses Nodemailer for sending escalation notifications, status updates, and includes professional HTML/plain text templates.

WhatsApp integration utilizes the Twilio WhatsApp Business API for incoming and outgoing messages, applying the full NLP pipeline (language detection, translation, sentiment, entity extraction) to WhatsApp conversations.

Facebook Messenger integration uses Meta's Facebook Messenger Platform API, supporting incoming messages, typing indicators, the full NLP pipeline, and outbound messages, with early webhook responses to prevent timeouts.

### System Design Choices
The architecture emphasizes modularity, scalability, and resilience. Backend and frontend are separated, utilizing modern frameworks and build tools. Database schema is shared and type-safe. Authentication and authorization are robust, supporting RBAC. AI services are integrated with comprehensive error handling and fallback mechanisms. Omnichannel support is designed to be extensible, with dedicated integrations for WhatsApp and Messenger. Logging and monitoring are built-in for operational visibility, especially for webhooks.

## External Dependencies

### Third-Party Services
*   **Replit Platform Services**: Replit environment variables for configuration.
*   **OpenAI API**: Natural language processing, chatbot response generation, sentiment analysis, knowledge extraction.
*   **Google Generative AI API**: Alternative AI provider supporting Gemini 2.5 Pro and Flash models.
*   **Anthropic Claude API**: Alternative AI provider supporting Claude Opus 4.1 and Sonnet 4.5 models.
*   **Neon Database**: Serverless PostgreSQL hosting with WebSocket-based connections.
*   **Twilio WhatsApp Business API**: WhatsApp messaging integration.
*   **Meta's Facebook Messenger Platform API**: Facebook Messenger integration.
*   **Nodemailer**: Email sending service.

### Development Dependencies
*   **Vite**: Frontend build tool and development server.
*   **Drizzle Kit**: Database schema management and migrations.
*   **esbuild**: Server-side bundling.
*   **tsx**: TypeScript execution.

### UI Component Libraries
*   **Radix UI Primitives**: Accessible UI components.
*   **shadcn/ui**: Component library built on Radix UI.
*   **Tailwind CSS**: Utility-first CSS framework.

### Utility Libraries
*   **date-fns**: Date manipulation.
*   **nanoid**: Unique ID generation.
*   **memoizee**: Function memoization.
*   **ws**: WebSocket implementation for Node.js.
*   **drizzle-zod**: Zod schema generation from Drizzle.