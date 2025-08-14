import axios from 'axios';
import { VesuPosition } from './types';
import { BASE_API_URL } from './constants';

export async function fetchPositionsForAddress(address: string): Promise<VesuPosition[]> {
  const { data } = await axios.get<{ data: VesuPosition[] }>(
    `${BASE_API_URL}/positions`,
    {
      params: {
        walletAddress: address,
      },
    }
  );

  return data?.data || [];
}
