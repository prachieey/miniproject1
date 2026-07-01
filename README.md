# CryptoVerse – Smart Currency & Crypto Exchange Dashboard

CryptoVerse is a responsive, modern, and visually attractive web application designed for tracking live fiat currency conversions and cryptocurrency exchange rates. The project features a premium **glassmorphism UI** with a dynamic background orb glow, customized scrollbars, and fully responsive layouts that support dark and light theme variations.

Built strictly using **HTML, CSS, and Vanilla JavaScript**, it requires no compilation, server setups, node modules, or environment keys.

---

## 🚀 Key Features

1. **Local Authentication**
   - Fetches login credentials asynchronously from a local `users.json` file.
   - Saves session configurations in `localStorage`.
   - Prevents unauthorized access to the dashboard.
2. **Fiat Currency Converter**
   - Connects to the free **Exchange Rate API** for live conversion values across primary world currencies.
   - Includes quick swap functionality and visual loading indicators.
3. **Crypto Exchange Converter**
   - Connects to the **CoinGecko API** for real-time rates of BTC, ETH, SOL, DOGE, and USDT.
   - Displays unit prices alongside converted amounts.
4. **Interactive 7-Day Trend Chart**
   - Renders a responsive price history graph using **Chart.js** CDN.
   - Dynamically adapts line styles, tooltips, and gridlines when toggling themes.
5. **Saved Favorites**
   - Saves conversion pairs locally via `localStorage` for immediate recall.
6. **Recent History Logs**
   - Maintains a sliding history log of the last 10 successful conversions.
7. **Adaptive Theme Engine**
   - Seamlessly toggles between Dark and Light mode.
   - Remembers user theme selections persistently.
8. **Performance Optimization**
   - Integrates an in-memory caching system to prevent API rate-limiting (HTTP 429).

---

## 📂 Project Structure

```text
CryptoVerse/
├── index.html         # Login / Welcome landing page
├── dashboard.html     # Interactive exchange dashboard
├── style.css          # Design tokens, glassmorphism, responsive grid, animations
├── login.js           # Authentication handler
├── dashboard.js       # Core logic (APIs, Chart, Favorites, History, Theme)
├── users.json         # Mock credential database
├── .gitignore         # File exclusions for Git
└── README.md          # Project documentation
```

---

## 🔑 Login Credentials

The local database (`users.json`) supports the following default users:

| Username | Password |
| :--- | :--- |
| `admin` | `password123` |
| `student` | `jsbasic2026` |

---

## 🛠️ API & Libraries

- **Fiat Rates**: [Exchange Rate API](https://open.er-api.com/v6/latest/USD) (Free, no key required)
- **Crypto Rates & Chart**: [CoinGecko API v3](https://api.coingecko.com/api/v3) (Free public tier, rate-limited)
- **Charts**: [Chart.js](https://cdn.jsdelivr.net/npm/chart.js) (Loaded via CDN)

> [!NOTE]
> CoinGecko's public endpoint limits requests per minute. CryptoVerse implements a local 30-to-60 second fetch caching system on all rates to prevent rate-limit errors during rapid use.

---

## 🏃 Getting Started

1. Clone or download this folder to your machine.
2. Open `index.html` in any web browser of your choice.
3. Enter one of the sets of credentials above to login and access the live dashboard.
