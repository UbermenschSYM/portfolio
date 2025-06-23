import {
  NetworkIdType,
  PortfolioAssetAttributes,
  PortfolioAssetToken,
  PortfolioAssetType,
  TokenPrice,
  TokenPriceUnderlying,
  TokenYield,
  UsdValue,
  formatTokenAddress,
  fixUsdValue,
} from '@sonarwatch/portfolio-core';

export default function tokenPriceToAssetToken(
  address: string,
  amount: number,
  networkId: NetworkIdType,
  tokenPrice?: TokenPrice | TokenPriceUnderlying | null,
  price?: number,
  attributes?: PortfolioAssetAttributes,
  link?: string,
  tokenYield?: TokenYield | null
): PortfolioAssetToken {
  /*
    Some tokens, like the Morpho legacy token, are not tradable and therefore have a price of 0.
    The original Sonarwatch implementation treated all falsy values (including 0) as missing prices.
    This caused it to incorrectly ignore valid prices of 0. 

    This code has been updated to correctly treat 0 as a valid price,
    while still ignoring prices that are null or undefined.
  */
  let fPrice: UsdValue = null;
  let value: UsdValue = null;

  const fAmount = tokenPrice
    ? Number(amount.toFixed(tokenPrice.decimals))
    : amount;

  if (tokenPrice?.price != null) {
    fPrice = tokenPrice.price;
    value = fPrice * fAmount;
  } else if (price != null) {
    fPrice = price;
    value = fPrice * fAmount;
  }
  return {
    type: PortfolioAssetType.token,
    networkId,
    value: fixUsdValue(value),
    data: {
      address: formatTokenAddress(address, networkId),
      amount: fAmount,
      price: fPrice,
      yield: tokenYield?.yield,
    },
    attributes: attributes || {},
    link,
  };
}
