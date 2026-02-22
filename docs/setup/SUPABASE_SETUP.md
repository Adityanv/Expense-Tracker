# Supabase Database Setup

## Running the Subscriptions Migration

To enable subscriptions functionality, you need to run the SQL migrations in your Supabase database.

### Steps:

1. **Open Supabase Dashboard**
   - Go to https://supabase.com/dashboard
   - Select your project

2. **Run the Initial Migration** (New Databases)
   - Navigate to the SQL Editor
   - Copy the contents of `sql/002_subscriptions.sql`
   - Paste it into the SQL Editor
   - Click "Run" to execute the migration

3. **Run the Subscription Type Migration** (If you already ran 002)
   - Navigate to the SQL Editor
   - Copy the contents of `sql/003_add_subscription_type.sql`
   - Paste it into the SQL Editor
   - Click "Run" to add the subscription_type column

4. **Verify the Migration**
   - Go to the "Table Editor"
   - You should see a new table called `subscriptions`
   - The table should have the following columns:
     - `id` (uuid, primary key)
     - `user_id` (uuid, foreign key to profiles)
     - `name` (text)
     - `amount` (numeric)
     - `currency` (text, default: 'INR')
     - `category` (text)
     - `subscription_type` (text, 'Monthly' or 'Yearly')
     - `payment_date` (date)
     - `created_at` (timestamp)
     - `updated_at` (timestamp)

5. **Test the Functionality**
   - Navigate to `/dashboard/subscriptions` in your app
   - Add a new subscription
   - The subscription should be saved to the database
   - The total should appear on the main dashboard

## What the Migration Creates

- **Table**: `public.subscriptions`
- **Indexes**: 
  - `subscriptions_user_idx` (on user_id)
  - `subscriptions_payment_date_idx` (on payment_date)
- **RLS Policies**: 
  - Users can only view their own subscriptions
  - Users can only insert/update/delete their own subscriptions
- **Trigger**: Automatically updates `updated_at` timestamp on row updates

## Troubleshooting

### "relation 'subscriptions' does not exist"
This means the migration hasn't been run yet. Follow the steps above to run the migration.

### "permission denied for table subscriptions"
This means the RLS policies weren't created properly. Re-run the migration or check your user authentication.

### "Failed to load subscriptions"
Check the browser console for detailed error messages. Ensure you're logged in and have a valid session.
