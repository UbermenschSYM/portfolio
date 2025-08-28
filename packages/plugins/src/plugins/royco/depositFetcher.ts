import { EvmNetworkIdType } from '@sonarwatch/portfolio-core';
import { Cache } from '../../Cache';
import { Fetcher, FetcherExecutor } from '../../Fetcher';
import { ElementRegistry } from '../../utils/elementbuilder/ElementRegistry';
import { getUserDepositPositions } from './depositPositionHelper';
import { Address } from 'viem';

export default function getDepositFetcher(
  networkId: EvmNetworkIdType,
  platformId: string
): Fetcher {
  const executor: FetcherExecutor = async (owner: string, cache: Cache) => {
    const depositPositions = await getUserDepositPositions(
      networkId,
      owner as Address
    );

    const depositsRaw = depositPositions.depositsRaw;
    const incentivesRaw = depositPositions.incentivesRaw;

    if (!depositsRaw.length && !incentivesRaw.length) return [];

    const registry = new ElementRegistry(networkId, platformId);
    const element = registry
      .addElementLiquidity({
        label: 'Deposit',
      })
      .addLiquidity();

    depositsRaw.forEach((deposit) => {
      element.addAsset({
        address: deposit.address,
        amount: deposit.amount,
      });
    });

    incentivesRaw.forEach((incentive) => {
      element.addRewardAsset({
        address: incentive.address,
        amount: incentive.amount,
      });
    });

    return registry.getElements(cache);
  };

  return {
    id: `${platformId}-${networkId}-deposit-positions`,
    executor,
    networkId,
  };
}
