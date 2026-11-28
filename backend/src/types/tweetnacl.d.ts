declare module 'tweetnacl' {
  export interface BoxKeyPair {
    publicKey: Uint8Array;
    secretKey: Uint8Array;
  }

  export interface SignKeyPair {
    publicKey: Uint8Array;
    secretKey: Uint8Array;
  }

  export function box(
    message: Uint8Array,
    nonce: Uint8Array,
    theirPublicKey: Uint8Array,
    mySecretKey: Uint8Array,
  ): Uint8Array;

  export function box_open(
    box_: Uint8Array,
    nonce: Uint8Array,
    theirPublicKey: Uint8Array,
    mySecretKey: Uint8Array,
  ): Uint8Array | null;

  export function randomBytes(length: number): Uint8Array;
  export function hash(message: Uint8Array): Uint8Array;
  export function box_keyPair(): BoxKeyPair;
  export function sign_keyPair(): SignKeyPair;
  export function crypto_sign_keypair(): SignKeyPair;

  const nacl: {
    box: (message: Uint8Array, nonce: Uint8Array, theirPublicKey: Uint8Array, mySecretKey: Uint8Array) => Uint8Array;
    box_open: (box_: Uint8Array, nonce: Uint8Array, theirPublicKey: Uint8Array, mySecretKey: Uint8Array) => Uint8Array | null;
    randomBytes: (length: number) => Uint8Array;
    hash: (message: Uint8Array) => Uint8Array;
    box_keyPair: () => BoxKeyPair;
    sign_keyPair: () => SignKeyPair;
    crypto_sign_keypair: () => SignKeyPair;
    sign: {
      detached: {
        verify: (message: Uint8Array, signature: Uint8Array, publicKey: Uint8Array) => boolean;
      };
    };
    util: {
      decodeBase64: (string: string) => Uint8Array;
      decodeUTF8: (string: string) => Uint8Array;
      encodeBase64: (uint8Array: Uint8Array) => string;
      encodeUTF8: (string: string) => Uint8Array;
    };
  };

  export default nacl;
}
