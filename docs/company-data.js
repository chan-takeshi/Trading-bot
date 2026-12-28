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
      "gain": 38.42409936827729,
      "benchmark": 5.369745242190205,
      "dd": -20.65084271301102
    }
  }
};
