# IRCTC Fast Assistant (Chrome Extension — Manifest V3)

A lightweight, configurable **Manifest V3 Chrome Extension** for Original IRCTC NGeT (`/nget/*`) that speeds up Tatkal and General train booking by autofilling forms inside your regular desktop Chrome browser — while keeping **CAPTCHA**, **OTP**, **Continue**, and **Payment** completely manual.

---

## Features

- **Runs in regular Chrome** — no Playwright, Selenium, or WebDriver required.
- **Persistent Auto-Save Settings** — every field, checkbox, and passenger entry saves automatically to `chrome.storage.local` (never leaves your device).
- **Smart Station & Date Selection** — supports station codes (`VGLJ`, `SBC`, `NDLS`, etc.) or city aliases, PrimeNG calendar navigation, and **Auto Tomorrow (Tatkal)** date calculation in IST.
- **Exact-Date Protection** — strictly checks only your requested journey date cell on the train list and never accidentally selects later/alternate dates.
- **3A / 2A Class Priority** — scans configured train numbers (or auto-discovers all trains on the route, exact source → destination matches first) in your preferred class order (`3A,2A`).
- **Tatkal Countdown** — optional wait on the train-list page until `10:00:00 IST` (configurable).
- **Master List (Aadhaar-Verified) Support** — supports up to 4 passengers (Master List lookup with preference for Aadhaar-verified entries, or manual entry).
- **Preferences & Payment Mode** — Auto Upgradation, Confirm Berths Only, Allow RAC / Waitlist toggles, Travel Insurance, and `BHIM/UPI` vs Cards/NetBanking.
- **Human-in-the-Loop Handoff** — highlights and chimes for Login CAPTCHA, Review CAPTCHA / OTP, `Continue` (manual by default), and Payment.

---

## Privacy & Security

- **100% Local**: All configuration and optional login credentials are stored exclusively in your browser's `chrome.storage.local`.
- **Zero External Servers / Tracking**: No analytics, no telemetry, no API keys, and no data is ever sent anywhere except `https://www.irctc.co.in/*`.
- **Manual Verification**: Never solves, reads, or bypasses CAPTCHAs, OTPs, or payment flows.

---

## Installation (Load Unpacked)

1. Clone or download this repository:
   ```bash
   git clone https://github.com/jediubuntu/IRCTC-Fast-Assistant.git
   ```
2. Open Google Chrome and navigate to `chrome://extensions/`.
3. Enable **Developer mode** (toggle in the top-right corner).
4. Click **Load unpacked** and select the cloned `IRCTC-Fast-Assistant` folder (the folder containing `manifest.json`).
5. Pin **IRCTC Fast Tatkal Assistant** to your Chrome toolbar.

---

## Usage

1. Click the extension icon in Chrome's toolbar.
2. Configure your trip:
   - **From / To**: Station code (e.g., `VGLJ`, `SBC`) or city name.
   - **Travel Date**: Pick a date, or check **Auto Tomorrow (Tatkal)**.
   - **Quota**: `TATKAL`, `PREMIUM TATKAL`, `GENERAL`, `LADIES`, etc.
   - **Classes**: Comma-separated priority list (e.g., `3A,2A`).
   - **Passengers**: Add up to 4 passengers (check **Master List** for Aadhaar-verified saved passengers on IRCTC).
   - **Optional Login Autofill**: Enter your IRCTC username/password locally if you want the login form pre-filled.
3. Click **Save & Open IRCTC** (reuses your existing IRCTC tab if already open to avoid IRCTC's multi-tab error).
4. Complete any **CAPTCHA**, **OTP**, **Continue**, and **Payment** steps manually when the orange HUD chimes.

> **Tip:** After updating any extension file, click **Reload (`↻`)** on `chrome://extensions/` so Chrome picks up the latest version.

---

## Project Structure

| File | Purpose |
| --- | --- |
| `manifest.json` | Manifest V3 extension definition (`storage`, `activeTab`, `irctc.co.in`) |
| `popup.html` / `popup.css` / `popup.js` | Configurable settings popup with instant `chrome.storage.local` auto-save |
| `content.js` | Original IRCTC NGeT autofill logic, Tatkal countdown, exact-date check, and HUD alerts |
| `skills/indian-train-finder/SKILL.md` | Agent skill for finding top 3 direct & 2-train split Indian Railways options (buffers, RAC/1A, chart prep, Tatkal backup) |

---

## Disclaimer

This tool is provided for personal convenience and educational purposes only. Users are responsible for complying with IRCTC's terms of service and applicable regulations. It does not bypass CAPTCHAs, OTPs, or payment checks.

## License

MIT
