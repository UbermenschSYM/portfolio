export type EkuboPool = {
  key_hash: string;
  token0: string;
  token1: string;
  fee: string;
  tick_spacing: number;
  extension: string;
  sqrt_ratio: string;
  tick: number;
  liquidity: string;
  lastUpdate: {
    event_id: string;
  };
};

export type EkuboToken = {
  name: string;
  symbol: string;
  decimals: number;
  l2_token_address: string;
  sort_order: number;
  total_supply: number | null;
  logo_url?: string;
};

export type EkuboPosition = {
  id: number;
  pool_key: EkuboPoolKey;
  bounds: {
    lower: number;
    upper: number;
  };
  metadata_url: string;
  image: string;
  minted_timestamp: number;
  is_closed: boolean;
};

export type EkuboPoolKey = {
  token0: string;
  token1: string;
  fee: string;
  tick_spacing: string;
  extension: string;
};
