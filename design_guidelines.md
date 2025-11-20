# Design Guidelines: AI Customer Support SaaS Platform

## Design Approach: Modern SaaS Dashboard System

**Primary References**: Linear (clean hierarchy), Stripe (professional polish), Intercom (conversational UX)

**Design Philosophy**: Professional minimalism with intelligent data presentation. Prioritize clarity over decoration, utilize whitespace strategically, and create visual confidence through precise typography and layout discipline.

## Typography System

**Font Stack**: 
- Primary: Inter (via Google Fonts) - all weights 400, 500, 600, 700
- Monospace: JetBrains Mono - for code snippets, API keys, technical data

**Hierarchy**:
- Hero/Landing H1: text-5xl/text-6xl, font-bold, tracking-tight
- Dashboard H1: text-3xl, font-semibold
- Section Headers: text-2xl, font-semibold
- Card Titles: text-lg, font-semibold
- Body: text-base, font-normal
- Captions/Metadata: text-sm, font-medium
- Labels: text-xs, font-medium, uppercase, tracking-wide

## Layout & Spacing Framework

**Spacing Primitives**: Tailwind units of 1, 2, 4, 6, 8, 12, 16, 24, 32
- Micro spacing (elements): 1, 2, 4
- Component padding: 4, 6, 8
- Section spacing: 12, 16, 24
- Page margins: 32

**Container Strategy**:
- Dashboard content: max-w-7xl mx-auto px-8
- Marketing pages: max-w-6xl mx-auto px-6
- Forms/Settings: max-w-2xl
- Full-width dashboards with sidebar: No max-width constraints

## Core Components

### Navigation
**Dashboard Sidebar** (fixed, h-screen):
- Width: w-64
- Logo area: h-16 with p-6
- Navigation items: py-3 px-6, text-sm font-medium
- Active state: Emphasized with subtle background treatment
- Collapsible on mobile: Overlay with backdrop blur

**Top Bar** (sticky):
- Height: h-16
- Contains: Breadcrumbs (left), Search, User menu, Notifications (right)
- Border bottom separator

### Dashboard Cards
**Stat Cards** (grid-cols-1 md:grid-cols-2 lg:grid-cols-4):
- Padding: p-6
- Rounded: rounded-xl
- Border: border with subtle shadow
- Icon: 40x40px top-left
- Metric: text-3xl font-bold
- Label: text-sm
- Trend indicator: text-sm with arrow icon

**Chart Cards**:
- Padding: p-8
- Rounded: rounded-xl
- Header section: Title + time range selector
- Chart area: min-h-80
- Use Chart.js or Recharts for visualizations

### Data Tables
- Padding: p-6 for container
- Header row: Sticky, font-semibold, text-sm, uppercase, tracking-wide
- Cell padding: py-4 px-6
- Striped rows or hover states for readability
- Action buttons: Right-aligned, icon-based
- Pagination: Bottom-centered with counts

### Forms & Inputs
**Input Fields**:
- Height: h-11
- Padding: px-4
- Rounded: rounded-lg
- Border focus state with ring
- Label: text-sm font-medium, mb-2
- Helper text: text-xs, mt-1

**Buttons**:
- Primary: h-11, px-6, rounded-lg, font-semibold
- Secondary: Same with border variant
- Small: h-9, px-4, text-sm
- Icon buttons: Squared sizing (40x40px, 32x32px)
- **Hero/Image Overlays**: Add backdrop-blur-lg bg-white/10 treatment

### Chatbot Preview Component
**Live Chat Interface** (showcase on dashboard):
- Container: max-w-md, rounded-2xl
- Messages: Alternating alignment
- User messages: Right-aligned, distinct treatment
- Bot messages: Left-aligned with avatar (32x32px)
- Input area: Rounded-full with icon button
- Timestamp: text-xs

## Marketing/Landing Pages

### Hero Section
**Layout**: 
- Full-width container, py-24 md:py-32
- Two-column grid (lg:grid-cols-2, gap-16)
- Left: Headline (text-5xl/6xl, font-bold) + subheading (text-xl) + dual CTAs (primary + secondary button, gap-4)
- Right: **Large Hero Image** - Screenshot of dashboard interface or chatbot in action, rounded-2xl with shadow-2xl

### Feature Sections
**Grid Layout** (grid-cols-1 md:grid-cols-3, gap-8):
- Icon: 48x48px, mb-4
- Title: text-xl font-semibold, mb-2
- Description: text-base
- Optional link: text-sm font-medium with arrow

### Integration/Logo Wall
- Grid: grid-cols-2 md:grid-cols-4 lg:grid-cols-6
- Logo containers: grayscale filter with opacity, hover removes filter
- Padding: p-8 per cell

### Testimonials
**Card Layout** (grid-cols-1 md:grid-cols-2 lg:grid-cols-3):
- Quote: text-base, mb-4
- Avatar: 48x48px rounded-full
- Name/Role: text-sm font-semibold / text-xs

### Pricing Table
**Cards** (grid-cols-1 md:grid-cols-3):
- Popular plan: Scale transform + distinct border
- Price: text-4xl font-bold
- Features: Checkmark list, py-2 per item
- CTA button: Full-width

## Images Strategy

**Hero Section**: YES - Large hero image required
- **Primary Hero**: Dashboard screenshot showing clean interface, data visualization, and chatbot preview (right column, min 600px width)
- **Secondary Features**: Chatbot conversation examples, analytics graphs, integration screenshots (use throughout feature sections)
- **Testimonial Headshots**: Client photos (48x48px rounded-full)
- **Integration Logos**: Partner/platform logos (grayscale treatment)

**Image Placement**:
- Hero: Right column of two-column layout
- Feature deep-dive sections: Alternate left/right for visual rhythm
- Dashboard mockups: Full-width sections between content blocks
- All images: rounded-xl or rounded-2xl, with shadow treatments

## Special Considerations

**Empty States**: Provide helpful illustrations + action prompts when no data exists
**Loading States**: Skeleton screens matching component structure
**Badges**: Rounded-full, px-3, py-1, text-xs font-medium for status indicators
**Tooltips**: Small, rounded-lg, max-w-xs, with arrow pointers
**Modals**: max-w-2xl, rounded-2xl, p-8, with backdrop blur

**Accessibility**: Maintain WCAG AA contrast ratios, focus states on all interactive elements, semantic HTML structure throughout.