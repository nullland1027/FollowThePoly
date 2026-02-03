# FollowThePoly 🦅

FollowThePoly is a modern dashboard dedicated to tracking and copy-trading on **Polymarket** (Polygon network). It allows users to monitor their own portfolio and follow top traders' positions with ease.

## 🚀 Features

### 👤 My Account Integration
- **Personal Portfolio Tracking**: Bind your Polygon address to see your real-time total value and active positions.
- **Custom Nicknames**: Give your wallet a recognizable name.
- **Auto-Refresh**: Positions are automatically updated every 30 seconds.
- **Portfolio Summary**: Instant view of your total current value and percentage PnL.

### 📋 Trader Watchlist
- **Multi-Trader Tracking**: Add top traders by their Polygon addresses.
- **Position Inspector**: View detailed market bets for any trader in your list, including:
  - Market Title & Slug
  - Outcome (YES/NO)
  - Size & Average Entry Price
  - Current Value & Percentage PnL
- **Data Safety**: Built-in address validation ensures only valid Polygon/EVM addresses are tracked.
- **Delete Protection**: Confirmation dialogs prevent accidental removal of traders from your list.

### 🛠 Technical Architecture
- **Real-time Data**: Directly interfaces with Polymarket's Data API for accurate position tracking.
- **Data Normalization**: Custom utility layer to handle API variations and ensure consistent UI display.
- **Reliable Storage**: Scalable SQLite database managed by Prisma 7.
- **Responsive Design**: Premium dark-mode-ready UI built with Tailwind CSS v4 and Radix UI.

## 💻 Tech Stack

- **Framework**: [Next.js 16](https://nextjs.org/) (App Router)
- **Data Fetching**: [TanStack Query v5](https://tanstack.com/query/latest)
- **ORM**: [Prisma 7](https://www.prisma.io/)
- **Database**: SQLite (via `better-sqlite3`)
- **Blockchain Utils**: [ethers.js v6](https://docs.ethers.org/v6/) & [@polymarket/clob-client](https://github.com/PolyMarket/clob-client)
- **Styling**: Tailwind CSS v4 + Lucide Icons

## 🛠️ Installation & Setup

### 1. Clone the repository
```bash
git clone <repository-url>
cd FollowThePoly
```

### 2. Install dependencies
```bash
npm install
```

### 3. Database Setup
Ensure you have the Prisma client generated and the database schema in sync:
```bash
npx prisma db push
npx prisma generate
```

### 4. Run the development server
```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to explore the dashboard.

## 🔒 Security & Privacy
FollowThePoly only requires your **public** Polygon address for portfolio tracking. No private keys are required for monitoring features.

---

*Note: This project is intended for tracking and analysis purposes. Always do your own research before copy-trading.*
