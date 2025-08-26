import { NetworkId } from '@sonarwatch/portfolio-core';
import { Connection, FetchMiddleware, Commitment } from '@solana/web3.js';
import * as https from 'node:https';
import { getBasicAuthHeaders } from '../misc/getBasicAuthHeaders';
import { getRpcEndpoint } from './constants';
import { SolanaClient } from './types';
import { SolanaClientParams } from './getClientSolana';
import getSolanaDasEndpoint from './getSolanaDasEndpoint';

/**
 * a single https agent to reuse connections across requests and avoid opening new connections for each request.
 */
const httpAgent = new https.Agent({
  keepAlive: true,
  maxSockets: 32,
});

export default function getClientSolanaDas(
  params?: SolanaClientParams
): SolanaClient {
  const rpcEndpoint = getSolanaDasEndpoint();
  const httpHeaders = rpcEndpoint.basicAuth
    ? getBasicAuthHeaders(
        rpcEndpoint.basicAuth.username,
        rpcEndpoint.basicAuth.password
      )
    : undefined;

  let fetchMiddleware: FetchMiddleware | undefined;
  if (
    process.env['PORTFOLIO_RPC_LOGS'] === 'true' &&
    !params?.forceDisableLogs
  ) {
    const reqs: Record<string, number> = {
      total: 0,
    };
    fetchMiddleware = (info, init, fetch) => {
      const { method } = JSON.parse(init?.body?.toString() || '{}');
      if (typeof method !== 'string') return;
      if (!reqs[method]) reqs[method] = 0;
      reqs[method] += 1;
      reqs['total'] += 1;
      if (reqs['total'] % 5 === 1) {
        // eslint-disable-next-line no-console
        console.log(`DAS RPC Requests: ${JSON.stringify(reqs, undefined, 2)}`);
      }
      fetch(info, init);
    };
  }

  return new Connection(rpcEndpoint.url, {
    commitment: params?.commitment || 'confirmed',
    httpHeaders,
    fetchMiddleware,
    httpAgent,
  });
}
