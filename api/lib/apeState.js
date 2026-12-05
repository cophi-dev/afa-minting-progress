import { listMintRecords } from './mintStore.js';
import { CONTRACT_ADDRESS, MAX_TOKEN_ID } from './constants.js';

const OWNER_OF_SELECTOR = '6352211e';
const PUBLIC_ETH_RPCS = [
  process.env.ETH_RPC_URL,
  'https://ethereum-rpc.publicnode.com',
  'https://eth.drpc.org',
].filter(Boolean);

export const parseApeId = (value) => {
  const raw = Array.isArray(value) ? value[0] : value;
  if (!/^\d{1,4}$/.test(String(raw ?? ''))) return null;
  const id = Number(raw);
  return id >= 0 && id <= MAX_TOKEN_ID ? id : null;
};

export const isMinted = async (id) => {
  const records = await listMintRecords();
  return records.some((r) => r.token_id === id);
};

/** Direct on-chain ownerOf fallback for brand-new mints before webhook/backfill lands. */
export const isMintedOnChain = async (id, { timeoutMs = 4000 } = {}) => {
  const tokenHex = Number(id).toString(16).padStart(64, '0');
  const body = JSON.stringify({
    jsonrpc: '2.0',
    id: 1,
    method: 'eth_call',
    params: [{ to: CONTRACT_ADDRESS, data: `0x${OWNER_OF_SELECTOR}${tokenHex}` }, 'latest'],
  });
  for (const rpc of PUBLIC_ETH_RPCS) {
    try {
      const response = await fetch(rpc, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body,
        signal: AbortSignal.timeout(timeoutMs),
      });
      if (!response.ok) continue;
      const data = await response.json();
      if (data?.error) continue;
      const result = String(data?.result || '');
      if (result.length >= 42 && result !== '0x' && !/^0x0+$/i.test(result)) {
        return true;
      }
      return false;
    } catch {
      // Try next RPC
    }
  }
  return false;
};

export const isMintedWithChainFallback = async (id) => {
  if (await isMinted(id)) return true;
  return isMintedOnChain(id);
};

export const apeCopy = (id, minted) => (minted
  ? { title: `Ape #${id} is facing you.`, subtitle: 'This Ape Facing Ape is minted. Open it in the editor and dress it up.' }
  : { title: `Ape #${id} is still looking the other way.`, subtitle: 'Mint to reveal this Ape Facing Ape.' });
