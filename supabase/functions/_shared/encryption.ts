function toHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');
}

async function deriveKey(secret: string): Promise<CryptoKey> {
  const encoded = new TextEncoder().encode(secret);
  const digest = await crypto.subtle.digest('SHA-256', encoded);

  return crypto.subtle.importKey(
    'raw',
    digest,
    { name: 'AES-GCM' },
    false,
    ['encrypt', 'decrypt'],
  );
}

export async function encryptText(plainText: string, secret: string): Promise<string> {
  const key = await deriveKey(secret);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encoded = new TextEncoder().encode(plainText);
  const encrypted = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    key,
    encoded,
  );

  return `v1:${toHex(iv)}:${toHex(new Uint8Array(encrypted))}`;
}

function fromHex(value: string): Uint8Array {
  const bytes = value.match(/.{1,2}/g)?.map((byte) => Number.parseInt(byte, 16)) || [];
  return new Uint8Array(bytes);
}

export async function decryptText(encryptedText: string, secret: string): Promise<string> {
  const [version, ivHex, payloadHex] = encryptedText.split(':');
  if (version !== 'v1' || !ivHex || !payloadHex) {
    throw new Error('Unsupported encrypted value.');
  }

  const key = await deriveKey(secret);
  const decrypted = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: fromHex(ivHex) },
    key,
    fromHex(payloadHex),
  );

  return new TextDecoder().decode(decrypted);
}
