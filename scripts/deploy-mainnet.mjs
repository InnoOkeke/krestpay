import fs from "node:fs";
import { createPublicClient, createWalletClient, formatEther, http } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { celo } from "viem/chains";

const rawKey = process.env.DEPLOYER_PRIVATE_KEY?.trim();
if (!rawKey) {
  console.error("Missing DEPLOYER_PRIVATE_KEY in .env or .env.local.");
  process.exit(1);
}

const artifactPath = "contracts/artifacts/KrestPayEscrow.json";
if (!fs.existsSync(artifactPath)) {
  console.error("Missing compiled artifact. Run `npm run compile` first.");
  process.exit(1);
}

const artifact = JSON.parse(fs.readFileSync(artifactPath, "utf8"));
const account = privateKeyToAccount(
  rawKey.startsWith("0x") ? rawKey : `0x${rawKey}`
);
const verifierAddress =
  process.env.VERIFIER_AGENT_ADDRESS?.trim() || account.address;
const rpcUrl =
  process.env.CELO_RPC_URL?.trim() ||
  process.env.NEXT_PUBLIC_CELO_RPC_URL?.trim() ||
  "https://forno.celo.org";

const publicClient = createPublicClient({
  chain: celo,
  transport: http(rpcUrl),
});

const walletClient = createWalletClient({
  account,
  chain: celo,
  transport: http(rpcUrl),
});

const balance = await publicClient.getBalance({ address: account.address });
console.log("Network: Celo Mainnet (42220)");
console.log("Deployer:", account.address);
console.log("Deployer CELO balance:", formatEther(balance), "CELO");
console.log("Verifier Agent:", verifierAddress);

if (balance === 0n) {
  console.error(
    "Deployer wallet has 0 CELO on Celo Mainnet. Send a small amount of CELO (e.g. 0.05 CELO) to the deployer address above and retry."
  );
  process.exit(1);
}

const hash = await walletClient.deployContract({
  abi: artifact.abi,
  bytecode: artifact.bytecode,
  args: [verifierAddress],
});

console.log("Deployment tx:", hash);
console.log("Tx URL:", `https://celoscan.io/tx/${hash}`);

const receipt = await publicClient.waitForTransactionReceipt({ hash });
if (receipt.status !== "success" || !receipt.contractAddress) {
  console.error("Deployment transaction reverted.");
  process.exit(1);
}

console.log("KrestPayEscrow deployed at:", receipt.contractAddress);
console.log("Contract URL:", `https://celoscan.io/address/${receipt.contractAddress}`);
