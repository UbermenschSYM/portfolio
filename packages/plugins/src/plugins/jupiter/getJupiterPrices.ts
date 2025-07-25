import { PublicKey } from '@solana/web3.js';
import axios, { AxiosResponse } from 'axios';
import { PriceDataV3, PriceResponseV3 } from './types';
import { jupDatapiHeaderKey, jupDatapiHeaderValue } from './constants';
import sleep from '../../utils/misc/sleep';

const maxIdsPerRequest = 50;
const jupDatapiAssetsUrl = 'https://lite-api.jup.ag/price/v3';

export async function getJupiterPrices(mints: PublicKey[]) {
  let res;
  let subMints;
  let start = 0;
  let end = maxIdsPerRequest;
  const endpoint = `${jupDatapiAssetsUrl}`;

  const uniqueMints = [...new Set(mints.map((m) => m.toString()))];
  const prices: Map<string, PriceDataV3> = new Map();

  do {
    await sleep(1000); // 60 calls per minute
    subMints = uniqueMints.slice(start, end);

    let headers = {};
    if (jupDatapiHeaderKey && jupDatapiHeaderValue)
      headers = {
        [jupDatapiHeaderKey]: jupDatapiHeaderValue,
      };

    res = await axios.get<unknown, AxiosResponse<PriceResponseV3>>(endpoint, {
      params: {
        ids: subMints.map((m) => m.toString()).join(','),
      },
      headers,
    });

    start = end;
    end += maxIdsPerRequest;
    for (const [id, asset] of Object.entries(res.data)) {
      if (asset?.usdPrice) prices.set(id, asset);
    }
  } while (uniqueMints.at(start));

  return prices;
}
