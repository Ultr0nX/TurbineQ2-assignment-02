import "dotenv/config";
import { createUmi } from "@metaplex-foundation/umi-bundle-defaults";
import { irysUploader } from "@metaplex-foundation/umi-uploader-irys";
import { createSignerFromKeypair, keypairIdentity } from "@metaplex-foundation/umi";

import wallet from "../../devnet-wallet.json";

// --- Paste your image URI from nft_image here ---
const IMAGE_URI = "https://gateway.irys.xyz/3momqayM3Pn4zg27sFhuxitfjPBXPygWef9B35vx5nCS";

const umi = createUmi(process.env.SOLANA_RPC_URL ?? "https://api.devnet.solana.com");

const keypair = umi.eddsa.createKeypairFromSecretKey(new Uint8Array(wallet));
const umiSigner = createSignerFromKeypair(umi, keypair);
umi.use(keypairIdentity(umiSigner));
umi.use(irysUploader());

(async () => {
  try {
    // This JSON is what wallets and marketplaces read to display the NFT
    const metadata = {
      name: "Suni #1",
      description: "First NFT from Turbin3 Q2 2026 builders cohort. Built from scratch.",
      image: IMAGE_URI,
      attributes: [
        { trait_type: "Cohort",  value: "Q2 2026" },
        { trait_type: "Program", value: "Turbin3 Builders" },
        { trait_type: "Type",    value: "Genesis" },
      ],
      properties: {
        files: [{ uri: IMAGE_URI, type: "image/jpeg" }],
        category: "image",
      },
    };

    const metadataUri = await umi.uploader.uploadJson(metadata);

    console.log(`\n Metadata uploaded!`);
    console.log(`   Metadata URI: ${metadataUri}`);
    console.log(`\n Copy this URI and paste it into nft_mint.ts`);
  } catch (err) {
    console.error(err);
  }
})();
