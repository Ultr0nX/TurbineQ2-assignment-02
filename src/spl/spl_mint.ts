import "dotenv/config";
import {
  address,
  appendTransactionMessageInstructions,
  createKeyPairSignerFromBytes,
  createSolanaRpc,
  createSolanaRpcSubscriptions,
  createTransactionMessage,
  getSignatureFromTransaction,
  getProgramDerivedAddress,
  sendAndConfirmTransactionFactory,
  setTransactionMessageFeePayerSigner,
  setTransactionMessageLifetimeUsingBlockhash,
  signTransactionMessageWithSigners,
} from "@solana/kit";
import { TOKEN_PROGRAM_ADDRESS } from "@solana-program/token";
import bs58 from "bs58";

import wallet from "../../devnet-wallet.json";

const MINT_ADDRESS = "9rjTMKxspZMgewqWqNN7vf2j7GJ2w6Jt6Gxkz6maNRcj";
const TOKEN_DECIMALS = 6;
const TOKENS_TO_MINT = 100;
const ASSOCIATED_TOKEN_PROGRAM = address("ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL");
const TOKEN_PROG = address(TOKEN_PROGRAM_ADDRESS);

const rpc = createSolanaRpc(process.env.SOLANA_RPC_URL ?? "https://api.devnet.solana.com");
const rpcSubscriptions = createSolanaRpcSubscriptions(process.env.SOLANA_WS_URL ?? "wss://api.devnet.solana.com");

async function getAta(owner: string, mint: string) {
  const [ata] = await getProgramDerivedAddress({
    programAddress: ASSOCIATED_TOKEN_PROGRAM,
    seeds: [
      bs58.decode(owner),
      bs58.decode(TOKEN_PROGRAM_ADDRESS),
      bs58.decode(mint),
    ],
  });
  return ata;
}

function buildCreateAtaInstruction(payer: string, owner: string, mint: string, ata: string) {
  return {
    programAddress: ASSOCIATED_TOKEN_PROGRAM,
    accounts: [
      { address: address(payer), role: 3 },  // WRITABLE_SIGNER
      { address: address(ata), role: 1 },    // WRITABLE
      { address: address(owner), role: 0 },  // READONLY
      { address: address(mint), role: 0 },   // READONLY
      { address: address("11111111111111111111111111111111"), role: 0 }, // READONLY
      { address: TOKEN_PROG, role: 0 },      // READONLY
    ],
    data: new Uint8Array([0]),
  };
}

function buildMintToInstruction(
  mint: string,
  destination: string,
  authority: string,
  amount: bigint
) {
  const data = new Uint8Array(9);
  data[0] = 7; // MintTo discriminator
  const view = new DataView(data.buffer);
  view.setBigUint64(1, amount, true); // little-endian amount

  return {
    programAddress: TOKEN_PROG,
    accounts: [
      { address: address(mint), role: 1 },        // WRITABLE
      { address: address(destination), role: 1 }, // WRITABLE
      { address: address(authority), role: 2 },   // READONLY_SIGNER
    ],
    data,
  };
}

(async () => {
  try {
    const signer = await createKeyPairSignerFromBytes(new Uint8Array(wallet));
    const ata = await getAta(signer.address, MINT_ADDRESS);

    console.log(`ATA address: ${ata}`);

    const { value: latestBlockhash } = await rpc.getLatestBlockhash().send();
    const sendAndConfirm = sendAndConfirmTransactionFactory({ rpc, rpcSubscriptions });

    const msg = createTransactionMessage({ version: 0 });
    const msgWithPayer = setTransactionMessageFeePayerSigner(signer, msg);
    const msgWithLifetime = setTransactionMessageLifetimeUsingBlockhash(latestBlockhash, msgWithPayer);

    const txMessage = appendTransactionMessageInstructions(
      [
        buildCreateAtaInstruction(signer.address, signer.address, MINT_ADDRESS, ata),
        buildMintToInstruction(
          MINT_ADDRESS,
          ata,
          signer.address,
          BigInt(TOKENS_TO_MINT * 10 ** TOKEN_DECIMALS)
        ),
      ],
      msgWithLifetime
    );

    const signedTx = await signTransactionMessageWithSigners(txMessage);
    const signature = getSignatureFromTransaction(signedTx);
    await sendAndConfirm(signedTx, { commitment: "confirmed" });

    console.log(`\n Minted ${TOKENS_TO_MINT} SuniCoin!`);
    console.log(`   ATA          : ${ata}`);
    console.log(`   Tx signature : ${signature}`);
    console.log(`\n https://solscan.io/tx/${signature}?cluster=devnet`);
  } catch (err) {
    console.error(err);
  }
})();