import "dotenv/config";
import { createUmi } from "@metaplex-foundation/umi-bundle-defaults";
import { irysUploader } from "@metaplex-foundation/umi-uploader-irys";
import { createSignerFromKeypair, keypairIdentity, createGenericFile } from "@metaplex-foundation/umi";
import { readFile } from "fs/promises";

import wallet from "../../devnet-wallet.json";

const umi = createUmi(process.env.SOLANA_RPC_URL ?? "https://api.devnet.solana.com");

const keypair = umi.eddsa.createKeypairFromSecretKey(new Uint8Array(wallet));
const umiSigner = createSignerFromKeypair(umi, keypair);
umi.use(keypairIdentity(umiSigner));

// Register Irys as the uploader (Irys is a decentralized storage network)
umi.use(irysUploader());

(async () => {
  try {
    // Read your image from the project root
    const imageBuffer = await readFile("image.jpeg");

    // Wrap it in a umi generic file so the uploader knows the type
    const imageFile = createGenericFile(imageBuffer, "image.jpeg", {
      contentType: "image/jpeg",
    });

    // Upload to Irys (decentralized storage, permanent links)
    const [imageUri] = await umi.uploader.upload([imageFile]);

    console.log(`\n Image uploaded!`);
    console.log(`   Image URI: ${imageUri}`);
    console.log(`\n Copy this URI and paste it into nft_metadata.ts`);
  } catch (err) {
    console.error(err);
  }
})();
