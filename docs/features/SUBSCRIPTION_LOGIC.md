# Subscription Logic Documentation

## Overview
The subscription system tracks recurring payments with two types: **Monthly** and **Yearly**. Each subscription has a start date and payment date that determine when charges occur.

## Subscription Types

### Monthly Subscriptions
- **Frequency**: Payment deducted every month on the payment date
- **Created On**: User selects the month and year when subscription started
- **Payment Date**: The day of each month when payment is deducted
- **Example**: Netflix ₹500/month, started Jan 2024, payment day = 5th
  - Payment on: Jan 5, Feb 5, Mar 5, Apr 5, etc.

### Yearly Subscriptions
- **Frequency**: Payment deducted once per year on the payment date
- **Created On**: User selects the year when subscription started (month/day from payment date)
- **Payment Date**: The specific date each year when payment is deducted
- **Example**: Amazon Prime ₹1200/year, started 2023, payment date = Jun 15
  - Payment on: Jun 15 2023, Jun 15 2024, Jun 15 2025, etc.

## Dashboard Calculations

### Monthly Range (Current Month)
Shows subscription costs for the current month only.

**Monthly Subscriptions:**
- ✅ Include if: Payment day ≤ current day AND subscription started before/during current month
- ❌ Exclude if: Payment day > current day (not yet paid this month)

**Yearly Subscriptions:**
- ✅ Include if: Payment month = current month AND payment day ≤ current day AND subscription started
- ❌ Exclude if: Payment month ≠ current month (paid in different month)

**Example (Today: Nov 12, 2024):**
- Netflix ₹500/month (started Jan 2024, payment day = 5): **₹500** ✅ (day 5 passed)
- Spotify ₹100/month (started Jan 2024, payment day = 20): **₹0** ❌ (day 20 not yet)
- Prime ₹1200/year (started 2023, payment = Jun 15): **₹0** ❌ (paid in June)
- Office365 ₹2400/year (started 2022, payment = Nov 10): **₹2400** ✅ (paid Nov 10)

**Total: ₹2,900**

### Year Range (Current Year)
Shows total subscription costs for the current year to date.

**Monthly Subscriptions:**
- Count number of months in current year where:
  - Subscription was active (started before/during that month)
  - Payment day has passed in that month
- Multiply monthly amount × months counted

**Yearly Subscriptions:**
- ✅ Include full amount if: Payment date has passed this year AND subscription started before/during this year
- ❌ Exclude if: Payment date hasn't occurred yet this year

**Example (Today: Nov 12, 2024):**
- Netflix ₹500/month (started Jan 2024, payment day = 5):
  - Counts: Jan, Feb, Mar, Apr, May, Jun, Jul, Aug, Sep, Oct, Nov = **11 months**
  - **₹5,500** ✅
- Spotify ₹100/month (started Sep 2024, payment day = 20):
  - Counts: Sep, Oct = **2 months** (Nov day 20 not yet)
  - **₹200** ✅
- Prime ₹1200/year (started 2023, payment = Jun 15):
  - **₹1,200** ✅ (paid on Jun 15, 2024)
- Office365 ₹2400/year (started 2022, payment = Nov 10):
  - **₹2,400** ✅ (paid on Nov 10, 2024)

**Total: ₹9,300**

### All Time Range
Shows total amount spent on subscriptions from start date to now.

**Monthly Subscriptions:**
- Calculate months elapsed from start date to current month
- Add 1 if current month's payment day has passed
- Multiply monthly amount × total occurrences

**Yearly Subscriptions:**
- Calculate years elapsed from start year
- Include payments only if payment date has passed each year
- Multiply yearly amount × number of payments

**Example (Today: Nov 12, 2024):**
- Netflix ₹500/month (started Jan 2024):
  - Months: Jan to Oct = 10, Nov (day 5 passed) = 1
  - **₹5,500** (₹500 × 11)
- Prime ₹1200/year (started 2023, payment = Jun 15):
  - Payments: Jun 15 2023 ✅, Jun 15 2024 ✅
  - **₹2,400** (₹1200 × 2)
- Office365 ₹2400/year (started 2020, payment = Nov 10):
  - Payments: Nov 10 2020, 2021, 2022, 2023, 2024 = 5 times
  - **₹12,000** (₹2400 × 5)

**Total: ₹19,900**

## Database Schema

```sql
CREATE TABLE subscriptions (
  id uuid PRIMARY KEY,
  user_id uuid REFERENCES profiles(id),
  name text NOT NULL,
  amount numeric(12,2) NOT NULL,
  category text NOT NULL,
  subscription_type text NOT NULL CHECK (subscription_type IN ('Monthly', 'Yearly')),
  payment_date date NOT NULL,
  start_date date NOT NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);
```

### Fields Explanation

- **name**: Subscription name (e.g., "Netflix", "Amazon Prime")
- **amount**: Payment amount charged
- **category**: Category (Entertainment, Food, Productivity, Health, Others)
- **subscription_type**: 'Monthly' or 'Yearly'
- **payment_date**: The date when payment occurs
  - Monthly: Day of month (e.g., "2024-01-05" means 5th of every month)
  - Yearly: Full date (e.g., "2024-06-15" means June 15 every year)
