
# Turbin3 Q2 2026 — Week 2 Assignment

SPL token creation and NFT minting on Solana devnet.

---

## What's in here

**SPL Token** — creates a fungible token called SuniCoin (SUNI)
- `spl_init.ts` — creates the mint account on-chain
- `spl_metadata.ts` — attaches a name and symbol to the mint using Metaplex token metadata program
- `spl_mint.ts` — creates an Associated Token Account and mints 100 tokens into it
- `spl_transfer.ts` — transfers 10 tokens to another wallet using TransferChecked instruction

**NFT** — mints an NFT using MPL Core
- `nft_image.ts` — uploads the image to Irys (decentralized permanent storage)
- `nft_metadata.ts` — uploads the metadata JSON to Irys
- `nft_mint.ts` — creates the asset on-chain using MPL Core with the FreezeDelegate plugin

---

## Setup

### 1. Install dependencies

```bash
npm install --legacy-peer-deps
```

Note: `--legacy-peer-deps` is needed because `@solana-program/token` has a peer dependency conflict with the version of `@solana/kit` used here.

### 2. Add your wallet

Put your devnet keypair at the project root:

````
turbin3-week2/
└── devnet-wallet.json
````

Generate one if you don't have it:

```bash
solana-keygen new --outfile devnet-wallet.json
```

Fund it from the devnet faucet: https://faucet.solana.com

### 3. Set up env

```bash
cp .env.example .env
```

The default `.env` points to Solana devnet. No changes needed unless devnet is down.

---

## Running the SPL scripts

Run them in order. Each script prints the address or signature you need for the next step.

```bash
npm run spl:init
```
Creates a new mint account. Copy the mint address it prints.

```bash
npm run spl:metadata
```
Paste the mint address into `MINT_ADDRESS` in `spl_metadata.ts` before running. This attaches a name (SuniCoin), symbol (SUNI), and URI to the mint.

```bash
npm run spl:mint
```
Paste the mint address into `MINT_ADDRESS` in `spl_mint.ts` before running. This creates your Associated Token Account and mints 100 SuniCoin into it.

```bash
npm run spl:transfer
```
Paste the mint address and a recipient wallet address into `spl_transfer.ts` before running. Transfers 10 SuniCoin to the recipient.

---

## Running the NFT scripts

Put your image at the project root named `image.jpeg`, then run in order.

```bash
npm run nft:image
```
Uploads your image to Irys. Copy the image URI it prints.

```bash
npm run nft:metadata
```
Paste the image URI into `IMAGE_URI` in `nft_metadata.ts` before running. Uploads the metadata JSON to Irys. Copy the metadata URI it prints.

```bash
npm run nft:mint
```
Paste the metadata URI into `METADATA_URI` in `nft_mint.ts` before running. Mints the NFT on-chain.

---

## MPL Core plugin used: FreezeDelegate

The NFT uses the FreezeDelegate plugin from MPL Core.

This plugin lets the asset owner freeze the NFT, which prevents it from being transferred while frozen. It starts in an unfrozen state — the owner can freeze and unfreeze it at any time. Common use cases are staking protocols (lock the NFT without moving it out of your wallet) and escrow flows.

The old Metaplex approach (MPL Token Metadata) required four separate accounts to represent a single NFT: a mint account, a token account, a metadata account, and a master edition account. MPL Core collapses all of that into a single asset account. One instruction creates everything.

Defined in `nft_mint.ts`:

```typescript
plugins: [
  {
    type: "FreezeDelegate",
    frozen: false,
    authority: { type: "Owner" },
  },
]
```

---

## Notes on package versions

`@solana-program/token@0.4.1` (the latest at time of writing) has a runtime incompatibility with `@solana/kit` — it references `AccountRole` from the old `@solana/web3.js` which is not exported in the new kit. To work around this, the SPL scripts build the `InitializeMint`, `MintTo`, and `TransferChecked` instructions manually using the correct binary layout and account role values from `@solana/kit`.

---

## Devnet not working?

Switch to Surfpool (a local Solana validator) instead:

```bash
# Edit .env
SOLANA_RPC_URL=http://127.0.0.1:8899
SOLANA_WS_URL=ws://127.0.0.1:8900

surfpool start
solana airdrop 5 devnet-wallet.json --url localhost
npm run nft:mint
```

For uploading image and metadata on localnet (since Irys requires devnet), use the web uploader at https://nft-uploader-nine.vercel.app — upload your image, fill in the metadata form, copy the metadata URL, and paste it directly into `nft_mint.ts`. Skip `nft:image` and `nft:metadata` entirely.
