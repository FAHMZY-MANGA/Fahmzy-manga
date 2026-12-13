export interface CompanyFinancials {
  ticker: string;
  companyName: string;
  price: number;
  eps: number;
  bookValuePerShare: number;
  netIncome: number;
  totalEquity: number;
  totalDebt: number;
  revenueGrowthPct: number;
}

export interface MarketAnalysisResult {
  ticker: string;
  companyName: string;
  metrics: {
    per: number;
    pbv: number;
    roe: number;
    der: number;
  };
  valuationStatus: 'Undervalued' | 'Fair Value' | 'Overvalued';
  educationalSummary: string;
}

export function analyzeCompany(data: CompanyFinancials): MarketAnalysisResult {
  const per = data.eps > 0 ? data.price / data.eps : 0;
  const pbv =
    data.bookValuePerShare > 0 ? data.price / data.bookValuePerShare : 0;
  const roe =
    data.totalEquity > 0 ? (data.netIncome / data.totalEquity) * 100 : 0;
  const der =
    data.totalEquity > 0 ? data.totalDebt / data.totalEquity : 0;

  let valuationStatus: MarketAnalysisResult['valuationStatus'] = 'Fair Value';
  if (per > 0 && per < 12 && pbv < 1.5 && roe > 12) {
    valuationStatus = 'Undervalued';
  } else if (per > 25 || pbv > 4) {
    valuationStatus = 'Overvalued';
  }

  const educationalSummary = [
    `Emiten ${data.companyName} (${data.ticker}) memiliki Price to Earnings Ratio (PER) sebesar ${per.toFixed(2)}x dan Price to Book Value (PBV) sebesar ${pbv.toFixed(2)}x.`,
    `Tingkat profitabilitas terhadap ekuitas (ROE) tercatat di angka ${roe.toFixed(2)}% dengan rasio utang terhadap modal (DER) ${der.toFixed(2)}x.`,
    `Secara edukatif, saham ini berada pada kategori ${valuationStatus} dengan pertumbuhan pendapatan tahunan ${data.revenueGrowthPct}%.`,
  ].join(' ');

  return {
    ticker: data.ticker.toUpperCase(),
    companyName: data.companyName,
    metrics: {
      per: Number(per.toFixed(2)),
      pbv: Number(pbv.toFixed(2)),
      roe: Number(roe.toFixed(2)),
      der: Number(der.toFixed(2)),
    },
    valuationStatus,
    educationalSummary,
  };
}