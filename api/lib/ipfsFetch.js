/** Server-side IPFS fetch. ipfs.io / dweb.link were sunset on 2026-09-21 and answer 429. */
export const SERVER_IPFS_GATEWAYS = [
  process.env.IPFS_GATEWAY,
  'https://ipfs.filebase.io/ipfs',
  'https://w3s.link/ipfs',
].filter(Boolean);

const GAE_COMPOSITOR_ORIGIN = (process.env.GAE_IMAGE_ORIGIN || 'https://afa-editor.ew.r.appspot.com').replace(/\/$/, '');

const fetchSingleGateway = async (gateway, cid, timeoutMs) => {
  const response = await fetch(`${gateway}/${cid}`, {
    redirect: 'follow',
    signal: AbortSignal.timeout(timeoutMs),
  });
  const type = response.headers.get('content-type') || '';
  if (!response.ok || !type.startsWith('image/')) {
    throw new Error(`${gateway} ${response.status} ${type}`);
  }
  return Buffer.from(await response.arrayBuffer());
};

/** Race configured IPFS gateways so the fastest healthy gateway wins within budget. */
export const fetchIpfsImage = async (cid, { timeoutMs = 10000 } = {}) => {
  if (!SERVER_IPFS_GATEWAYS.length) {
    throw new Error('no gateway');
  }
  try {
    return await Promise.any(
      SERVER_IPFS_GATEWAYS.map((gateway) => fetchSingleGateway(gateway, cid, timeoutMs))
    );
  } catch (error) {
    if (error && Array.isArray(error.errors) && error.errors.length > 0) {
      throw error.errors[0];
    }
    throw error ?? new Error('no gateway');
  }
};

/** Fallback to the GAE compositor if IPFS gateways are slow or down. */
export const fetchGaeFallbackImage = async (tokenId, { timeoutMs = 12000 } = {}) => {
  const url = `${GAE_COMPOSITOR_ORIGIN}/api/get-asset?tokenId=${encodeURIComponent(String(tokenId))}&assetType=AFA`;
  const response = await fetch(url, {
    redirect: 'follow',
    signal: AbortSignal.timeout(timeoutMs),
  });
  const type = response.headers.get('content-type') || '';
  if (!response.ok || !type.startsWith('image/')) {
    throw new Error(`gae ${response.status} ${type}`);
  }
  return Buffer.from(await response.arrayBuffer());
};
