export type VesuPosition = EarnPosition | MultiplyPosition | BorrowPosition;

type EarnPosition = {
  type: 'earn';
  pool: Pool;
  isDeprecated: boolean;
  walletAddress: string;
  collateral: Token;
  collateralShares: Token;
};

type BaseDebtPosition = {
  pool: Pool;
  walletAddress: string;
  ltv: {
    max: { value: string; decimals: number };
    current: Fixed;
  };
  healthFactor: string;
  collateral: Token;
  debt: Token;
  rebalancing: {
    isEnabled: boolean;
  };
};

type MultiplyPosition = BaseDebtPosition & {
  type: 'multiply';
};

type BorrowPosition = BaseDebtPosition & {
  type: 'borrow';
};

type Fixed = { value: string; decimals: number };

type Token = {
  address: string;
  name: string;
  symbol: string;
  decimals: number;
  value: string;
  usdPrice?: Fixed;
};

type Pool = {
  id: string;
  name: string;
  extensionContractAddress: string;
};
