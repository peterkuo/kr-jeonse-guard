'use strict';
// Auto-generated calculator-kit descriptor payload for classic script & CommonJS adapters.
(function (root) {
  const descriptor = Object.freeze({
  "schemaVersion": "1.0.0",
  "id": "kr-jeonse-guard",
  "revision": "1.0.0",
  "mode": "production",
  "templates": [
    "A",
    "B",
    "D"
  ],
  "crossPeriodPolicy": "eventDate",
  "LAW_META": {
    "region": "KR",
    "jurisdiction": "KR-National",
    "taxYear": 2026,
    "effectiveFrom": "2023-05-01",
    "effectiveTo": "2026-12-31",
    "reviewDue": "2027-01-01",
    "authority": "HUG (주택도시보증공사) · Housing Lease Protection Act Enforcement Decree (2023-02-21)",
    "officialUrl": "https://www.khug.or.kr/hug/web/ig/dr/igdr000001.jsp",
    "checkedAt": "2026-12-31",
    "timeZone": "Asia/Seoul",
    "sources": [
      "HUG Jeonse Deposit Return Guarantee 126% Rule (official assessed price x 140% x 90%) — https://www.khug.or.kr/hug/web/ig/dr/igdr000001.jsp",
      "MOLIT Jeonse Fraud Prevention & Guarantee Standards — https://www.molit.go.kr/",
      "Housing Lease Protection Act Enforcement Decree (주택임대차보호법 시행령, amended 2023-02-21) — Small-Tenant Super-Priority Repayment brackets"
    ],
    "exclusions": [
      "Excludes live registry lookup, illegal building checks, landlord tax arrears, HUG absolute deposit caps (700M/500M KRW), and historical senior mortgage registration dates"
    ],
    "assumptions": [
      "All calculations operate in exact integer KRW (1 만원 = 10,000 KRW)",
      "Super-priority repayment applies the 2023-02-21 decree brackets and assumes valid move-in, residence registration (전입신고), and auction claim filing",
      "Auction recovery estimates 75% hammer price of recognized value before court fees"
    ]
  },
  "ruleSets": [
    {
      "id": "kr-hug126-hlpa2023",
      "from": "2023-05-01",
      "toExclusive": "2027-01-01",
      "paramsRef": "kr2026"
    }
  ],
  "format": {
    "currency": "KRW",
    "moneyDigits": 0,
    "decimal": ".",
    "group": ",",
    "date": "YYYY-MM-DD",
    "rounding": "HALF_UP"
  },
  "inputs": [
    {
      "id": "region",
      "type": "enum",
      "options": [
        "seoul",
        "metro_overcrowded",
        "metro_city",
        "other"
      ],
      "default": "seoul",
      "privacy": "public",
      "required": true
    },
    {
      "id": "basis",
      "type": "enum",
      "options": [
        "market",
        "official"
      ],
      "default": "market",
      "privacy": "public",
      "required": true
    },
    {
      "id": "propertyValueKrw",
      "type": "money",
      "min": "0",
      "max": "100000000000",
      "default": "320000000",
      "privacy": "private",
      "required": true
    },
    {
      "id": "seniorMortgageKrw",
      "type": "money",
      "min": "0",
      "max": "100000000000",
      "default": "40000000",
      "privacy": "private",
      "required": true
    },
    {
      "id": "jeonseDepositKrw",
      "type": "money",
      "min": "0",
      "max": "100000000000",
      "default": "180000000",
      "privacy": "private",
      "required": true
    },
    {
      "id": "monthlyRentKrw",
      "type": "money",
      "min": "0",
      "max": "1000000000",
      "default": "0",
      "privacy": "private",
      "required": true
    },
    {
      "id": "conversionRatePct",
      "type": "decimal",
      "scale": 2,
      "decimal": ".",
      "min": "50",
      "max": "2000",
      "default": "5.00",
      "privacy": "public",
      "required": true
    }
  ],
  "presets": [
    {
      "id": "safe",
      "kind": "synthetic",
      "values": {
        "region": "seoul",
        "basis": "market",
        "propertyValueKrw": "500000000",
        "seniorMortgageKrw": "50000000",
        "jeonseDepositKrw": "260000000",
        "monthlyRentKrw": "0",
        "conversionRatePct": "5.00"
      }
    },
    {
      "id": "risky",
      "kind": "synthetic",
      "values": {
        "region": "metro_overcrowded",
        "basis": "official",
        "propertyValueKrw": "180000000",
        "seniorMortgageKrw": "60000000",
        "jeonseDepositKrw": "195000000",
        "monthlyRentKrw": "0",
        "conversionRatePct": "5.00"
      }
    },
    {
      "id": "banjeonse",
      "kind": "synthetic",
      "values": {
        "region": "seoul",
        "basis": "market",
        "propertyValueKrw": "350000000",
        "seniorMortgageKrw": "80000000",
        "jeonseDepositKrw": "120000000",
        "monthlyRentKrw": "650000",
        "conversionRatePct": "5.00"
      }
    }
  ],
  "params": {
    "kr2026": {
      "basisMultipliers": {
        "market": {
          "recognizedPct": "100",
          "hugPct": "90"
        },
        "official": {
          "recognizedPct": "140",
          "hugPct": "126"
        }
      },
      "priorityTiers": {
        "seoul": {
          "depositCapKrw": "165000000",
          "maxRepaymentKrw": "55000000"
        },
        "metro_overcrowded": {
          "depositCapKrw": "145000000",
          "maxRepaymentKrw": "48000000"
        },
        "metro_city": {
          "depositCapKrw": "85000000",
          "maxRepaymentKrw": "28000000"
        },
        "other": {
          "depositCapKrw": "75000000",
          "maxRepaymentKrw": "25000000"
        }
      },
      "auctionHammerPct": "75",
      "halfCapPct": "50",
      "riskCautionPct": "70",
      "riskHighPct": "80",
      "riskCriticalPct": "100"
    }
  },
  "nodes": [
    {
      "id": "recognizedPct",
      "op": "lookup.exact",
      "args": [
        "$p.basisMultipliers",
        "$in.basis"
      ],
      "field": "recognizedPct"
    },
    {
      "id": "hugPct",
      "op": "lookup.exact",
      "args": [
        "$p.basisMultipliers",
        "$in.basis"
      ],
      "field": "hugPct"
    },
    {
      "id": "priorityDepositCapKrw",
      "op": "lookup.exact",
      "args": [
        "$p.priorityTiers",
        "$in.region"
      ],
      "field": "depositCapKrw"
    },
    {
      "id": "priorityMaxRepaymentKrw",
      "op": "lookup.exact",
      "args": [
        "$p.priorityTiers",
        "$in.region"
      ],
      "field": "maxRepaymentKrw"
    },
    {
      "id": "recognizedValueKrw",
      "op": "math.mulDivRound",
      "args": [
        "$in.propertyValueKrw",
        "$n.recognizedPct",
        {
          "int": "100"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "maxTotalDebtAndDepositKrw",
      "op": "math.mulDivRound",
      "args": [
        "$in.propertyValueKrw",
        "$n.hugPct",
        {
          "int": "100"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "totalExposureKrw",
      "op": "math.add",
      "args": [
        "$in.seniorMortgageKrw",
        "$in.jeonseDepositKrw"
      ]
    },
    {
      "id": "rawExcessKrw",
      "op": "math.sub",
      "args": [
        "$n.totalExposureKrw",
        "$n.maxTotalDebtAndDepositKrw"
      ]
    },
    {
      "id": "excessKrw",
      "op": "math.max",
      "args": [
        {
          "int": "0"
        },
        "$n.rawExcessKrw"
      ]
    },
    {
      "id": "eligible",
      "op": "logic.lte",
      "args": [
        "$n.totalExposureKrw",
        "$n.maxTotalDebtAndDepositKrw"
      ]
    },
    {
      "id": "hasPropertyValue",
      "op": "logic.gt",
      "args": [
        "$in.propertyValueKrw",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "hasDeposit",
      "op": "logic.gt",
      "args": [
        "$in.jeonseDepositKrw",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "hasCoreInputs",
      "op": "logic.and",
      "args": [
        "$n.hasPropertyValue",
        "$n.hasDeposit"
      ]
    },
    {
      "id": "totalRatioBps",
      "op": "math.mulDivRound",
      "args": [
        "$n.totalExposureKrw",
        {
          "int": "10000"
        },
        "$n.recognizedValueKrw"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "pureRatioBps",
      "op": "math.mulDivRound",
      "args": [
        "$in.jeonseDepositKrw",
        {
          "int": "10000"
        },
        "$n.recognizedValueKrw"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "exposureTimes100",
      "op": "math.mul",
      "args": [
        "$n.totalExposureKrw",
        {
          "int": "100"
        }
      ]
    },
    {
      "id": "recognizedTimes70",
      "op": "math.mul",
      "args": [
        "$n.recognizedValueKrw",
        "$p.riskCautionPct"
      ]
    },
    {
      "id": "recognizedTimes80",
      "op": "math.mul",
      "args": [
        "$n.recognizedValueKrw",
        "$p.riskHighPct"
      ]
    },
    {
      "id": "recognizedTimes100",
      "op": "math.mul",
      "args": [
        "$n.recognizedValueKrw",
        "$p.riskCriticalPct"
      ]
    },
    {
      "id": "isOver70",
      "op": "logic.gt",
      "args": [
        "$n.exposureTimes100",
        "$n.recognizedTimes70"
      ]
    },
    {
      "id": "isOver80",
      "op": "logic.gt",
      "args": [
        "$n.exposureTimes100",
        "$n.recognizedTimes80"
      ]
    },
    {
      "id": "isOver100",
      "op": "logic.gt",
      "args": [
        "$n.exposureTimes100",
        "$n.recognizedTimes100"
      ]
    },
    {
      "id": "hugFailed",
      "op": "logic.not",
      "args": [
        "$n.eligible"
      ]
    },
    {
      "id": "isHighCond",
      "op": "logic.or",
      "args": [
        "$n.isOver80",
        "$n.hugFailed"
      ]
    },
    {
      "id": "tierFromCaution",
      "op": "logic.if",
      "args": [
        "$n.isOver70",
        {
          "literal": "caution"
        },
        {
          "literal": "safe"
        }
      ]
    },
    {
      "id": "tierFromHigh",
      "op": "logic.if",
      "args": [
        "$n.isHighCond",
        {
          "literal": "high"
        },
        "$n.tierFromCaution"
      ]
    },
    {
      "id": "tierFromCritical",
      "op": "logic.if",
      "args": [
        "$n.isOver100",
        {
          "literal": "critical"
        },
        "$n.tierFromHigh"
      ]
    },
    {
      "id": "riskLevel",
      "op": "logic.if",
      "args": [
        "$n.hasCoreInputs",
        "$n.tierFromCritical",
        {
          "literal": "empty"
        }
      ]
    },
    {
      "id": "auction75ProceedsKrw",
      "op": "math.mulDivRound",
      "args": [
        "$n.recognizedValueKrw",
        "$p.auctionHammerPct",
        {
          "int": "100"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "auction75AfterSeniorRawKrw",
      "op": "math.sub",
      "args": [
        "$n.auction75ProceedsKrw",
        "$in.seniorMortgageKrw"
      ]
    },
    {
      "id": "auction75AfterSeniorKrw",
      "op": "math.max",
      "args": [
        {
          "int": "0"
        },
        "$n.auction75AfterSeniorRawKrw"
      ]
    },
    {
      "id": "auction75RecoverableKrw",
      "op": "math.min",
      "args": [
        "$in.jeonseDepositKrw",
        "$n.auction75AfterSeniorKrw"
      ]
    },
    {
      "id": "auction75UnrecoveredRawKrw",
      "op": "math.sub",
      "args": [
        "$in.jeonseDepositKrw",
        "$n.auction75RecoverableKrw"
      ]
    },
    {
      "id": "auction75UnrecoveredKrw",
      "op": "math.max",
      "args": [
        {
          "int": "0"
        },
        "$n.auction75UnrecoveredRawKrw"
      ]
    },
    {
      "id": "hasMonthlyRent",
      "op": "logic.gt",
      "args": [
        "$in.monthlyRentKrw",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "rentConvertedKrw",
      "op": "math.mulDivRound",
      "args": [
        "$in.monthlyRentKrw",
        {
          "int": "120000"
        },
        "$in.conversionRatePct"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "convertedWithRentKrw",
      "op": "math.add",
      "args": [
        "$in.jeonseDepositKrw",
        "$n.rentConvertedKrw"
      ]
    },
    {
      "id": "convertedJeonseKrw",
      "op": "logic.if",
      "args": [
        "$n.hasMonthlyRent",
        "$n.convertedWithRentKrw",
        "$in.jeonseDepositKrw"
      ]
    },
    {
      "id": "priorityHalfCapKrw",
      "op": "math.mulDivRound",
      "args": [
        "$n.recognizedValueKrw",
        "$p.halfCapPct",
        {
          "int": "100"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "depositWithinPriorityCap",
      "op": "logic.lte",
      "args": [
        "$in.jeonseDepositKrw",
        "$n.priorityDepositCapKrw"
      ]
    },
    {
      "id": "priorityEligible",
      "op": "logic.and",
      "args": [
        "$n.hasDeposit",
        "$n.depositWithinPriorityCap"
      ]
    },
    {
      "id": "priorityMinCapAndDeposit",
      "op": "math.min",
      "args": [
        "$n.priorityMaxRepaymentKrw",
        "$in.jeonseDepositKrw"
      ]
    },
    {
      "id": "priorityProtectedRawKrw",
      "op": "math.min",
      "args": [
        "$n.priorityMinCapAndDeposit",
        "$n.priorityHalfCapKrw"
      ]
    },
    {
      "id": "priorityProtectedKrw",
      "op": "logic.if",
      "args": [
        "$n.priorityEligible",
        "$n.priorityProtectedRawKrw",
        {
          "int": "0"
        }
      ]
    }
  ],
  "outputs": [
    {
      "id": "recognizedValueKrw",
      "ref": "$n.recognizedValueKrw",
      "type": "money"
    },
    {
      "id": "maxTotalDebtAndDepositKrw",
      "ref": "$n.maxTotalDebtAndDepositKrw",
      "type": "money"
    },
    {
      "id": "totalExposureKrw",
      "ref": "$n.totalExposureKrw",
      "type": "money"
    },
    {
      "id": "eligible",
      "ref": "$n.eligible",
      "type": "boolean"
    },
    {
      "id": "excessKrw",
      "ref": "$n.excessKrw",
      "type": "money"
    },
    {
      "id": "hasCoreInputs",
      "ref": "$n.hasCoreInputs",
      "type": "boolean"
    },
    {
      "id": "hasPropertyValue",
      "ref": "$n.hasPropertyValue",
      "type": "boolean"
    },
    {
      "id": "totalRatioBps",
      "ref": "$n.totalRatioBps",
      "type": "integer",
      "required": false
    },
    {
      "id": "pureRatioBps",
      "ref": "$n.pureRatioBps",
      "type": "integer",
      "required": false
    },
    {
      "id": "riskLevel",
      "ref": "$n.riskLevel",
      "type": "text"
    },
    {
      "id": "auction75RecoverableKrw",
      "ref": "$n.auction75RecoverableKrw",
      "type": "money"
    },
    {
      "id": "auction75UnrecoveredKrw",
      "ref": "$n.auction75UnrecoveredKrw",
      "type": "money"
    },
    {
      "id": "convertedJeonseKrw",
      "ref": "$n.convertedJeonseKrw",
      "type": "money"
    },
    {
      "id": "priorityEligible",
      "ref": "$n.priorityEligible",
      "type": "boolean"
    },
    {
      "id": "priorityDepositCapKrw",
      "ref": "$n.priorityDepositCapKrw",
      "type": "money"
    },
    {
      "id": "priorityMaxRepaymentKrw",
      "ref": "$n.priorityMaxRepaymentKrw",
      "type": "money"
    },
    {
      "id": "priorityHalfCapKrw",
      "ref": "$n.priorityHalfCapKrw",
      "type": "money"
    },
    {
      "id": "priorityProtectedKrw",
      "ref": "$n.priorityProtectedKrw",
      "type": "money"
    }
  ],
  "layout": {
    "blocks": [
      {
        "type": "header"
      },
      {
        "type": "quickInputs"
      },
      {
        "type": "kpi",
        "refs": [
          "totalExposureKrw",
          "maxTotalDebtAndDepositKrw",
          "priorityProtectedKrw"
        ]
      },
      {
        "type": "breakdown"
      },
      {
        "type": "actions"
      },
      {
        "type": "sources"
      }
    ],
    "mobileTabs": [
      "input",
      "result",
      "detail"
    ]
  },
  "privacy": {
    "storage": "optIn",
    "share": "allowlist",
    "shareFields": [
      "region",
      "basis",
      "conversionRatePct"
    ],
    "allowSensitiveShare": false
  },
  "oracles": {
    "manifest": "tools/oracles/index.json",
    "required": [
      "KR-HUG126-SPOT-01",
      "KR-HUG126-SPOT-02",
      "KR-HUG126-SPOT-03",
      "KR-HUG126-SPOT-04",
      "KR-HUG126-SPOT-05",
      "KR-MARKET-SAFE-SEOUL",
      "KR-OFFICIAL-RISKY-VILLA",
      "KR-BANJEONSE-SEOUL-5PCT",
      "KR-PRIORITY-HALF-CAP-80M",
      "KR-PRIORITY-OVERCROWDED-AT-CAP",
      "KR-PRIORITY-METRO-OVER-CAP",
      "KR-PRIORITY-OTHER-AT-CAP",
      "KR-RISK-BOUNDARY-70-EXACT",
      "KR-RISK-BOUNDARY-70-OVER",
      "KR-EMPTY-RESET-ZERO-VALUE"
    ]
  },
  "acceptance": {
    "capabilities": [
      "amount",
      "boundary",
      "field"
    ],
    "print": false,
    "offline": true
  }
});
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = descriptor;
  } else {
    root.CalculatorDescriptor = descriptor;
  }
})(typeof globalThis !== 'undefined' ? globalThis : (typeof self !== 'undefined' ? self : this));
