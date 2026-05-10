import "dotenv/config";
import { createUmi } from "@metaplex-foundation/umi-bundle-defaults";
import {
  createSignerFromKeypair,
  keypairIdentity,
  publicKey,
  none,
} from "@metaplex-foundation/umi";
import {
  createMetadataAccountV3,
  DataV2,
  CreateMetadataAccountV3InstructionAccounts,
  CreateMetadataAccountV3InstructionArgs,
} from "@metaplex-foundation/mpl-token-metadata";
import bs58 from "bs58";

import wallet from "../../devnet-wallet.json";

// --- Paste your mint address from spl_init here ---
const MINT_ADDRESS = "9rjTMKxspZMgewqWqNN7vf2j7GJ2w6Jt6Gxkz6maNRcj";

const umi = createUmi(process.env.SOLANA_RPC_URL ?? "https://api.devnet.solana.com");

const keypair = umi.eddsa.createKeypairFromSecretKey(new Uint8Array(wallet));
const umiSigner = createSignerFromKeypair(umi, keypair);
umi.use(keypairIdentity(umiSigner));

(async () => {
  try {
    const mintPubkey = publicKey(MINT_ADDRESS);

    const accounts: CreateMetadataAccountV3InstructionAccounts = {
      mint: mintPubkey,
      mintAuthority: umiSigner,
    };

    const data: DataV2 = {
      name: "SuniCoin",
      symbol: "SUNI",
      uri: "https://arweave.net/placeholder",
      sellerFeeBasisPoints: 0,
      creators: none(),
      collection: none(),
      uses: none(),
    };

    const args: CreateMetadataAccountV3InstructionArgs = {
      data,
      isMutable: true,
      collectionDetails: none(),
    };

    const tx = createMetadataAccountV3(umi, { ...accounts, ...args });
    const result = await tx.sendAndConfirm(umi);

    const sig = bs58.encode(Buffer.from(result.signature));

    console.log(`\n Metadata attached!`);
    console.log(`   Token name   : SuniCoin (SUNI)`);
    console.log(`   Tx signature : ${sig}`);
    console.log(`\n Check on Solscan: https://solscan.io/tx/${sig}?cluster=devnet`);
  } catch (err) {
    console.error(err);
  }
})();