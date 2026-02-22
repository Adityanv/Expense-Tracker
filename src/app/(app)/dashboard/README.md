# Dashboard Structure

This directory contains the main dashboard and all widget detail pages.

## File Organization

```
dashboard/
├── README.md                    # This file
├── page.tsx                     # Dashboard container/layout
├── overview.tsx                 # Main dashboard component with widgets
├── available/page.tsx           # Available balance detail page
├── expense/page.tsx             # Expense detail page
├── income/page.tsx              # Income detail page
├── investments/page.tsx         # Investments detail page
├── owed-by-you/page.tsx        # Debts you owe detail page
├── owed-to-you/page.tsx        # Receivables detail page
├── saved/page.tsx               # Saved amount detail page
├── savings/page.tsx             # Savings detail page
├── subscriptions/page.tsx       # Subscriptions detail page
└── trends/page.tsx              # Financial trends detail page
```

## Coding Standards

### Page Structure
Each widget detail page follows this structure:
1. **Header**: Page title with back button to dashboard
2. **Main Content Card**: Primary widget information
3. **Additional Sections**: Future features and related information

### Component Guidelines
- All pages use `"use client"` directive for client-side interactivity
- Import shared UI components from `@/components/ui`
- Use Next.js `Link` for navigation
- Follow Tailwind CSS utility-first approach
- Maintain consistent spacing with gap utilities

### Navigation
- All pages include a back button linking to `/dashboard`
- Sidebar menu provides quick access to all widgets
- Menu automatically closes after navigation

### Styling
- Uses Tailwind CSS classes for all styling
- No separate CSS files needed (utility-first approach)
- Consistent color scheme using theme variables
- Responsive design with mobile-first approach

## Future Enhancements

Each widget page is a placeholder with planned features documented in the UI.
Developers should expand each page with:
- Real data integration
- Interactive charts and visualizations
- CRUD operations for relevant data
- Filtering and sorting capabilities
- Export functionality where applicable
