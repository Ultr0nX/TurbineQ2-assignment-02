import "dotenv/config";
import { createUmi } from "@metaplex-foundation/umi-bundle-defaults";
import {
  createSignerFromKeypair,
  generateSigner,
  keypairIdentity,
} from "@metaplex-foundation/umi";
import {
  create,
  mplCore,
} from "@metaplex-foundation/mpl-core";
import bs58 from "bs58";

import wallet from "../../devnet-wallet.json";

// --- Paste your metadata URI from nft_metadata here ---
const METADATA_URI = "https://gateway.irys.xyz/GSQgRQ4ceuENr7BfNuRVvEekDPEMPyCrE1am1Yzq94fn";

const umi = createUmi(process.env.SOLANA_RPC_URL ?? "https://api.devnet.solana.com");

const keypair = umi.eddsa.createKeypairFromSecretKey(new Uint8Array(wallet));
const umiSigner = createSignerFromKeypair(umi, keypair);
umi.use(keypairIdentity(umiSigner));
umi.use(mplCore());

(async () => {
  try {
    const asset = generateSigner(umi);

    const tx = await create(umi, {
      asset,
      name: "Suni #1",
      uri: METADATA_URI,

      // FreezeDelegate plugin — lets owner freeze/unfreeze transfers
      plugins: [
        {
          type: "FreezeDelegate",
          frozen: false,
          authority: { type: "Owner" },
        },
      ],
    }).sendAndConfirm(umi);

    const signature = bs58.encode(Buffer.from(tx.signature));

    console.log(`\n NFT minted using MPL Core!`);
    console.log(`   Asset address : ${asset.publicKey}`);
    console.log(`   Tx signature  : ${signature}`);
    console.log(`\n https://core.metaplex.com/explorer/${asset.publicKey}?env=devnet`);
    console.log(`   https://solscan.io/tx/${signature}?cluster=devnet`);
  } catch (err) {
    console.error(err);
  }
})();