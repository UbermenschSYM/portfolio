import {
  EvmNetworkIdType,
  formatEvmAddress,
  plumeNetwork,
} from '@sonarwatch/portfolio-core';
import { ROYCO_API_URL } from './constant';
import axios from 'axios';
import { DepositPositionResponse } from './types';
import { Address } from 'viem';

export type UserPositions = {
  depositsRaw: {
    address: string;
    amount: string;
  }[];
  incentivesRaw: {
    address: string;
    amount: string;
  }[];
};

export async function getUserDepositPositions(
  networkId: EvmNetworkIdType,
  address: Address
): Promise<UserPositions> {
  try {
    const url = `${ROYCO_API_URL}${address}`;

    const { data } = await axios.post<DepositPositionResponse>(url);

    const targetChainId = plumeNetwork.chainId;

    const incentivesRaw = data.incentiveTokens
      .filter(({ chainId }) => chainId === targetChainId)
      .map(({ contractAddress, rawAmount }) => ({
        address: formatEvmAddress(contractAddress),
        amount: rawAmount,
      }));

    const depositsRaw = data.positions
      .filter(({ depositToken }) => depositToken.chainId === targetChainId)
      .map(({ depositToken }) => ({
        address: formatEvmAddress(depositToken.contractAddress),
        amount: depositToken.rawAmount,
      }));

    return { depositsRaw, incentivesRaw };
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : String(e);
    throw new Error(
      `[Royco] Failed to fetch positions for address on ${networkId}: ${msg}`
    );
  }
}
