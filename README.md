# Daily Expenses — Production Personal Expense Tracker & UPI Auto-Detection Engine

**Daily Expenses** is a production-ready, publish-ready personal financial management system designed specifically for tracking daily expenditures, auto-detecting Indian UPI payments (via platform-supported notification listeners), auto-categorizing transactions, tracking budgets, and generating end-of-day summary reports.

---

## 🚀 Key Features

1. **Automated UPI Expense Tracking**: Parses bank SMS and payment notification alerts (GPay, PhonePe, Paytm, CRED, HDFC, SBI, ICICI, Axis) with confidence scoring and duplicate transaction detection.
2. **User Authorization & Consent**: Explicit privacy consent screen explaining what data is accessed, why it is accessed, and providing instantaneous consent revocation controls.
3. **Smart Categorization Engine**: Learns merchant-to-category associations from user edits (e.g., Swiggy &rarr; Food & Dining, HPCL &rarr; Fuel, Amazon &rarr; Shopping).
4. **Interactive Financial Dashboard**: Today's expense, Weekly total, Monthly total, remaining budget gauge, spending frequency charts, and top category breakdown.
5. **End-of-Day Daily Expense Summary**: Configurable automated notification scheduler (default 21:00 IST) sending daily transaction totals, top spending categories, and monthly budget updates.
6. **Budget Management**: Monthly overall and category-specific budget limits with automated 80% warning and 100% critical threshold notifications.
7. **Search, Filtering, & CSV Export**: Comprehensive search across merchants, categories, notes, date ranges, and UPI reference IDs with one-click CSV export.
8. **Production Security**: JWT authentication with bcrypt password hashing, input validation, audit logging, rate limiting, and zero exposure of sensitive financial credentials (PINs, passwords, CVVs).

---

## 🛠️ Quick Start (Local Development)

### Prerequisites
- Node.js 20+
- Docker & Docker Compose (optional for local PostgreSQL)

### Step 1: Clone & Install Dependencies
```bash
git clone https://github.com/your-org/daily-expenses.git
cd daily-expenses
npm install
```

### Step 2: Configure Environment Variables
Copy `.env.example` to `.env`:
```bash
cp .env.example .env
```

### Step 3: Run Development Server
```bash
npm run dev
```
Access the application at `http://localhost:3000`.

### Step 4: Run with Docker (Multi-Stage Build)
```bash
# Build the production Docker image using multi-stage build
docker build -t daily-expenses .

# Run the container standalone
docker run -d -p 3000:3000 --name daily-expenses-app daily-expenses
```

---

## 📱 Android Native Companion App

The Android native helper component (`/android/`) provides the `UpiNotificationListenerService` which integrates directly with Android's system notification channel to forward user-authorized transaction alerts to the backend.

---

## 📖 Documentation Directory
- [Architecture Guide](ARCHITECTURE.md)
- [Security & Data Minimization](SECURITY.md)
- [Deployment & Cloud Run Setup](DEPLOYMENT.md)
- [Privacy Policy & Terms](PRIVACY.md)
- [REST API Specification](API.md)
- [Database Schema & Migrations](DATABASE.md)
- [Testing & Quality Assurance](TESTING.md)
- [Production Readiness Checklist](PRODUCTION_CHECKLIST.md)
