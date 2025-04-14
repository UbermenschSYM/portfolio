import BigNumber from 'bignumber.js';
import { ethereumNetwork } from '@sonarwatch/portfolio-core';
import { EvmClient } from '../../utils/clients/types';
import {
  WST_ETH_ADDRESS,
  ST_MATIC_ADDRESS,
  MATIC_TOKEN_ADDRESS,
} from './constants';
import { maticAbi, wstETHAbi } from './abis';
import { ElementRegistry } from '../../utils/elementbuilder/ElementRegistry';

export const getWstETHAsset = async (
  balance: bigint,
  client: EvmClient,
  elementRegistry: ElementRegistry
) => {
  const conversionResult = await client.readContract({
    address: WST_ETH_ADDRESS,
    abi: wstETHAbi,
    functionName: 'getStETHByWstETH',
    args: [balance],
  });

  const stETHAmount = new BigNumber((conversionResult as bigint).toString());

  const element = elementRegistry.addElementMultiple({
    label: 'Staked',
  });
  element.addAsset({
    address: ethereumNetwork.native.address,
    amount: stETHAmount.toString(),
  });
};

export const getStMATICAsset = async (
  balance: bigint,
  client: EvmClient,
  elementRegistry: ElementRegistry
) => {
  const conversionResult = await client.readContract({
    address: ST_MATIC_ADDRESS,
    abi: maticAbi,
    functionName: 'convertStMaticToMatic',
    args: [balance],
  });

  const maticAmount = new BigNumber(
    (conversionResult as bigint[]).at(0)?.toString() || '0'
  );

  const element = elementRegistry.addElementMultiple({
    label: 'Staked',
  });
  element.addAsset({
    address: MATIC_TOKEN_ADDRESS,
    amount: maticAmount.toString(),
  });
};