- **start_date**: When subscription actually began
  - Used to calculate accurate totals (don't count before subscription started)

## Form Behavior

### "Created On" Field
The "Created On" field changes based on Subscription Type:

**Monthly Type:**
- Shows: Month dropdown + Year dropdown
- User selects: Month and Year when subscription started
- Example: January 2024

**Yearly Type:**
- Shows: Year dropdown only
- User selects: Year when subscription started
- Example: 2023

### "Payment Date" Field
The "Payment Date" field changes based on Subscription Type:

**Monthly Type:**
- Shows: Day dropdown (1-31)
- User selects: Day of month when payment occurs
- This day repeats every month
- Example: Day = 5 → Payments on 5th of every month

**Yearly Type:**
- Shows: Month dropdown + Day dropdown
- User selects: Month and day when payment occurs each year
- This date repeats annually
- Example: Month = June, Day = 15 → Payments on June 15 every year

### Date Construction Logic

**Monthly Subscriptions:**
- Start date: `{created_year}-{created_month}-{payment_day}`
- Payment date (stored): `{created_year}-{created_month}-{payment_day}` (template, only day matters)
- Example: Created = Jan 2024, Payment day = 5 → Start = 2024-01-05

**Yearly Subscriptions:**
- Start date: `{created_year}-{payment_month}-{payment_day}`
- Payment date (stored): `{created_year}-{payment_month}-{payment_day}` (template, month+day matter)
- Example: Created = 2023, Payment = Jun 15 → Start = 2023-06-15

## Migration Files

1. **002_subscriptions.sql** - Initial table creation (includes start_date)
2. **003_add_subscription_type.sql** - Adds subscription_type column (for existing DBs)
3. **004_add_subscription_start_date.sql** - Adds start_date column (for existing DBs)

## Key Implementation Details

1. **Monthly payments count from start month** - If started in March, only March onwards counted
2. **Yearly payments require anniversary** - Payment only counts on/after payment date each year
3. **Variable month lengths handled** - Automatic adjustment for months with different days
4. **Leap year support** - February correctly handled as 28 or 29 days
5. **Payment day validation** - For months with fewer days, uses last valid day
6. **Accurate period calculation** - Only counts periods after subscription started
7. **Round totals** - All totals rounded to 2 decimal places

## Month Length and Leap Year Handling

### The Problem
Payment days 29, 30, and 31 don't exist in all months:
- February: 28 days (29 in leap years)
- April, June, September, November: 30 days
- January, March, May, July, August, October, December: 31 days

### The Solution
When payment day exceeds the month's length, we use the **last day of that month**:

**Examples:**

**Payment Day = 31:**
- January 31: ✅ Payment on Jan 31
- February 31: ❌ → **Payment on Feb 28** (or Feb 29 in leap year)
- March 31: ✅ Payment on Mar 31
- April 31: ❌ → **Payment on Apr 30**

**Payment Day = 30:**
- January 30: ✅ Payment on Jan 30
- February 30: ❌ → **Payment on Feb 28** (or Feb 29 in leap year)
- April 30: ✅ Payment on Apr 30

**Payment Day = 29:**
- February 29 (2024 - leap year): ✅ Payment on Feb 29
- February 29 (2025 - non-leap): ❌ → **Payment on Feb 28**

### Calculation Logic

```javascript
// Helper function to get effective payment day
const getEffectivePaymentDay = (year, month) => {
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  return Math.min(paymentDay, daysInMonth);
};

// Example: Payment day = 31, Month = February 2024
// daysInMonth = 29 (leap year)
// effectiveDay = Math.min(31, 29) = 29
// Result: Payment on Feb 29, 2024
```

### Real-World Example

**Subscription Details:**
- Name: Cloud Storage
- Amount: ₹500/month
- Payment Day: 31
- Started: January 2024

**Monthly Payments:**
- Jan 2024: Jan 31 ✅
- Feb 2024: Feb 29 ✅ (leap year, last day)
- Mar 2024: Mar 31 ✅
- Apr 2024: Apr 30 ✅ (April has 30 days)
- May 2024: May 31 ✅
- Jun 2024: Jun 30 ✅ (June has 30 days)

**Result:** Customer is charged on the last possible day of each month, ensuring consistent billing even when the exact day doesn't exist.

## Testing Examples

To verify calculations work correctly, test these scenarios:

### Basic Scenarios
1. **Monthly sub, payment day passed**: Should appear in current month total
2. **Monthly sub, payment day future**: Should NOT appear in current month total
3. **Yearly sub, payment this month**: Should appear in current month total
4. **Yearly sub, payment different month**: Should NOT appear in current month total
5. **Sub started this year**: Should count from start month in year range
6. **Sub started last year**: Should count all months in year range

### Edge Cases - Month Length
7. **Payment day 31 in February**: Should count payment on Feb 28 (or 29)
8. **Payment day 31 in April**: Should count payment on Apr 30
9. **Payment day 29 in non-leap Feb**: Should count payment on Feb 28
10. **Payment day 29 in leap year Feb**: Should count payment on Feb 29

### Example Test Case
**Test: Payment day 31, check February behavior**
- Subscription: ₹500/month, payment day = 31, started Jan 2024
- Test Date: Feb 15, 2024 (leap year)
- Expected Current Month: ₹0 (Feb 29 hasn't passed yet)
- Test Date: Mar 1, 2024
- Expected Year Range: Jan 31 + Feb 29 = ₹1,000 (2 payments)
