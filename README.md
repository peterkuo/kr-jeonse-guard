# 전월세 깡통전세 안전점검 · Korea Jeonse Safety Guard

**Class (A) Region-Locked Tool (`KR` · South Korea)** — Live site: <https://peterkuo.github.io/kr-jeonse-guard/> · Public directory: <https://peterkuo.github.io/webApps/>

A 100% client-side, zero-upload safety audit tool for Korean **Jeonse (전세)** and **Banjeonse (반전세)** housing leases. It helps tenants evaluate *Kkangtong Jeonse* (깡통전세, underwater deposit) risk before signing a lease.

## Core Features (v001 · Beta)

- **Jeonse & Debt Risk Ratio**: Computes `(Senior Mortgage Max Claim + Deposit) ÷ Recognized Property Value` and pure Jeonse ratio with a visual threshold gauge (`70% / 80% / 90% / 100%`).
- **HUG 126% Guarantee Ceiling**: When using Official Public Price (공시가격, common for villas/multi-family homes), calculates HUG recognized value (`× 140%`) and the maximum insurable cap (`× 126%`).
- **Regional Super-Priority Repayment (소액임차인 최우선변제금)**: Checks eligibility and capped protection across all 4 statutory tiers under Korea's *Housing Lease Protection Act Enforcement Decree* (amended Feb 21, 2023, current through 2026), including the `1/2` auction value ceiling and earliest-mortgage-date warning.
- **Banjeonse Conversion**: Converts monthly rent into an equivalent Jeonse figure at a configurable conversion rate (`5.0%` default) while keeping super-priority eligibility strictly on pure deposit.
- **Pre-Signing & Move-In Checklist**: 7-step persistent checklist covering Property Registry (등기부등본), Building Ledger (건축물대장), tax clearance, special contract clauses, Residence Registration (전입신고), and Fixed Date (확정일자).

## Languages & Privacy

- UI supports **Korean (`ko`)** and **English (`en`)**; unsupported browser languages fall back to `en` (Class A region-locked app for `KR`).
- All calculations and checklist progress stay locally in your browser. Zero server uploads.
- Results are reference estimates only and do not constitute formal legal, tax, or brokerage advice.

## Page views

On the official site, [GoatCounter](https://www.goatcounter.com/help/privacy) counts online page visits under the fixed path `/kr-jeonse-guard/` with a random cache buster, excluding URL parameters, fragments, and user inputs. Local previews, `file://` launches, and downloaded offline HTML files skip counting.

## Updates and offline use

- Browser tabs check for updates on open/reload. Installed Home Screen apps update only when you tap **? → Check for updates and install**.
- Press `Ctrl+S` / `⌘S` or open **? → Download offline HTML** to save a single-file offline copy (`offline.html`) that works without internet.

## Development

Use Node.js 22.15+ (or 24+) and Git from the project root:

```sh
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```

## Author and license

I write under the pen name TaiOne, which sounds like Taiwan. If these little tools make your day a bit easier, I hope they’ll bring Taiwan a little closer to your heart.

[MIT License](LICENSE) · [Handoff](docs/HANDOFF.md)
