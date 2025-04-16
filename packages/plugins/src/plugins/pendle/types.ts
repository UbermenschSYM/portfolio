type Price = {
  usd: number;
  acc?: number;
};

export type BaseAssetType =
  | 'PT'
  | 'YT'
  | 'SY'
  | 'PENDLE_LP'
  | 'GENERIC'
  | 'IB'
  | 'NATIVE';

export type PendleAsset = {
  id: string;
  chainId: number;
  address: string;
  symbol: string;
  decimals: number;
  expiry: string | null;
  accentColor?: string | null;
  price: Price;
  priceUpdatedAt: string;
  name: string;
  baseType: BaseAssetType;
  types: BaseAssetType[];
  underlyingPool: string;
  proSymbol: string;
  proIcon: string;
  zappable: boolean;
  simpleName: string;
  simpleSymbol: string;
  simpleIcon: string;
  proName: string;
  protocol?: string;
};

export type Liquidity = {
  usd: number;
  acc: number;
};

export type TradingVolume = {
  usd: number;
};

// Some result items include an extendedInfo block.
export type ExtendedInfo = {
  floatingPt: number;
  floatingSy: number;
  pyUnit: string;
  ptEqualsPyUnit: boolean;
  underlyingAssetWorthMore: string;
  movement10Percent: {
    ptMovementUpUsd: number;
    ptMovementDownUsd: number;
    ytMovementUpUsd: number;
    ytMovementDownUsd: number;
  };
  feeRate: number;
  yieldRange: {
    min: number;
    max: number;
  };
  nativeWithdrawalURL?: string;
  sySupplyCap?: number;
  syCurrentSupply?: number;
};

export type PendleResult = {
  id: string;
  chainId: number;
  address: string;
  symbol: string;
  expiry: string;
  pt: PendleAsset;
  yt: PendleAsset;
  sy: PendleAsset;
  lp: PendleAsset;
  accountingAsset: PendleAsset;
  underlyingAsset: PendleAsset;
  basePricingAsset: PendleAsset;
  protocol: string;
  underlyingPool: string;
  proSymbol: string;
  proIcon: string;
  assetRepresentation?: string;
  isWhitelistedPro: boolean;
  isWhitelistedSimple: boolean;
  votable: boolean;
  isActive: boolean;
  isWhitelistedLimitOrder: boolean;
  accentColor: string;
  totalPt: number;
  totalSy: number;
  totalLp: number;
  liquidity: Liquidity;
  tradingVolume: TradingVolume;
  underlyingInterestApy: number;
  underlyingRewardApy: number;
  underlyingApy: number;
  impliedApy: number;
  ytFloatingApy: number;
  ptDiscount: number;
  swapFeeApy: number;
  pendleApy: number;
  arbApy: number;
  aggregatedApy: number;
  maxBoostedApy: number;
  lpRewardApy: number;
  voterApy: number;
  ytRoi: number;
  ptRoi: number;
  dataUpdatedAt: string;
  categoryIds: string[];
  timestamp: string;
  scalarRoot: number;
  initialAnchor: number;
  extendedInfo: ExtendedInfo;
  isFeatured: boolean;
  isPopular: boolean;
  tvlThresholdTimestamp: string;
  isNew: boolean;
  name: string;
  simpleName: string;
  simpleSymbol: string;
  simpleIcon: string;
  proName: string;
  // Optional farm fields:
  farmName?: string;
  farmSymbol?: string;
  farmSimpleName?: string;
  farmSimpleSymbol?: string;
  farmSimpleIcon?: string;
  farmProName?: string;
  farmProSymbol?: string;
  farmProIcon?: string;
};

export type ApiResponse = {
  total: number;
  limit: number;
  skip: number;
  results: PendleResult[];
};

export type MerkleTreeJSON = {
  sumAmountToFund: string;
  merkleRoot: string;
  rawUserLeaves: string[];
  usersLeafData: Record<string, MerkleLeafData>; // key is lowercase user address
};

type MerkleLeafData = {
  amount: string;
  leaf: string;
};

export type GithubContent = {
  name: string;
  path: string;
  sha: string;
  size: number;
  url: string;
  html_url: string;
  git_url: string;
  download_url: string | null; // can be null for directories
  type: 'file' | 'dir' | 'symlink' | 'submodule';
  _links: {
    self: string;
    git: string;
    html: string;
  };
};
