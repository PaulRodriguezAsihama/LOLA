import {authenticate} from '@loopback/authentication';
import {authorize} from '@loopback/authorization';
import {inject} from '@loopback/core';
import {repository} from '@loopback/repository';
import {get, HttpErrors, post, requestBody} from '@loopback/rest';
import {SecurityBindings, securityId, UserProfile} from '@loopback/security';
import {TokenServiceBindings} from '@loopback/authentication-jwt';
import {PublicKey} from '@solana/web3.js';
import nacl from 'tweetnacl';
import {UserRole} from '../enums';
import {User, Wallet} from '../models';
import {UserRepository, WalletRepository} from '../repositories';
import {CustomJwtService} from '../services/custom-jwt.service';
import {newWalletRequest} from './requests/wallet.request';
import {getUserWalletResponses, postWalletResponses} from './responses/wallet.response';

// ---------------------------------------------------------------------------
// In-memory challenge store for wallet-based authentication
// ---------------------------------------------------------------------------
interface ChallengeEntry {
  nonce: string;
  challenge: string;
  createdAt: number;
}

const challengeStore = new Map<string, ChallengeEntry>();

// Cleanup expired challenges every 60 seconds
setInterval(() => {
  const now = Date.now();
  for (const [key, value] of challengeStore.entries()) {
    if (now - value.createdAt > 5 * 60 * 1000) {
      challengeStore.delete(key);
    }
  }
}, 60 * 1000);

// ---------------------------------------------------------------------------
// Controller
// ---------------------------------------------------------------------------
export class WalletController {
  constructor(
    @repository(WalletRepository)
    private walletRepository: WalletRepository,
    @repository(UserRepository)
    private userRepository: UserRepository,
    @inject(TokenServiceBindings.TOKEN_SERVICE)
    private jwtService: CustomJwtService,
  ) { }

  // -----------------------------------------------------------------------
  // PUBLIC ENDPOINTS (wallet auth – no authentication required)
  // -----------------------------------------------------------------------

  /**
   * Step 1 – Request a challenge message to sign with the user's Solana wallet.
   * Returns `{ challenge, nonce }`. The challenge must be signed off-chain
   * and submitted together with the nonce to `/wallet/login`.
   */
  @post('/wallet/challenge', {
    summary: 'Get a challenge message to sign with a Solana wallet',
    responses: {
      200: {
        description: 'Challenge message and nonce',
        content: {
          'application/json': {
            schema: {
              type: 'object',
              properties: {
                challenge: {type: 'string'},
                nonce: {type: 'string'},
              },
            },
          },
        },
      },
    },
  })
  async requestChallenge(
    @requestBody({
      description: 'Solana wallet address',
      required: true,
      content: {
        'application/json': {
          schema: {
            type: 'object',
            required: ['walletAddress'],
            properties: {
              walletAddress: {type: 'string', description: 'Solana wallet public key (base58)'},
            },
          },
        },
      },
    })
    body: {walletAddress: string},
  ): Promise<{challenge: string; nonce: string}> {
    const {walletAddress} = body;

    // Validate that the address is a valid Solana public key
    try {
      new PublicKey(walletAddress);
    } catch {
      throw new HttpErrors.BadRequest('Invalid wallet address');
    }

    // Generate a unique nonce and build the challenge message
    const nonce = crypto.randomUUID();
    const challenge = `CattleToken wants you to sign in with your Solana wallet.\n\nNonce: ${nonce}`;

    challengeStore.set(walletAddress, {nonce, challenge, createdAt: Date.now()});

    return {challenge, nonce};
  }

