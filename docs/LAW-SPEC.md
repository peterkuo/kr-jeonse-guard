# LAW-SPEC: South Korea HUG Jeonse Deposit Guarantee 126% Rule (`kr-jeonse-guard`)

## 1. Metadata & Effective Window
- **App Slug**: `kr-jeonse-guard`
- **Jurisdiction**: South Korea (KR)
- **Statute / Scheme**: Korea Housing & Urban Guarantee Corporation (HUG) Jeonse Deposit Return Guarantee (*전세보증금반환보증*) — 126% Official Assessed Price Rule (`140% × 90%`) & 90% Debt-to-Value Ceiling
- **Active Law Window**: `2023-05-01` to `2026-12-31`
- **Review Due (`reviewDue`)**: `2027-01-01`
- **Currency & Rounding**: KRW (₩); exact integer won.
- **R0 Status**: `R0-VERIFIED`

## 2. Official Primary Sources
| ID | Authority | Document / Page | Official URL |
|---|---|---|---|
| S1 | Korea Housing & Urban Guarantee Corporation (주택도시보증공사 / HUG) | 전세보증금반환보증 보증조건 — 주택가격 산정(공시가격 140%) 및 부채비율 90% (126% 룰) | https://www.khug.or.kr/hug/web/ig/dr/igdr000001.jsp |
| S2 | Ministry of Land, Infrastructure and Transport (국토교통부 / MOLIT) | 전세사기 예방 및 전세보증 가입기준 안내 | https://www.molit.go.kr/ |

## 3. Statutory Parameters, Rules & Exact Formula

### 3.1 Input Fields & Cross-Field Guards
| Field | Type | Range / Enum | Default | Guard / Validation Rule |
|---|---|---|---|---|
| `officialAssessedPriceKrw` | integer | `> 0` | `200000000` | Government official assessed price (*공동주택 공시가격*) for non-apartment/villa properties (or recognized KB market price for apartments). |
| `seniorMortgageKrw` | integer | `>= 0` | `0` | Existing senior mortgages / liens (*선순위 채권*, typically 120% registered maximum bond amount). |
| `jeonseDepositKrw` | integer | `>= 0` | `250000000` | Tenant's jeonse deposit (*전세보증금*) in KRW. |

### 3.2 Core Statutory Constants (HUG 126% Rule)
1. **Recognized Housing Value**: `officialAssessedPriceKrw × 140%` (`1.40`, S1).
2. **Maximum Total Debt + Deposit Ratio**: **`90%`** of recognized housing value → **`140% × 90% = 126%`** of `officialAssessedPriceKrw` (`maxGuaranteeableTotal = officialAssessedPriceKrw * 1.26`, S1, S2).
3. **Eligibility Check**: `(seniorMortgageKrw + jeonseDepositKrw) <= maxGuaranteeableTotal`.

### 3.3 Exact Calculation Algorithm
```text
recognizedValue = round0(officialAssessedPriceKrw * 1.40)
maxTotalDebtAndDeposit = round0(officialAssessedPriceKrw * 1.26)
totalExposure = seniorMortgageKrw + jeonseDepositKrw
eligible = (totalExposure <= maxTotalDebtAndDeposit)
excessKrw = max(0, totalExposure - maxTotalDebtAndDeposit)
```

## 4. Independent Ground-Truth Spot Checks (5 Cases)
1. **Case 1 (Assessed ₩200M -> 126% cap ₩252M; deposit ₩250M, senior ₩0 -> eligible)**: `officialAssessedPriceKrw=200000000, seniorMortgageKrw=0, jeonseDepositKrw=250000000, maxTotalDebtAndDeposit=252000000, eligible=true, excessKrw=0` (S1).
2. **Case 2 (Assessed ₩200M -> cap ₩252M; deposit ₩260M -> ineligible by ₩8M)**: `officialAssessedPriceKrw=200000000, seniorMortgageKrw=0, jeonseDepositKrw=260000000, maxTotalDebtAndDeposit=252000000, eligible=false, excessKrw=8000000` (S1).
3. **Case 3 (Assessed ₩200M -> cap ₩252M; senior ₩50M + deposit ₩202M = ₩252M exact -> eligible)**: `officialAssessedPriceKrw=200000000, seniorMortgageKrw=50000000, jeonseDepositKrw=202000000, maxTotalDebtAndDeposit=252000000, eligible=true, excessKrw=0` (S1).
4. **Case 4 (Assessed ₩200M -> cap ₩252M; senior ₩100M + deposit ₩180M = ₩280M -> ineligible by ₩28M)**: `officialAssessedPriceKrw=200000000, seniorMortgageKrw=100000000, jeonseDepositKrw=180000000, maxTotalDebtAndDeposit=252000000, eligible=false, excessKrw=28000000` (S1).
5. **Case 5 (Assessed ₩300M -> cap ₩378M; deposit ₩350M -> eligible)**: `officialAssessedPriceKrw=300000000, seniorMortgageKrw=0, jeonseDepositKrw=350000000, maxTotalDebtAndDeposit=378000000, eligible=true, excessKrw=0` (S2).

## 5. Uncertainties & Open Questions
- None.

## 6. Change Verification Gate Log
| Date | Verified By | Status | Summary | Sources Checked |
|---|---|---|---|---|
| 2026-12-31 | codex-law-backfill | `verified-enacted-in-force` | Verified HUG 126% rule (140% assessed price × 90% debt ratio) and senior-lien aggregation across 5 independent spot checks before runtime audit. | S1, S2 |
| 2026-12-31 | R0 Auditor P2-T1-B6 | `verified-enacted-in-force` | Blind runtime audit of `app.js` (`computeAudit`) matched HUG 126% rule (`1.4 * 0.9`) and all 5 spot checks; upgraded to R0-VERIFIED. | S1, S2 |
