# Mental Health Therapist Dashboard - Design Guidelines

## Design Approach
**Selected Approach:** Healthcare-Focused Professional Dashboard
- Drawing inspiration from healthcare dashboards like Headspace for Clinicians and healthcare management systems
- Prioritizing calm, trust-building aesthetics appropriate for mental health practice in Mexican market
- Focus on readability, accessibility, and reducing cognitive load for busy practitioners

## Core Design Principles
1. **Calming Professionalism:** Soft, therapeutic color palette that builds trust
2. **Cultural Sensitivity:** Spanish-first design with Mexican healthcare context
3. **Clarity Over Decoration:** Information hierarchy that supports quick decision-making
4. **Mobile Accessibility:** Primary use case is mobile/tablet for on-the-go therapists

## Color Palette

### Primary Colors (Light Mode)
- **Primary Blue:** 210 55% 65% - Headers, active states, primary actions
- **Accent Green:** 150 40% 60% - Success states, confirmed appointments
- **Neutral Background:** 210 20% 98% - Main background
- **Card Background:** 0 0% 100% - White cards with subtle shadows

### Status Colors
- **Confirmada (Confirmed):** 150 40% 55% - Calming green
- **Pendiente (Pending):** 45 90% 60% - Warm amber for attention
- **Por Pagar (Payment Due):** 25 85% 60% - Orange for action needed

### Gradients
- **Header Gradient:** Subtle blue-to-teal gradient (210 55% 65% to 180 45% 60%)

## Typography
- **Primary Font:** Inter or Roboto (via Google Fonts CDN)
- **Header:** 24px, semibold (600), color matching primary blue
- **Subheader:** 18px, medium (500)
- **Body Text:** 15px, regular (400), neutral gray (0 0% 25%)
- **Stats/Numbers:** 32px, bold (700) for emphasis
- **Navigation Labels:** 12px, medium (500)

## Layout System
**Spacing Units:** Consistent use of Tailwind units: 2, 3, 4, 6, 8, 12, 16
- **Screen Padding:** px-4 (mobile), px-6 (tablet+)
- **Card Spacing:** p-6 for content, gap-4 between elements
- **Section Margins:** mb-6 between major sections
- **Safe Area:** pb-24 to account for bottom navigation

## Component Specifications

### Header Section
- Gradient background (blue to teal)
- White text for contrast
- Welcome message: text-xl font-semibold
- Date: text-sm opacity-90
- Padding: pt-12 pb-8 px-4

### Today's Appointments Card
- White background with shadow-md
- Rounded corners: rounded-xl
- Title with badge count (blue background, white text)
- Each appointment row:
  - Client name: font-semibold, text-base
  - Time: text-primary, text-sm
  - Session type: text-xs, background pill with soft color
  - Status indicator: colored pill with icon
- "Ver Calendario Completo" link in primary blue

### Quick Stats Cards
- Three horizontal cards in grid
- Each card: rounded-lg, shadow-sm, p-4
- Icon (top): 24x24, primary color
- Number: text-2xl, font-bold
- Label: text-xs, text-gray-600
- Light background tint matching card theme

### Bottom Navigation
- Fixed position: bottom-0
- White background with shadow-lg
- Safe area padding: pb-safe
- Four items with icons + labels
- Active state: Primary blue color
- Inactive: Neutral gray
- Icon size: 24x24, label: text-xs

## Responsive Behavior
- **Mobile (<640px):** Single column, full-width cards
- **Tablet (640px+):** Stats can display in 3-column grid
- **Touch Targets:** Minimum 44x44px for all interactive elements

## Accessibility
- **Color Contrast:** WCAG AA compliant (4.5:1 for text)
- **Spanish Language:** All content in Mexican Spanish
- **Focus States:** Visible focus rings for keyboard navigation
- **Status Indicators:** Color + icon/text (not color-only)

## Cultural Considerations
- Use of formal "Dr./Dra." titles in welcome message
- Mexican currency format: "$8,450 MXN"
- 12-hour time format preferred: "10:00 AM"
- Warm, respectful tone in all copy

## Images
No hero images required - this is a functional dashboard. Focus on clean data presentation with optional subtle decorative icons for stats cards.