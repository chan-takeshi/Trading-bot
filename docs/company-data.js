// Archived research and price comparisons. See README for coverage and dates.
const companyCoverage = {
  "SKHY": {
    "name": "SK hynix",
    "source": "https://stockanalysis.com/stocks/skhy/",
    "sector": "Semiconductors",
    "title": "Can better memory yields offset a pricing downturn?",
    "idea": "More working chips per wafer reduce cost per bit. High-bandwidth memory also requires packaging capacity, so wafer output alone can overstate the number of finished stacks available to sell.",
    "test": "Compare DRAM selling prices and cost per bit with shipments of high-bandwidth memory. Check customer qualification milestones.",
    "risk": "New capacity can reach the market after demand slows. Inventory rising faster than shipments would weaken the case.",
    "history": {
      "from": "2026-07-10",
      "end": "2026-12-07",
      "close": 124.67,
      "gain": -25.79607914981722,
      "benchmark": -4.478442221624723,
      "dd": -47.85782610884559
    }
  },
  "AAPL": {
    "name": "Apple",
    "sector": "Technology",
    "spot": 342.01,
    "eps": 8.98,
    "source": "https://stockanalysis.com/stocks/aapl/",
    "asof": "2026-12-21",
    "title": "Can services change the profit mix?",
    "idea": "If services earn a higher margin than devices, a larger share of services can lift group profit even with flat sales. Weight the margins by revenue.",
    "test": "Calculate the services share of both revenue and gross profit in the next quarter.",
    "risk": "Lower fees or a sharp drop in hardware volumes could overpower the mix benefit.",
    "report": {
      "form": "10-K",
      "end": "2026-09-26",
      "filed": "2026-11-03",
      "prior": "2025-09-27",
      "link": "https://www.sec.gov/Archives/edgar/data/320193/000032019326000026/R27.htm",
      "items": [
        [
          "iPhone",
          209586,
          254098
        ],
        [
          "Services",
          109158,
          123301
        ],
        [
          "Wearables, home & accessories",
          35686,
          35577
        ],
        [
          "Other revenue",
          61731,
          65858
        ]
      ],
      "sales": [
        416161,
        478834
      ],
      "net": [
        112010,
        132175
      ]
    },
    "history": {
      "from": "2025-12-04",
      "end": "2026-12-07",
      "close": 349.45999,
      "gain": 24.495895101678112,
      "benchmark": 5.369745242190205,
      "dd": -12.70622421617309
    },
    "sectorView": "Device replacement, advertising auctions and enterprise cloud contracts follow different cycles. Compare each business with the relevant alternative, then ask how much cash the next sale will require.",
    "advantage": "A large installed base supports services even when upgrades slow. Track device sales and the margin earned on services separately.",
    "links": [
      [
        "IDC · Global Q3 2026 smartphone shipment table",
        "https://www.idc.com/tech-market-trends/smartphone-market-share/"
      ]
    ]
  },
  "AXP": {
    "name": "American Express",
    "source": "https://stockanalysis.com/stocks/axp/",
    "sector": "Payments",
    "title": "Are higher card fees turning into profit?",
    "idea": "Annual fees can make revenue more predictable, but rewards, airport lounges and acquisition offers consume part of each fee. Retention after introductory offers is the key test.",
    "test": "Compare net card fees per account with rewards expense, billed business and renewal rates.",
    "risk": "Loan losses can rise even when spending is resilient. Check delinquencies before attributing higher interest income to better economics.",
    "history": {
      "from": "2025-12-04",
      "end": "2026-12-07",
      "close": 308.42999,
      "gain": -16.898828422439138,
      "benchmark": 5.369745242190205,
      "dd": -24.064022862011935
    }
  },
  "BA": {
    "name": "Boeing",
    "source": "https://stockanalysis.com/stocks/ba/",
    "sector": "Aerospace",
    "title": "Can aircraft deliveries release cash?",
    "idea": "An aircraft in inventory ties up labour and parts. Delivery can release a final payment, but rework and customer compensation can absorb the benefit. Orders alone do not show cash collection.",
    "test": "Compare commercial deliveries with changes in inventory, customer advances and free cash flow. Check whether the same aircraft programmes are driving each change.",
    "risk": "A parts shortage or additional inspection can delay acceptance. Rising inventory alongside higher production would challenge the cash recovery.",
    "history": {
      "from": "2025-12-04",
      "end": "2026-12-07",
      "close": 164.99001,
      "gain": -18.269178183979783,
      "benchmark": 5.369745242190205,
      "dd": -38.1756866220776
    }
  },
  "CAT": {
    "name": "Caterpillar",
    "source": "https://stockanalysis.com/stocks/cat/",
    "sector": "Industrials",
    "title": "Are dealers selling through their inventory?",
    "idea": "Factory shipments can rise because dealers restock, even if contractors buy fewer machines. Parts and service demand offer a second view of how hard the installed fleet is working.",
    "test": "Compare retail sales to end users with dealer inventory changes and the price versus manufacturing cost breakdown.",
    "risk": "Discounting to move surplus machinery could hurt both revenue per unit and factory margins.",
    "history": {
      "from": "2025-12-04",
      "end": "2026-12-07",
      "close": 563.69,
      "gain": -5.918387518371437,
      "benchmark": 5.369745242190205,
      "dd": -52.065921643986826
    }
  },
  "CSCO": {
    "name": "Cisco Systems",
    "source": "https://stockanalysis.com/stocks/csco/",
    "sector": "Technology",
    "title": "Will hardware upgrades lead to recurring revenue?",
    "idea": "A network refresh creates opportunities to sell security and management subscriptions. Renewal rates determine how much revenue remains when equipment orders slow.",
    "test": "Compare product orders, recurring revenue and remaining contract obligations. Separate acquired revenue from underlying demand.",
    "risk": "Customers can consolidate suppliers or postpone installations. Orders that do not convert into revenue deserve scrutiny.",
    "history": {
      "from": "2025-12-04",
      "end": "2026-12-07",
      "close": 110.64,
      "gain": 42.283950617283935,
      "benchmark": 5.369745242190205,
      "dd": -30.27692307692308
    }
  },
  "CVX": {
    "name": "Chevron",
    "source": "https://stockanalysis.com/stocks/cvx/",
    "sector": "Energy",
    "title": "Does production growth improve cash generation per barrel?",
    "idea": "More barrels only create value if the proceeds cover development, transport and operating costs. Comparing projects at similar oil prices helps isolate operating performance.",
    "test": "Track production, realised prices and upstream capital spending alongside operating cash flow before working capital movements.",
    "risk": "Project overruns and lower prices can coincide. Check whether capital spending rises faster than new production.",
    "history": {
      "from": "2025-12-04",
      "end": "2026-12-07",
      "close": 212.02,
      "gain": 39.24866276426264,
      "benchmark": 5.369745242190205,
      "dd": -21.52971449347453
    }
  },
  "DIS": {
    "name": "Walt Disney",
    "source": "https://stockanalysis.com/stocks/dis/",
    "sector": "Media",
    "title": "Can streaming profit replace lost television earnings?",
    "idea": "Higher subscription prices help only if churn stays manageable. Content spending supports several distribution channels, so one segment’s improvement may shift costs elsewhere.",
    "test": "Compare streaming operating profit, subscriber trends and average revenue per user with the decline in linear network profit.",
    "risk": "Sports rights renewals can raise fixed costs before new advertising or subscription revenue arrives.",
    "history": {
      "from": "2025-12-04",
      "end": "2026-12-07",
      "close": 132.94,
      "gain": 26.045320944344354,
      "benchmark": 5.369745242190205,
      "dd": -20.245081118398332
    }
  },
  "GE": {
    "name": "GE Aerospace",
    "source": "https://stockanalysis.com/stocks/ge/",
    "sector": "Aerospace",
    "title": "How much of the installed fleet is returning for service?",
    "idea": "Engines sold today can generate years of maintenance activity. Shop visits, parts consumption and contract pricing affect how much revenue each flight hour ultimately produces.",
    "test": "Compare commercial engine services revenue with departures, shop visits, parts availability and cash conversion.",
    "risk": "Long turnaround times can defer revenue while extra labour and supplier costs reduce service margins.",
    "history": {
      "from": "2025-12-04",
      "end": "2026-12-07",
      "close": 332.60999,
      "gain": 13.962174123284242,
      "benchmark": 5.369745242190205,
      "dd": -25.072134200723994
    }
  },
  "GS": {
    "name": "Goldman Sachs",
    "source": "https://stockanalysis.com/stocks/gs/",
    "sector": "Banks",
    "title": "Is the deal pipeline turning into fees?",
    "idea": "An announced acquisition can spend months awaiting approvals. Fees at closing, underwriting activity and recurring management fees have different sensitivities to markets.",
    "test": "Track completed deals, advisory revenue and compensation relative to revenue. Compare returns with the capital committed to trading.",
    "risk": "A strong trading quarter can conceal delayed deal completions or losses on investments.",
    "history": {
      "from": "2025-12-04",
      "end": "2026-12-07",
      "close": 801.5,
      "gain": -4.336204138400291,
      "benchmark": 5.369745242190205,
      "dd": -31.3678826533059
    }
  },
  "HD": {
    "name": "Home Depot",
    "source": "https://stockanalysis.com/stocks/hd/",
    "sector": "Retail",
    "title": "Is renovation demand recovering or are tickets simply larger?",
    "idea": "Large professional projects generate repeat purchases across product categories. Higher average tickets can also reflect price increases without more projects starting.",
    "test": "Compare transactions, average ticket and large-ticket sales with professional customer demand and inventory turns.",
    "risk": "High financing costs may keep homeowners focused on repairs while postponing higher-margin discretionary work.",
    "history": {
      "from": "2025-12-04",
      "end": "2026-12-07",
      "close": 352.20001,
      "gain": 0.29330522842767603,
      "benchmark": 5.369745242190205,
      "dd": -28.10382375920787
    }
  },
  "IBM": {
    "name": "IBM",
    "source": "https://stockanalysis.com/stocks/ibm/",
    "sector": "Technology",
    "title": "Do enterprise software renewals translate into cash?",
    "idea": "Recurring software contracts can support predictable gross profit. Consulting projects may consume cash first and only later lead to subscriptions.",
    "test": "Compare constant-currency software growth and recurring revenue with consulting bookings, receivables and free cash flow.",
    "risk": "Weak consulting utilisation or high acquisition spending could absorb gains from software mix.",
    "history": {
      "from": "2025-12-04",
      "end": "2026-12-07",
      "close": 268.07999,
      "gain": -12.958213349726066,
      "benchmark": 5.369745242190205,
      "dd": -37.49962222459611
    }
  },
  "INTC": {
    "name": "Intel",
    "source": "https://stockanalysis.com/stocks/intc/",
    "sector": "Semiconductors",
    "title": "Can factory utilisation improve before spending peaks?",
    "idea": "A chip factory spreads large fixed costs across usable output. Better yields can raise gross margin even without higher prices, while a new factory adds depreciation before it fills.",
    "test": "Check manufacturing milestones, external foundry sales and capital spending. Separate internal transfers from revenue earned from outside customers.",
    "risk": "A delayed process launch or poor yield can push customers to another manufacturer and prolong underutilisation.",
    "history": {
      "from": "2025-12-04",
      "end": "2026-12-07",
      "close": 55.64,
      "gain": 37.38271604938272,
      "benchmark": 5.369745242190205,
      "dd": -63.61572300269618
    }
  },
  "JNJ": {
    "name": "Johnson & Johnson",
    "sector": "Healthcare",
    "spot": 254.43,
    "eps": 6.58,
    "source": "https://stockanalysis.com/stocks/jnj/",
    "asof": "2026-12-21",
    "title": "Can new products offset mature drug sales?",
    "idea": "New medicines and medical devices can cushion a decline in a large established drug. Look separately at product sales and the cost of launching replacements.",
    "test": "Compare growth in newer medicines with lost sales on products facing competition.",
    "risk": "A slow launch or higher legal costs could absorb the earnings contribution.",
    "report": {
      "form": "10-Q",
      "end": "2026-09-27",
      "filed": "2026-10-21",
      "prior": "2025-09-28",
      "link": "https://www.sec.gov/Archives/edgar/data/200406/000020040626000197/jnj-20260927.htm",
      "items": [
        [
          "Innovative Medicine",
          15563,
          16757
        ],
        [
          "MedTech",
          8430,
          8642
        ]
      ],
      "sales": [
        23993,
        25399
      ],
      "net": [
        5152,
        210
      ]
    },
    "history": {
      "from": "2025-12-04",
      "end": "2026-12-07",
      "close": 267.91,
      "gain": 32.314302647175055,
      "benchmark": 5.369745242190205,
      "dd": -10.959120534277444
    },
    "sectorView": "A successful launch can add patients while rebates reduce revenue per prescription. The key is to measure how much new gross profit remains after lost exclusivity, manufacturing costs and the expense of developing the next drug.",
    "advantage": "Its medicines and device businesses have different drivers. A clinical launch can coincide with slower procedure growth or legal expenses.",
    "links": [
      [
        "IQVIA Institute · Global medicine use forecast, March 2026",
        "https://www.iqvia.com/blogs/2026/03/iqvia-institutes-2026-forecast-global-medicine-use-stays-strong-despite-headwinds"
      ],
      [
        "CMS · 2027 negotiated price cycle",
        "https://www.cms.gov/newsroom/press-releases/cms-delivers-savings-seniors-15-major-drugs-cancer-chronic-disease"
      ]
    ]
  },
  "JPM": {
    "name": "JPMorgan Chase",
    "source": "https://stockanalysis.com/stocks/jpm/",
    "sector": "Banks",
    "title": "What happens when deposit costs catch up with loan yields?",
    "idea": "The spread between asset yields and funding costs depends on how quickly depositors move into higher-paying products. Loan growth alone can obscure a shrinking spread.",
    "test": "Compare net interest income excluding markets with average deposits, deposit costs, provisions and net charge-offs.",
    "risk": "Falling lending spreads and higher credit losses can reinforce each other. Check reserves alongside loan growth.",
    "history": {
      "from": "2025-12-04",
      "end": "2026-12-07",
      "close": 314.78,
      "gain": -0.4175925207974607,
      "benchmark": 5.369745242190205,
      "dd": -15.471740697281632
    }
  },
  "KO": {
    "name": "Coca-Cola",
    "source": "https://stockanalysis.com/stocks/ko/",
    "sector": "Consumer staples",
    "title": "Can higher prices coexist with growing volumes?",
    "idea": "Brand strength matters when shoppers accept a higher price without buying fewer drinks. Package size, geography and currency can each move reported revenue differently.",
    "test": "Compare unit case volume with price and mix, then reconcile organic sales growth with currency movements.",
    "risk": "Smaller packs or weaker demand in high-margin markets can undermine apparent pricing gains.",
    "history": {
      "from": "2025-12-04",
      "end": "2026-12-07",
      "close": 96.34,
      "gain": 36.74946770759404,
      "benchmark": 5.369745242190205,
      "dd": -8.496812162824918
    }
  },
  "MCD": {
    "name": "McDonald's",
    "source": "https://stockanalysis.com/stocks/mcd/",
    "sector": "Restaurants",
    "title": "Can value promotions improve franchise economics?",
    "idea": "Discounts may increase visits but leave operators with less profit per order. Sustainable growth needs enough additional transactions to cover food, labour and occupancy costs.",
    "test": "Split comparable sales into traffic and average ticket. Check franchisee margins and net restaurant openings.",
    "risk": "A price war may support visits while weakening operators’ capacity to remodel or open restaurants.",
    "history": {
      "from": "2025-12-04",
      "end": "2026-12-07",
      "close": 284.07001,
      "gain": -7.930900112435979,
      "benchmark": 5.369745242190205,
      "dd": -32.305166246408255
    }
  },
  "MMM": {
    "name": "3M Company",
    "source": "https://stockanalysis.com/stocks/mmm/",
    "sector": "Industrials",
    "title": "Are savings reaching operating cash flow?",
    "idea": "Closing or simplifying production lines can reduce overhead. Restructuring cash costs and settlement payments may still keep cash available to shareholders below reported profit.",
    "test": "Reconcile organic volume, adjusted operating margin and cash payments for restructuring and legal obligations.",
    "risk": "Cost cuts that reduce service quality or product development can weaken future volume growth.",
    "history": {
      "from": "2025-12-04",
      "end": "2026-12-07",
      "close": 191.08,
      "gain": 12.88474035564482,
      "benchmark": 5.369745242190205,
      "dd": -19.134070213618937
    }
  },
  "MRK": {
    "name": "Merck & Co.",
    "source": "https://stockanalysis.com/stocks/mrk/",
    "sector": "Healthcare",
    "title": "Can new medicines replace mature product revenue?",
    "idea": "A successful launch needs regulatory approval, reimbursement and sustained prescribing. Late-stage trial results matter most when the addressable patient group is large enough to offset older medicines.",
    "test": "Compare sales growth outside the leading franchise with clinical milestones, launch costs and the timing of exclusivity losses.",
    "risk": "Clinical setbacks or narrower reimbursement could delay replacement sales while development costs continue.",
    "history": {
      "from": "2025-12-04",
      "end": "2026-12-07",
      "close": 143.05,
      "gain": 41.78808603429478,
      "benchmark": 5.369745242190205,
      "dd": -15.110258868648119
    }
  },
  "MSFT": {
    "name": "Microsoft",
    "sector": "AI infrastructure",
    "spot": 458.76,
    "eps": 19.15,
    "source": "https://stockanalysis.com/stocks/msft/",
    "asof": "2026-12-21",
    "title": "What will each new data centre earn?",
    "idea": "Azure could benefit if customers expand usage after the initial AI rollout. The key test is whether extra gross profit covers the cost of capacity.",
    "test": "Track Azure growth alongside cloud gross margin and capital spending.",
    "risk": "New servers start depreciating before customer demand arrives.",
    "report": {
      "form": "10-Q",
      "end": "2026-09-30",
      "filed": "2026-10-28",
      "prior": "2025-09-30",
      "link": "https://www.sec.gov/Archives/edgar/data/789019/000119312526436133/R39.htm",
      "items": [
        [
          "Azure",
          22384,
          33165
        ],
        [
          "Microsoft 365 cloud",
          23694,
          27778
        ],
        [
          "Licensing",
          8678,
          8407
        ],
        [
          "Search & advertising",
          5942,
          6554
        ],
        [
          "Xbox",
          5508,
          5379
        ],
        [
          "Industry solutions",
          4894,
          5337
        ],
        [
          "Windows OEM & devices",
          4551,
          3551
        ],
        [
          "Frontier & support",
          2022,
          2108
        ]
      ],
      "sales": [
        77673,
        92279
      ],
      "net": [
        27747,
        36629
      ]
    },
    "history": {
      "from": "2025-12-04",
      "end": "2026-12-07",
      "close": 458.57001,
      "gain": -4.631476166708248,
      "benchmark": 5.369745242190205,
      "dd": -28.289501001778405
    },
    "sectorView": "Cloud use is expanding quickly, but providers pay for equipment before customers start using it. The strongest evidence for a profitable build-out is rising revenue per installed server alongside stable margins and cash generation.",
    "advantage": "Existing enterprise contracts and developer tools ease procurement. Separate paid usage from credits and software bundled with computing.",
    "links": [
      [
        "Synergy · Q3 2026 spending, provider shares and definitions",
        "https://www.srgresearch.com/articles/cloud-market-growth-rate-surges-to-well-over-50-per-year-q3-revenues-reach-168-billion"
      ],
      [
        "IEA · Data-centre electricity scenarios through 2030",
        "https://www.iea.org/reports/key-questions-on-energy-and-ai/executive-summary"
      ]
    ]
  },
  "NKE": {
    "name": "NIKE",
    "source": "https://stockanalysis.com/stocks/nke/",
    "sector": "Consumer discretionary",
    "title": "Can cleaner inventory restore full-price sales?",
    "idea": "Reducing promotions can improve gross margin but also slow stock turnover. Wholesale partners may order cautiously until they see repeat demand for new products.",
    "test": "Compare inventory growth, wholesale revenue and direct-channel sales with gross margin and discount commentary.",
    "risk": "Old stock returning to discount channels could dilute the benefit of new launches.",
    "history": {
      "from": "2025-12-04",
      "end": "2026-12-07",
      "close": 34.19,
      "gain": -47.95250418632973,
      "benchmark": 5.369745242190205,
      "dd": -51.431100619651815
    }
  },
  "PFE": {
    "name": "Pfizer",
    "source": "https://stockanalysis.com/stocks/pfe/",
    "sector": "Healthcare",
    "title": "Can new launches cover revenue lost to competition?",
    "idea": "A new medicine can add sales while still reducing group earnings if launch and development costs are high. Cash collection matters when acquisitions also require debt service.",
    "test": "Track revenue from recent launches separately from mature products. Compare cost savings with cash restructuring charges.",
    "risk": "Patent expiries, weaker trial outcomes or slow adoption can leave a longer gap before new products contribute.",
    "history": {
      "from": "2025-12-04",
      "end": "2026-12-07",
      "close": 28.92,
      "gain": 12.529182879377432,
      "benchmark": 5.369745242190205,
      "dd": -17.09281961471103
    }
  },
  "PG": {
    "name": "Procter & Gamble",
    "source": "https://stockanalysis.com/stocks/pg/",
    "sector": "Consumer staples",
    "title": "Are shoppers staying with premium brands?",
    "idea": "Price increases can protect margins against raw material inflation. Sustained unit volume and market share help distinguish brand strength from short-term cost recovery.",
    "test": "Compare organic volume, price and mix across categories with commodity costs and gross margin.",
    "risk": "Trading down to private labels can make promotions necessary even after input costs fall.",
    "history": {
      "from": "2025-12-04",
      "end": "2026-12-07",
      "close": 176.77,
      "gain": 21.608420473307643,
      "benchmark": 5.369745242190205,
      "dd": -16.154306220095695
    }
  },
  "RTX": {
    "name": "RTX",
    "source": "https://stockanalysis.com/stocks/rtx/",
    "sector": "Defence",
    "title": "Does the order book translate into profitable deliveries?",
    "idea": "Defence orders support factory planning, but the cash profile depends on milestone payments and contract terms. Commercial engine maintenance introduces a separate source of demand and cost.",
    "test": "Compare segment margins, backlog conversion and free cash flow with service costs and customer compensation.",
    "risk": "Fixed-price contract revisions or longer engine inspections can consume cash before revenue catches up.",
    "history": {
      "from": "2025-12-04",
      "end": "2026-12-07",
      "close": 203.16,
      "gain": 18.592026151421393,
      "benchmark": 5.369745242190205,
      "dd": -20.05854716135762
    }
  },
  "TRV": {
    "name": "Travelers Companies",
    "source": "https://stockanalysis.com/stocks/trv/",
    "sector": "Insurance",
    "title": "Are premiums rising faster than claims costs?",
    "idea": "Renewal pricing improves underwriting only if it covers claim frequency and repair inflation. Investment income can mask deterioration in the insurance book.",
    "test": "Compare renewal pricing with the underlying combined ratio, excluding catastrophes and prior-year reserve changes. A ratio below 100% indicates an underwriting profit.",
    "risk": "Adverse reserve development may indicate earlier losses were underestimated.",
    "history": {
      "from": "2025-12-04",
      "end": "2026-12-07",
      "close": 408.73001,
      "gain": 44.50415257188784,
      "benchmark": 5.369745242190205,
      "dd": -10.2487261467197
    }
  },
  "UNH": {
    "name": "UnitedHealth Group",
    "source": "https://stockanalysis.com/stocks/unh/",
    "sector": "Healthcare",
    "title": "Can premiums catch up with medical utilisation?",
    "idea": "Insurance premiums are generally set before the full cost of care is known. More visits or more expensive treatments can compress margins until contracts reprice.",
    "test": "Compare premium growth per member, medical costs and the medical care ratio. Examine care delivery margins independently.",
    "risk": "Higher utilisation, reimbursement changes or delayed repricing could keep costs above the assumptions used in bids.",
    "history": {
      "from": "2025-12-04",
      "end": "2026-12-07",
      "close": 358.60001,
      "gain": 7.529467376217203,
      "benchmark": 5.369745242190205,
      "dd": -27.294677277980206
    }
  },
  "V": {
    "name": "Visa",
    "source": "https://stockanalysis.com/stocks/v/",
    "sector": "Payments",
    "title": "How much growth comes from cross-border spending?",
    "idea": "International transactions can earn different fees from domestic transactions. A change in travel patterns can therefore move revenue faster than total payment volume.",
    "test": "Compare cross-border volume, processed transactions and client incentives with net revenue growth.",
    "risk": "Higher incentives, routing competition or limits on fees may reduce revenue earned per transaction.",
    "history": {
      "from": "2025-12-04",
      "end": "2026-12-07",
      "close": 433.56,
      "gain": 32.54661777601291,
      "benchmark": 5.369745242190205,
      "dd": -17.350936905694148
    }
  },
  "VZ": {
    "name": "Verizon",
    "source": "https://stockanalysis.com/stocks/vz/",
    "sector": "Telecommunications",
    "title": "Do price increases survive customer churn?",
    "idea": "A higher monthly bill helps only while customers stay. Device subsidies and retention discounts can raise acquisition costs even when service revenue grows.",
    "test": "Compare wireless service revenue, postpaid phone churn, net additions and capital spending with free cash flow.",
    "risk": "Competitor promotions can force higher handset subsidies and slow debt reduction.",
    "history": {
      "from": "2025-12-04",
      "end": "2026-12-07",
      "close": 48.72,
      "gain": 18.08046534173533,
      "benchmark": 5.369745242190205,
      "dd": -19.047619047619058
    }
  },
  "WMT": {
    "name": "Walmart",
    "source": "https://stockanalysis.com/stocks/wmt/",
    "sector": "Retail",
    "title": "Can more online orders improve store economics?",
    "idea": "Existing stores can shorten delivery distances. The value of each order depends on basket size, picking time and route density, with advertising and memberships contributing separately.",
    "test": "Compare transaction counts and average ticket with e-commerce profitability, advertising revenue and fulfilment spending.",
    "risk": "A shift towards low-margin groceries or costly rapid delivery can limit profit growth despite higher sales.",
    "history": {
      "from": "2025-12-04",
      "end": "2026-12-07",
      "close": 125.72,
      "gain": 9.474050853361193,
      "benchmark": 5.369745242190205,
      "dd": -23.524590163934423
    }
  },
  "XOM": {
    "name": "Exxon Mobil",
    "source": "https://stockanalysis.com/stocks/xom/",
    "sector": "Energy",
    "title": "Do lower-cost projects improve returns through the cycle?",
    "idea": "New production can replace higher-cost barrels. Refining and chemical margins may move differently from crude prices, so consolidated earnings can hide divergent operating trends.",
    "test": "Compare upstream production and unit costs at similar realised prices. Review refining margins and cash flow after capital expenditure.",
    "risk": "Cost inflation or weak downstream margins could erode the benefit of additional production.",
    "history": {
      "from": "2025-12-04",
      "end": "2026-12-07",
      "close": 162.14999,
      "gain": 38.42409936827729,
      "benchmark": 5.369745242190205,
      "dd": -20.65084271301102
    }
  },
  "SPY": {
    "name": "State Street SPDR S&P 500 ETF",
    "source": "https://stockanalysis.com/etf/spy/",
    "sector": "US large-cap equities",
    "kind": "ETF",
    "title": "How broad is the rally?",
    "idea": "Large companies have more influence on the index. A gain led by a handful of companies can hide falling prices across much of the portfolio.",
    "test": "Compare the index with its equal-weighted equivalent and count how many sectors gained over the same period.",
    "risk": "If the largest holdings reverse together, gains elsewhere may provide little protection.",
    "history": {
      "from": "2025-12-04",
      "end": "2026-12-07",
      "close": 721.14001,
      "gain": 5.369745242190205,
      "benchmark": 5.369745242190205,
      "dd": -11.459526699372603
    }
  },
  "QQQ": {
    "name": "Invesco QQQ ETF",
    "source": "https://stockanalysis.com/etf/qqq/",
    "sector": "Nasdaq-100 equities",
    "kind": "ETF",
    "title": "Are profits keeping pace with valuations?",
    "idea": "A high share of expected earnings far in the future makes growth companies sensitive to the rate investors use to value those earnings today.",
    "test": "Compare changes in forward earnings estimates with changes in valuation multiples for the largest holdings.",
    "risk": "Overlapping positions in SPY and QQQ can amplify exposure to the same businesses.",
    "history": {
      "from": "2025-12-04",
      "end": "2026-12-07",
      "close": 644.15997,
      "gain": 3.406422769448092,
      "benchmark": 5.369745242190205,
      "dd": -19.904953001538306
    }
  },
  "IWM": {
    "name": "iShares Russell 2000 ETF",
    "source": "https://stockanalysis.com/etf/iwm/",
    "sector": "US small-cap equities",
    "kind": "ETF",
    "title": "Can smaller firms refinance on better terms?",
    "idea": "Companies that depend on bank credit may benefit quickly when lenders loosen terms. Lower policy rates alone do not guarantee cheaper funding.",
    "test": "Compare small business lending standards and interest expense with operating earnings.",
    "risk": "Credit losses can lead banks to tighten lending even as benchmark rates fall.",
    "history": {
      "from": "2025-12-04",
      "end": "2026-12-07",
      "close": 271.44,
      "gain": 7.791275204857628,
      "benchmark": 5.369745242190205,
      "dd": -15.890396276508568
    }
  },
  "DIA": {
    "name": "SPDR Dow Jones Industrial Average ETF",
    "source": "https://stockanalysis.com/etf/dia/",
    "sector": "US blue-chip equities",
    "kind": "ETF",
    "title": "Which stocks actually moved the Dow?",
    "idea": "A dollar move has the same index effect for each constituent before the index divisor is applied. A high-priced share therefore carries more weight for the same percentage move.",
    "test": "Rank constituents by absolute dollar change and check for stock splits before interpreting performance.",
    "risk": "A few high-priced stocks can dominate an index of just 30 companies.",
    "history": {
      "from": "2025-12-04",
      "end": "2026-12-07",
      "close": 504.42001,
      "gain": 5.291502175224871,
      "benchmark": 5.369745242190205,
      "dd": -11.372305226506507
    }
  },
  "MDY": {
    "name": "SPDR S&P MidCap 400 ETF",
    "source": "https://stockanalysis.com/etf/mdy/",
    "sector": "US mid-cap equities",
    "kind": "ETF",
    "title": "Are mid-sized firms turning orders into cash?",
    "idea": "Sales growth can absorb cash when inventory and receivables rise faster than revenue. That makes funding costs important even during expansion.",
    "test": "Compare operating cash flow and working capital with sales across the largest cyclical holdings.",
    "risk": "A slowdown can leave manufacturers with excess inventory and lower margins.",
    "history": {
      "from": "2025-12-04",
      "end": "2026-12-07",
      "close": 662.06,
      "gain": 9.043890009259957,
      "benchmark": 5.369745242190205,
      "dd": -12.67661823701518
    }
  },
  "XLK": {
    "name": "Technology Select Sector SPDR ETF",
    "source": "https://stockanalysis.com/etf/xlk/",
    "sector": "Information technology",
    "kind": "ETF",
    "title": "Is technology spending spreading beyond chips?",
    "idea": "Strong semiconductor demand can lift the sector before customers see a return on the equipment. Software renewals offer a separate test of demand.",
    "test": "Compare chip orders and customer capital budgets with software retention and operating margins.",
    "risk": "A few large customers cutting budgets could affect several suppliers at once.",
    "history": {
      "from": "2025-12-04",
      "end": "2026-12-07",
      "close": 157.23,
      "gain": 8.03586766070017,
      "benchmark": 5.369745242190205,
      "dd": -26.232678217821793
    }
  },
  "XLF": {
    "name": "Financial Select Sector SPDR ETF",
    "source": "https://stockanalysis.com/etf/xlf/",
    "sector": "Financials",
    "kind": "ETF",
    "title": "Are lending profits covering credit losses?",
    "idea": "A wider spread between loan yields and deposit costs can lift bank income. Higher provisions can absorb that benefit before it reaches earnings.",
    "test": "Read deposit costs, net interest margins and charge-offs together. Separate banks from insurers and capital markets firms.",
    "risk": "An abrupt rise in defaults can outweigh improved interest income.",
    "history": {
      "from": "2025-12-04",
      "end": "2026-12-07",
      "close": 56.25,
      "gain": 4.8266865449124285,
      "benchmark": 5.369745242190205,
      "dd": -15.230496453900699
    }
  },
  "XLE": {
    "name": "Energy Select Sector SPDR ETF",
    "source": "https://stockanalysis.com/etf/xle/",
    "sector": "Energy equities",
    "kind": "ETF",
    "title": "Do producers and refiners agree on the cycle?",
    "idea": "Higher crude prices can benefit producers while squeezing refiners if fuel prices lag. Integrated businesses combine both exposures.",
    "test": "Compare realised oil prices and production costs with refining margins and capital spending.",
    "risk": "A supply shock can lift crude temporarily while weakening demand for refined products.",
    "history": {
      "from": "2025-12-04",
      "end": "2026-12-07",
      "close": 62.49,
      "gain": 35.52374756018217,
      "benchmark": 5.369745242190205,
      "dd": -15.585038363171355
    }
  },
  "XLV": {
    "name": "Health Care Select Sector SPDR ETF",
    "source": "https://stockanalysis.com/etf/xlv/",
    "sector": "Health care",
    "kind": "ETF",
    "title": "Where is healthcare spending going?",
    "idea": "Rising treatment volumes can support manufacturers and providers while increasing claims for insurers. The portfolio can hold both sides of that transaction.",
    "test": "Track procedure volumes, insurance loss ratios and drug patent expiries separately.",
    "risk": "Payment reforms or a major patent expiry can offset steady demand for care.",
    "history": {
      "from": "2025-12-04",
      "end": "2026-12-07",
      "close": 185.34,
      "gain": 20.42885772767107,
      "benchmark": 5.369745242190205,
      "dd": -10.83645443196004
    }
  },
  "XLI": {
    "name": "Industrial Select Sector SPDR ETF",
    "source": "https://stockanalysis.com/etf/xli/",
    "sector": "Industrials",
    "kind": "ETF",
    "title": "How much of the backlog will become profit?",
    "idea": "A backlog supports future production only if orders hold and companies can deliver at a profit. Fixed-price contracts leave manufacturers exposed to rising costs.",
    "test": "Compare new orders with shipments, cancellation rates and the cash required for inventory.",
    "risk": "Long delivery delays can push revenue out while labour and materials must be paid for now.",
    "history": {
      "from": "2025-12-04",
      "end": "2026-12-07",
      "close": 166.91,
      "gain": 7.676931015865507,
      "benchmark": 5.369745242190205,
      "dd": -16.159986926169466
    }
  },
  "XLY": {
    "name": "Consumer Discretionary Select Sector SPDR ETF",
    "source": "https://stockanalysis.com/etf/xly/",
    "sector": "Consumer discretionary",
    "kind": "ETF",
    "title": "Are households buying more or paying more?",
    "idea": "Spending can rise because prices are higher even when shoppers buy fewer items. Discounting can reverse that pattern while reducing profits.",
    "test": "Compare transaction counts, average order values and gross margins across the largest retailers.",
    "risk": "A rise in borrowing costs can hit purchases financed with credit particularly hard.",
    "history": {
      "from": "2025-12-04",
      "end": "2026-12-07",
      "close": 117.33,
      "gain": -1.4613252708490787,
      "benchmark": 5.369745242190205,
      "dd": -15.14616125923547
    }
  },
  "XLP": {
    "name": "Consumer Staples Select Sector SPDR ETF",
    "source": "https://stockanalysis.com/etf/xlp/",
    "sector": "Consumer staples",
    "kind": "ETF",
    "title": "Can brands defend their shelf space?",
    "idea": "Staples producers can protect margins through price increases until customers switch to cheaper substitutes. Volume trends reveal how much pricing power remains.",
    "test": "Compare branded unit sales and promotions with private-label market share and input costs.",
    "risk": "Reliable demand for a product category does not guarantee demand for a particular brand.",
    "history": {
      "from": "2025-12-04",
      "end": "2026-12-07",
      "close": 92.45,
      "gain": 17.84576163161249,
      "benchmark": 5.369745242190205,
      "dd": -10.754360626597048
    }
  },
  "XLU": {
    "name": "Utilities Select Sector SPDR ETF",
    "source": "https://stockanalysis.com/etf/xlu/",
    "sector": "Utilities",
    "kind": "ETF",
    "title": "Will new infrastructure earn an adequate return?",
    "idea": "Power demand can justify investment in generation and networks. Shareholder returns depend on when regulators allow utilities to recover the cost.",
    "test": "Compare approved returns, project timelines and borrowing costs with the timing of rate decisions.",
    "risk": "Delays in cost recovery can leave utilities funding projects through debt or new shares.",
    "history": {
      "from": "2025-12-04",
      "end": "2026-12-07",
      "close": 44.16,
      "gain": 1.0295126973232538,
      "benchmark": 5.369745242190205,
      "dd": -17.766603813115434
    }
  },
  "XLB": {
    "name": "Materials Select Sector SPDR ETF",
    "source": "https://stockanalysis.com/etf/xlb/",
    "sector": "Materials",
    "kind": "ETF",
    "title": "Are materials producers retaining higher prices?",
    "idea": "The difference between selling prices and feedstock costs can matter more than the commodity price itself. Producers may also lose volume as customers run down inventory.",
    "test": "Compare realised selling prices, energy costs and utilisation across chemicals and metals holdings.",
    "risk": "Additional production capacity can lower margins even as end demand improves.",
    "history": {
      "from": "2025-12-04",
      "end": "2026-12-07",
      "close": 51.72,
      "gain": 16.920990166158024,
      "benchmark": 5.369745242190205,
      "dd": -12.383439015292808
    }
  },
  "XLRE": {
    "name": "Real Estate Select Sector SPDR ETF",
    "source": "https://stockanalysis.com/etf/xlre/",
    "sector": "S&P 500 real estate",
    "kind": "ETF",
    "title": "Can rent growth absorb higher refinancing costs?",
    "idea": "Many property owners reset rents and refinance debt on different schedules. A strong rental market can take years to flow through long leases.",
    "test": "Match upcoming debt maturities against lease renewals, occupancy and changes in cash rents.",
    "risk": "Expensive refinancing can reduce distributable cash before rents reset.",
    "history": {
      "from": "2025-12-04",
      "end": "2026-12-07",
      "close": 44.19,
      "gain": 7.7804878048780335,
      "benchmark": 5.369745242190205,
      "dd": -11.823516626820252
    }
  },
  "XLC": {
    "name": "Communication Services Select Sector SPDR ETF",
    "source": "https://stockanalysis.com/etf/xlc/",
    "sector": "Communication services",
    "kind": "ETF",
    "title": "Which businesses are driving communication services?",
    "idea": "Advertising platforms earn more when demand for ads rises. Network operators rely more on subscriber revenue and must also fund infrastructure.",
    "test": "Compare advertising prices and impressions with subscriber churn and network investment.",
    "risk": "A decline in advertising budgets can overwhelm stable subscription revenue elsewhere in the fund.",
    "history": {
      "from": "2025-12-04",
      "end": "2026-12-07",
      "close": 109.91,
      "gain": -5.078158735642124,
      "benchmark": 5.369745242190205,
      "dd": -16.805463024650223
    }
  },
  "SMH": {
    "name": "VanEck Semiconductor ETF",
    "source": "https://stockanalysis.com/etf/smh/",
    "sector": "Semiconductor equities",
    "kind": "ETF",
    "title": "Is chip demand reaching equipment suppliers?",
    "idea": "Designers, manufacturers and equipment suppliers earn revenue at different stages of the same cycle. Orders for new fabrication tools may lag sales of finished chips.",
    "test": "Track customer inventories, foundry utilisation and equipment orders across consecutive quarters.",
    "risk": "Double ordering during shortages can make underlying demand look stronger than it is.",
    "history": {
      "from": "2025-12-04",
      "end": "2026-12-07",
      "close": 423.32001,
      "gain": 17.068583598767063,
      "benchmark": 5.369745242190205,
      "dd": -40.19225038610203
    }
  },
  "IBB": {
    "name": "iShares Biotechnology ETF",
    "source": "https://stockanalysis.com/etf/ibb/",
    "sector": "Biotechnology equities",
    "kind": "ETF",
    "title": "Can companies finance the next clinical milestone?",
    "idea": "A trial result can change the value of a drug programme abruptly. Available cash determines whether a company may need to raise funds before that result arrives.",
    "test": "Compare cash runway with trial readout dates and regulatory decisions. Distinguish established producers from development-stage firms.",
    "risk": "Trial failures and discounted share issues can coincide when financing is scarce.",
    "history": {
      "from": "2025-12-04",
      "end": "2026-12-07",
      "close": 226.25,
      "gain": 31.45662657602695,
      "benchmark": 5.369745242190205,
      "dd": -9.763492063492063
    }
  },
  "VNQ": {
    "name": "Vanguard Real Estate ETF",
    "source": "https://stockanalysis.com/etf/vnq/",
    "sector": "US listed real estate",
    "kind": "ETF",
    "title": "Which property types have room to raise rents?",
    "idea": "Different property types reprice leases at different speeds. New supply in one local market can change rents even when national occupancy is stable.",
    "test": "Compare same-property income and leasing spreads across residential, industrial and commercial properties.",
    "risk": "Higher capitalisation rates can lower property values even with stable rental income.",
    "history": {
      "from": "2025-12-04",
      "end": "2026-12-07",
      "close": 96.25,
      "gain": 6.968215158924207,
      "benchmark": 5.369745242190205,
      "dd": -12.14462605250124
    }
  },
  "EFA": {
    "name": "iShares MSCI EAFE ETF",
    "source": "https://stockanalysis.com/etf/efa/",
    "sector": "Developed markets outside North America",
    "kind": "ETF",
    "title": "How much of the return came from currencies?",
    "idea": "A US dollar investor receives both the local share return and the effect of converting foreign currencies. Those components can pull in opposite directions.",
    "test": "Compare local equity returns with changes in the yen, euro and other major portfolio currencies.",
    "risk": "A strengthening dollar may erase local-market gains.",
    "history": {
      "from": "2025-12-04",
      "end": "2026-12-07",
      "close": 101.52,
      "gain": 5.959711929861178,
      "benchmark": 5.369745242190205,
      "dd": -11.644150353827776
    }
  },
  "EEM": {
    "name": "iShares MSCI Emerging Markets ETF",
    "source": "https://stockanalysis.com/etf/eem/",
    "sector": "Emerging-market equities",
    "kind": "ETF",
    "title": "Are emerging markets moving together?",
    "idea": "Exporters, domestic lenders and commodity producers respond differently to dollar strength and global trade. Country weights can conceal those differences.",
    "test": "Compare country contributions, local currencies and earnings revisions before attributing a move to emerging markets broadly.",
    "risk": "Currency stress and tighter funding can reinforce each other in economies reliant on foreign borrowing.",
    "history": {
      "from": "2025-12-04",
      "end": "2026-12-07",
      "close": 58.03,
      "gain": 6.8102337566722015,
      "benchmark": 5.369745242190205,
      "dd": -24.392641482937783
    }
  },
  "EWJ": {
    "name": "iShares MSCI Japan ETF",
    "source": "https://stockanalysis.com/etf/ewj/",
    "sector": "Japanese equities",
    "kind": "ETF",
    "title": "Who benefits from a weaker yen?",
    "idea": "A weaker yen may raise exporters’ reported profits while increasing import costs. It also reduces the dollar value of yen-denominated assets.",
    "test": "Compare local share returns with the exchange rate and separate overseas sales from domestic demand.",
    "risk": "An abrupt currency reversal can change earnings expectations and portfolio translation at the same time.",
    "history": {
      "from": "2025-12-04",
      "end": "2026-12-07",
      "close": 89.51,
      "gain": 7.043769433149971,
      "benchmark": 5.369745242190205,
      "dd": -15.998791784132083
    }
  },
  "FXI": {
    "name": "iShares China Large-Cap ETF",
    "source": "https://stockanalysis.com/etf/fxi/",
    "sector": "Chinese large-cap equities",
    "kind": "ETF",
    "title": "What does the large-cap basket capture?",
    "idea": "Large Chinese companies listed in Hong Kong can react to policy changes differently from smaller domestic firms. Sector concentration affects how much economic growth reaches the fund.",
    "test": "Compare major sector weights with changes in credit growth, consumer spending and earnings estimates.",
    "risk": "Regulatory changes or shifts in foreign investor access can move valuations independently of profits.",
    "history": {
      "from": "2025-12-04",
      "end": "2026-12-07",
      "close": 31.32,
      "gain": -20.325616891376242,
      "benchmark": 5.369745242190205,
      "dd": -23.835213339872496
    }
  },
  "TLT": {
    "name": "iShares 20+ Year Treasury Bond ETF",
    "source": "https://stockanalysis.com/etf/tlt/",
    "sector": "Long-dated US Treasuries",
    "kind": "ETF",
    "title": "How sensitive are long bonds to changes in yields?",
    "idea": "Long-dated Treasury prices can move sharply when investors revise inflation expectations or demand more compensation for holding long maturities.",
    "test": "Compare changes in long-term yields with current effective duration. Separate rate expectations from changes in the term premium.",
    "risk": "Long yields can rise even while short-term policy rates fall.",
    "history": {
      "from": "2025-12-04",
      "end": "2026-12-07",
      "close": 80.63,
      "gain": -8.974937909234592,
      "benchmark": 5.369745242190205,
      "dd": -15.09579387800043
    }
  },
  "IEF": {
    "name": "iShares 7-10 Year Treasury Bond ETF",
    "source": "https://stockanalysis.com/etf/ief/",
    "sector": "Intermediate US Treasuries",
    "kind": "ETF",
    "title": "Where is the Treasury curve moving?",
    "idea": "Intermediate Treasury yields reflect expectations for rates over several years. Their sensitivity sits between short bills and long bonds.",
    "test": "Compare movements in seven- and ten-year yields with the short end and check the fund’s duration.",
    "risk": "Persistent inflation can push intermediate yields higher and reduce bond prices.",
    "history": {
      "from": "2025-12-04",
      "end": "2026-12-07",
      "close": 90.97,
      "gain": -5.89634840177925,
      "benchmark": 5.369745242190205,
      "dd": -9.25604653536074
    }
  },
  "HYG": {
    "name": "iShares iBoxx $ High Yield Corporate Bond ETF",
    "source": "https://stockanalysis.com/etf/hyg/",
    "sector": "High-yield corporate bonds",
    "kind": "ETF",
    "title": "Is the extra yield enough for credit risk?",
    "idea": "High-yield bond returns depend on the spread over Treasuries and on how much investors recover when borrowers default. A large coupon alone reveals little about either.",
    "test": "Compare spreads with default rates, refinancing needs and interest coverage among lower-rated issuers.",
    "risk": "Credit spreads can widen quickly when liquidity falls, even if Treasury prices rise.",
    "history": {
      "from": "2025-12-04",
      "end": "2026-12-07",
      "close": 76.16,
      "gain": -5.684210526315791,
      "benchmark": 5.369745242190205,
      "dd": -6.183789110618387
    }
  },
  "LQD": {
    "name": "iShares iBoxx $ Investment Grade Corporate Bond ETF",
    "source": "https://stockanalysis.com/etf/lqd/",
    "sector": "Investment-grade corporate bonds",
    "kind": "ETF",
    "title": "Is duration or corporate credit driving returns?",
    "idea": "Investment-grade bond prices respond to both Treasury yields and corporate spreads. Falling government yields can mask a deterioration in credit conditions.",
    "test": "Compare the fund with Treasuries of similar duration and check changes in corporate spreads and ratings.",
    "risk": "A simultaneous rise in yields and spreads can magnify losses.",
    "history": {
      "from": "2025-12-04",
      "end": "2026-12-07",
      "close": 103.21,
      "gain": -6.992880958817704,
      "benchmark": 5.369745242190205,
      "dd": -8.852488363766565
    }
  },
  "GLD": {
    "name": "SPDR Gold Shares",
    "source": "https://stockanalysis.com/etf/gld/",
    "sector": "Gold bullion trust",
    "kind": "Bullion trust",
    "title": "What is changing the cost of holding gold?",
    "idea": "Gold produces no interest income. Higher real yields can raise the opportunity cost of holding it, while demand for a reserve asset can pull in the other direction.",
    "test": "Compare gold with inflation-adjusted Treasury yields, the dollar and changes in bullion holdings.",
    "risk": "The relationship with real yields can change during periods of unusually strong physical demand.",
    "history": {
      "from": "2025-12-04",
      "end": "2026-12-07",
      "close": 346.38,
      "gain": -10.526179836230721,
      "benchmark": 5.369745242190205,
      "dd": -34.89211403291216
    }
  },
  "SLV": {
    "name": "iShares Silver Trust",
    "source": "https://stockanalysis.com/etf/slv/",
    "sector": "Silver bullion trust",
    "kind": "Bullion trust",
    "title": "Is silver trading as a metal or a monetary asset?",
    "idea": "Industrial demand links silver to manufacturing activity. Investment demand also makes it sensitive to real rates and the dollar.",
    "test": "Compare silver with gold, industrial production and demand from electronics and solar manufacturers.",
    "risk": "A manufacturing downturn can weaken silver even when demand for gold is resilient.",
    "history": {
      "from": "2025-12-04",
      "end": "2026-12-07",
      "close": 40.89,
      "gain": -21.000772797527045,
      "benchmark": 5.369745242190205,
      "dd": -65.11363636363636
    }
  },
  "USO": {
    "name": "United States Oil Fund",
    "source": "https://stockanalysis.com/etf/uso/",
    "sector": "Crude-oil futures fund",
    "kind": "Commodity fund",
    "title": "How does the futures curve affect the return?",
    "idea": "The fund holds oil futures. Replacing expiring contracts with more expensive contracts in a rising curve can drag on returns even when spot crude is stable.",
    "test": "Compare the prices and weights of the contracts held with the next delivery months and inspect the roll schedule.",
    "risk": "A sharp change in the futures curve can make the fund diverge substantially from spot oil.",
    "history": {
      "from": "2025-12-04",
      "end": "2026-12-07",
      "close": 135.47,
      "gain": 89.76047065415325,
      "benchmark": 5.369745242190205,
      "dd": -32.48562156867014
    }
  }
};