  /**
   * Step 2 – Verify the signed challenge and return a JWT.
   * If the wallet address is new, a user account is created automatically.
   */
  @post('/wallet/login', {
    summary: 'Login or register with a Solana wallet signature',
    responses: {
      200: {
        description: 'JWT token',
        content: {
          'application/json': {
            schema: {
              type: 'object',
              properties: {
                token: {type: 'string'},
              },
            },
          },
        },
      },
    },
  })
  async loginWithWallet(
    @requestBody({
      description: 'Wallet address, signature bytes and nonce',
      required: true,
      content: {
        'application/json': {
          schema: {
            type: 'object',
            required: ['walletAddress', 'signature', 'nonce'],
            properties: {
              walletAddress: {type: 'string'},
              signature: {
                type: 'array',
                items: {type: 'number'},
                description: 'Signature bytes returned by the wallet after signing the challenge',
              },
              nonce: {type: 'string'},
            },
          },
        },
      },
    })
    body: {walletAddress: string; signature: number[]; nonce: string},
  ): Promise<{token: string}> {
    const {walletAddress, signature, nonce} = body;

    // Validate wallet address
    let publicKey: PublicKey;
    try {
      publicKey = new PublicKey(walletAddress);
    } catch {
      throw new HttpErrors.BadRequest('Invalid wallet address');
    }

    // Look up the challenge
    const stored = challengeStore.get(walletAddress);
    if (!stored || stored.nonce !== nonce) {
      throw new HttpErrors.Unauthorized(
        'Invalid or expired challenge. Please request a new one.',
      );
    }

    // Check 5-minute expiry
    if (Date.now() - stored.createdAt > 5 * 60 * 1000) {
      challengeStore.delete(walletAddress);
      throw new HttpErrors.Unauthorized(
        'Challenge expired. Please request a new one.',
      );
    }

    // Verify the cryptographic signature
    const message = new TextEncoder().encode(stored.challenge);
    const signatureBytes = Uint8Array.from(signature);
    const publicKeyBytes = publicKey.toBytes();

    const isValid = nacl.sign.detached.verify(
      message,
      signatureBytes,
      publicKeyBytes,
    );

    if (!isValid) {
      throw new HttpErrors.Unauthorized('Invalid signature');
    }

    // Consume the challenge (single-use)
    challengeStore.delete(walletAddress);

    // -----------------------------------------------------------------------
    // Find or create user
    // -----------------------------------------------------------------------
    const existingWallet = await this.walletRepository.findOne({
      where: {address: walletAddress},
    });

    let user: User;

    if (existingWallet) {
      // Wallet known → fetch the linked user
      user = await this.userRepository.findById(existingWallet.userId);
    } else {
      // New wallet → auto-register user with a synthetic email
      const syntheticEmail = `${walletAddress}@cattle-token.com`;

      // Safety check – guard against duplicates
      const existingUser = await this.userRepository.findOne({
        where: {email: syntheticEmail},
      });

      if (existingUser) {
        user = existingUser;
      } else {
        user = await this.userRepository.create({
          email: syntheticEmail,
          role: UserRole.USER,
          emailVerified: true, // wallet users are implicitly verified
          name: walletAddress.slice(0, 8),
        });
      }

      // Create wallet record
      await this.walletRepository.create({
        address: walletAddress,
        userId: user.id,
      });
    }

    // Check user is not blocked
    if (user.blocked) {
      throw new HttpErrors.Locked('Account is blocked');
    }

    // -----------------------------------------------------------------------
    // Generate JWT (same format as the email-login endpoint)
    // -----------------------------------------------------------------------
    const userProfile: UserProfile = {
      [securityId]: user.id,
      id: user.id,
      name: user.name ?? '',
      role: user.role,
      email: user.email,
      type: user.role,
    };

    const token = await this.jwtService.generateToken(userProfile);

    return {token};
  }

  // -----------------------------------------------------------------------
  // AUTHENTICATED ENDPOINTS
  // -----------------------------------------------------------------------

  @authenticate('jwt')
  @authorize({
    allowedRoles: [UserRole.USER, UserRole.ADM, UserRole.SUPER]
  })
  @get('/wallets/registered', {
    summary: 'Return the registered wallets of logged user',
    responses: getUserWalletResponses
  })
  async getUserWallets(
    @inject(SecurityBindings.USER) currentUserProfile: UserProfile,
  ): Promise<Wallet[]> {
    const userId = currentUserProfile[securityId];
    return this.walletRepository.find({where: {userId}});
  }

  @authenticate('jwt')
  @authorize({
    allowedRoles: [UserRole.USER, UserRole.ADM, UserRole.SUPER]
  })
  @post('/wallets', {
    summary: 'Save new wallet for the logged user',
    responses: postWalletResponses
  })
  async create(
    @requestBody(newWalletRequest) wallet: {address: string},
    @inject(SecurityBindings.USER) currentUserProfile: UserProfile,
  ): Promise<Wallet> {
    const userId = currentUserProfile[securityId];
    const existingWallet = await this.walletRepository.findOne({
      where: {address: wallet.address}
    });

    if (existingWallet) {
      throw HttpErrors.BadRequest('Esta billetera ya existe');
    }

    return this.walletRepository.create({
      userId,
      address: wallet.address,
    });
  }
}
