import {
  NetworkId,
  solanaNativeAddress,
  TokenPriceSource,
} from '@sonarwatch/portfolio-core';
import BigNumber from 'bignumber.js';
import { Cache } from '../../Cache';
import { Job, JobExecutor } from '../../Job';
import { fragmetricPid, platformId } from './constants';
import { FundAccountStruct } from './structs';
import {
  getParsedProgramAccounts,
  tokenAccountStruct,
} from '../../utils/solana';
import { getClientSolana } from '../../utils/clients';

const executor: JobExecutor = async (cache: Cache) => {
  const connection = getClientSolana();

  const sources: TokenPriceSource[] = [];

  const fundsAccounts = await getParsedProgramAccounts(
    connection,
    FundAccountStruct,
    fragmetricPid,
    [{ memcmp: { offset: 0, bytes: '9GKzjVzZPww' } }]
  );

  const allSupportedTokens = fundsAccounts.flatMap((fund) =>
    fund.supported_tokens.slice(0, fund.num_supported_tokens)
  );

  const allSupportedTokenAddresses = allSupportedTokens.map((token) =>
    token.mint.toString()
  );

  const prices = await cache.getTokenPricesAsMap(
    allSupportedTokenAddresses,
    NetworkId.solana
  );

  for (const fundAccount of fundsAccounts) {
    if (fundAccount.receipt_token_mint.toString() === solanaNativeAddress)
      continue;

    // we can take the price of the first supported token we have in cache to compute the price of the receipt token
    const firstValidUnderlyingToken = fundAccount.supported_tokens.find(
      (token) =>
        token.mint.toString() !== solanaNativeAddress &&
        prices.has(token.mint.toString())
    );

    if (!firstValidUnderlyingToken) continue;

    const price = prices.get(firstValidUnderlyingToken.mint.toString());
    if (!price) continue;

    const conversion =
      firstValidUnderlyingToken.one_token_as_receipt_token.shiftedBy(
        -firstValidUnderlyingToken.decimals
      );

    if (conversion.isZero()) continue;

    const receiptTokenPriceSource: TokenPriceSource = {
      address: fundAccount.receipt_token_mint.toString(),
      decimals: fundAccount.receipt_token_decimals,
      id: platformId,
      networkId: NetworkId.solana,
      platformId,
      price: new BigNumber(price.price).dividedBy(conversion).toNumber(),
      timestamp: Date.now(),
      weight: 1,
      link: 'https://app.fragmetric.xyz/restake/',
      sourceRefs: [{ address: fundAccount.pubkey.toString(), name: 'Vault' }],
    };

    sources.push(receiptTokenPriceSource);

    // tokens with no wrapper
    if (fundAccount.wrapped_token.mint.toString() === solanaNativeAddress)
      continue;

    // Retrieve balances of the receipt token inside the wrap reserve account
    const wrapTokensBalances = await connection.getTokenAccountsByOwner(
      fundAccount.wrap_account,
      {
        mint: fundAccount.receipt_token_mint,
      }
    );

    const wrapReceiptReserve = wrapTokensBalances.value
      .map(
        (balance) =>
          tokenAccountStruct.deserialize(balance.account.data)[0].amount
      )
      .reduce((a, b) => a.plus(b), new BigNumber(0))
      .dividedBy(10 ** fundAccount.receipt_token_decimals);

    const wrapSupply = fundAccount.wrapped_token.supply.dividedBy(
      10 ** fundAccount.wrapped_token.decimals
    );

    // Price source for the Wrapped Token (i.e wfragSOL)
    sources.push({
      address: fundAccount.wrapped_token.mint.toString(),
      decimals: fundAccount.wrapped_token.decimals,
      id: platformId,
      networkId: NetworkId.solana,
      platformId,
      price: wrapSupply
        .dividedBy(wrapReceiptReserve)
        .times(receiptTokenPriceSource.price)
        .toNumber(),
      timestamp: Date.now(),
      weight: 1,
      link: 'https://app.fragmetric.xyz/wrap/',
      sourceRefs: [
        { address: fundAccount.wrap_account.toString(), name: 'Vault' },
      ],
    });
  }

  await cache.setTokenPriceSources(sources);
};

const job: Job = {
  id: `${platformId}-pricing`,
  executor,
  labels: ['normal'],
};
export default job;
