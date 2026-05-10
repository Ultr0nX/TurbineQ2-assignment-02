import "dotenv/config";
import {
  appendTransactionMessageInstructions,
  createKeyPairSignerFromBytes,
  createSolanaRpc,
  createSolanaRpcSubscriptions,
  createTransactionMessage,
  generateKeyPairSigner,
  getSignatureFromTransaction,
  sendAndConfirmTransactionFactory,
  setTransactionMessageFeePayerSigner,
  setTransactionMessageLifetimeUsingBlockhash,
  signTransactionMessageWithSigners,
  address,
} from "@solana/kit";
import { getCreateAccountInstruction } from "@solana-program/system";
import { getMintSize, TOKEN_PROGRAM_ADDRESS } from "@solana-program/token";
import bs58 from "bs58";

import wallet from "../../devnet-wallet.json";

const rpc = createSolanaRpc(process.env.SOLANA_RPC_URL ?? "https://api.devnet.solana.com");
const rpcSubscriptions = createSolanaRpcSubscriptions(process.env.SOLANA_WS_URL ?? "wss://api.devnet.solana.com");

function buildInitializeMintInstruction(
  mintAddr: string,
  decimals: number,
  mintAuthorityAddr: string
) {
  const data = new Uint8Array(67);
  data[0] = 0;
  data[1] = decimals;
  const authBytes = bs58.decode(mintAuthorityAddr);
  data.set(authBytes, 2);
  data[34] = 0;

  return {
    programAddress: TOKEN_PROGRAM_ADDRESS,
    accounts: [
      { address: address(mintAddr), role: 2 },
      { address: address("SysvarRent111111111111111111111111111111111"), role: 0 },
    ],
    data,
  };
}

(async () => {
  try {
    const signer = await createKeyPairSignerFromBytes(new Uint8Array(wallet));
    const mint = await generateKeyPairSigner();

    const mintSize = getMintSize();
    const rent = await rpc.getMinimumBalanceForRentExemption(BigInt(mintSize)).send();
    const { value: latestBlockhash } = await rpc.getLatestBlockhash().send();
    const sendAndConfirm = sendAndConfirmTransactionFactory({ rpc, rpcSubscriptions });

    const msg = createTransactionMessage({ version: 0 });
    const msgWithPayer = setTransactionMessageFeePayerSigner(signer, msg);
    const msgWithLifetime = setTransactionMessageLifetimeUsingBlockhash(latestBlockhash, msgWithPayer);

    const txMessage = appendTransactionMessageInstructions(
      [
        getCreateAccountInstruction({
          payer: signer,
          newAccount: mint,
          lamports: rent,
          space: mintSize,
          programAddress: TOKEN_PROGRAM_ADDRESS,
        }),
        buildInitializeMintInstruction(mint.address, 6, signer.address),
      ],
      msgWithLifetime
    );

    const signedTx = await signTransactionMessageWithSigners(txMessage);
    const signature = getSignatureFromTransaction(signedTx);
    await sendAndConfirm(signedTx, { commitment: "confirmed" });

    console.log(`\n Mint created!`);
    console.log(`   Mint address : ${mint.address}`);
    console.log(`   Tx signature : ${signature}`);
    console.log(`\n Copy the mint address into spl_metadata.ts and spl_mint.ts`);
  } catch (err) {
    console.error(err);
  }
})();