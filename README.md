# 💰 Expense Dashboard

A comprehensive personal finance management application built with Next.js, TypeScript, and Supabase.

## ✨ Features

- 💸 **Income & Expense Tracking** - Record and categorize all financial transactions
- 💳 **Subscription Management** - Track recurring monthly/yearly subscriptions
- 🎯 **Savings Goals** - Set targets and monitor progress
- 💼 **Debt Management** - Track money you owe and money owed to you
- 📊 **Budget Allocation** - Allocate specific amounts to different categories
- 📈 **Trends & Analytics** - Visualize spending patterns over time
- 🔄 **Recurring Transactions** - Automatic tracking of regular income/expenses
- 🎨 **Modern UI** - Clean, responsive design with smooth animations

## 🚀 Quick Start

### Prerequisites

- Node.js 18+ 
- npm/yarn/pnpm
- Supabase account

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd expense-dashboard
   ```

2. **Install dependencies**
   ```bash
   npm install
   # or
   yarn install
   ```

3. **Set up environment variables**
   
   Create a `.env.local` file in the root directory:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=your-supabase-url
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
   ```

4. **Run database migrations**
   
   Execute SQL files in `/sql/` folder in order (001, 002, ... 016) in your Supabase SQL editor.

5. **Start the development server**
   ```bash
   npm run dev
   ```

6. **Open the application**
   
   Navigate to [http://localhost:3000](http://localhost:3000)

## 📚 Documentation

Comprehensive documentation is available in the `/docs` folder:

- **[Setup Guides](/docs/setup)** - Installation and configuration
- **[Feature Docs](/docs/features)** - Detailed feature documentation
- **[UX Guides](/docs/ux)** - UI/UX improvements and patterns
- **[Fix Logs](/docs/fixes)** - Bug fixes and troubleshooting

**Start here:** [Documentation Index](/docs/INDEX.md)

## 🗂️ Project Structure

```
expense-dashboard/
├── src/
│   ├── app/              # Next.js app directory
│   │   ├── (app)/       # Authenticated routes
│   │   │   └── dashboard/
│   │   │       ├── income/
│   │   │       ├── expense/
│   │   │       ├── subscriptions/
│   │   │       ├── savings/
│   │   │       ├── available/
│   │   │       └── ...
│   │   └── (auth)/      # Authentication routes
│   ├── components/      # Reusable components
│   └── lib/            # Utilities and helpers
├── sql/                # Database migrations (run in order)
├── docs/               # Project documentation
│   ├── setup/
│   ├── features/
│   ├── ux/
│   └── fixes/
└── public/            # Static assets
```

## 🛠️ Tech Stack

- **Frontend:** Next.js 14 (App Router), React, TypeScript
- **Styling:** Tailwind CSS, shadcn/ui components
- **Backend:** Supabase (PostgreSQL + Auth)
- **State Management:** React Hooks
- **Icons:** Lucide React

## 🎯 Key Features Explained

### Budget Allocation System
Set exact amounts (not percentages) for:
- Savings
- Investments  
- Debt Repayment
- Monthly Expenses

Track usage and remaining allocation in real-time.

### Debt Management
- Track debts you owe (Owed by You)
- Track debts owed to you (Owed to You)
- Automatic expense/income creation on settlement
- Allocation tracking for debt repayment

### Savings Goals
- Set target amounts and dates
- Track contributions
- Visual progress indicators
- Completion history

### Smart Dashboard
- Clickable widgets with detailed modals
- Real-time financial overview
- Interactive charts and trends
- Quick navigation to all features

## 🔧 Development

### Available Scripts

```bash
# Start development server
npm run dev

# Build for production
npm run build

# Start production server
npm start

# Run linter
npm run lint
```

### Database Migrations

Migrations are located in `/sql/` and should be run in numerical order:

1. `001_init.sql` - Initial schema
2. `002_expense_recurring_fields.sql` - Recurring expenses
3. ...
4. `016_amount_based_allocation.sql` - Latest: Amount-based allocation

## 📖 Recent Updates

### November 2024
- ✅ Transformed allocation from percentage to amount-based
- ✅ Added Expenses allocation category (4th category)
- ✅ Implemented dashboard modals for Income/Expense/Available
- ✅ Applied scrollable table layouts across all pages
- ✅ Added loading animations
- ✅ Organized documentation into `/docs` folder
## 🤝 Contributing

1. Read the documentation in `/docs`
2. Follow existing code patterns
3. Add migrations for database changes
4. Document new features
5. Test thoroughly

## For Recruiters / Developer Notes

See `README.DEV.md`.
