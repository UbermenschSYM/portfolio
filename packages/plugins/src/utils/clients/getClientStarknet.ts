import { NetworkId } from '@sonarwatch/portfolio-core';
import { RpcProvider } from 'starknet';
import { getRpcEndpoint } from './constants';
import { getBasicAuthHeaders } from '../misc/getBasicAuthHeaders';

export default function getClientStarknet(): RpcProvider {
  const rpcEndpoint = getRpcEndpoint(NetworkId.starknet);

  const headers = rpcEndpoint.basicAuth
    ? getBasicAuthHeaders(
        rpcEndpoint.basicAuth.username,
        rpcEndpoint.basicAuth.password
      )
    : undefined;

  return new RpcProvider({ nodeUrl: rpcEndpoint.url, headers });
}
