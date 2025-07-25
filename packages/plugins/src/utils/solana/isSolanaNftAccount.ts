import { ParsedAccount } from './types';
import { TokenAccount } from './structs';

export function isSolanaNftAccount(
  account: Pick<ParsedAccount<TokenAccount>, 'amount'>
) {
  // nfts on sol should have 1 amount
  return account.amount.isEqualTo(1);
}
