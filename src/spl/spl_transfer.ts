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
const RECIPIENT_WALLET = "J1jm5TVUXpC7Evoj8JYrGSJzjwC3zwQWqbQtw4bvzg8h";
const TOKEN_DECIMALS = 6;
const TOKENS_TO_SEND = 10;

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
      { address: address("11111111111111111111111111111111"), role: 0 },
      { address: TOKEN_PROG, role: 0 },
    ],
    data: new Uint8Array([0]),
  };
}

// TransferChecked discriminator = 12
function buildTransferCheckedInstruction(
  source: string,
  mint: string,
  destination: string,
  authority: string,
  amount: bigint,
  decimals: number
) {
  const data = new Uint8Array(10);
  data[0] = 12; // TransferChecked discriminator
  const view = new DataView(data.buffer);
  view.setBigUint64(1, amount, true); // little-endian amount
  data[9] = decimals;

  return {
    programAddress: TOKEN_PROG,
    accounts: [
      { address: address(source), role: 1 },      // WRITABLE
      { address: address(mint), role: 0 },         // READONLY
      { address: address(destination), role: 1 }, // WRITABLE
      { address: address(authority), role: 2 },   // READONLY_SIGNER
    ],
    data,
  };
}

(async () => {
  try {
    const signer = await createKeyPairSignerFromBytes(new Uint8Array(wallet));

    const fromAta = await getAta(signer.address, MINT_ADDRESS);
    const toAta = await getAta(RECIPIENT_WALLET, MINT_ADDRESS);

    console.log(`From ATA : ${fromAta}`);
    console.log(`To ATA   : ${toAta}`);

    const { value: latestBlockhash } = await rpc.getLatestBlockhash().send();
    const sendAndConfirm = sendAndConfirmTransactionFactory({ rpc, rpcSubscriptions });

    const msg = createTransactionMessage({ version: 0 });
    const msgWithPayer = setTransactionMessageFeePayerSigner(signer, msg);
    const msgWithLifetime = setTransactionMessageLifetimeUsingBlockhash(latestBlockhash, msgWithPayer);

    const txMessage = appendTransactionMessageInstructions(
  [
    buildTransferCheckedInstruction(
      fromAta,
      MINT_ADDRESS,
      toAta,
      signer.address,
      BigInt(TOKENS_TO_SEND * 10 ** TOKEN_DECIMALS),
      TOKEN_DECIMALS
    ),
  ],
  msgWithLifetime
);

    const signedTx = await signTransactionMessageWithSigners(txMessage);
    const signature = getSignatureFromTransaction(signedTx);
    await sendAndConfirm(signedTx, { commitment: "confirmed" });

    console.log(`\n Sent ${TOKENS_TO_SEND} SuniCoin!`);
    console.log(`   From ATA     : ${fromAta}`);
    console.log(`   To ATA       : ${toAta}`);
    console.log(`   Tx signature : ${signature}`);
    console.log(`\n https://solscan.io/tx/${signature}?cluster=devnet`);
  } catch (err) {
    console.error(err);
  }
})();