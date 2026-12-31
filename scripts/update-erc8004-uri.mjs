import { createPublicClient, createWalletClient, http } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { celo } from "viem/chains";

const rawKey = process.env.DEPLOYER_PRIVATE_KEY?.trim();
if (!rawKey) {
  console.error("Missing DEPLOYER_PRIVATE_KEY in .env");
  process.exit(1);
}

const agentId = BigInt(process.argv[2] || "10377");
const newURI =
  process.argv[3] || "https://krestpay.velumx.xyz/agent-registration.json";

const IDENTITY_REGISTRY = "0x8004A169FB4a3325136EB29fA0ceB6D2e539a432";
const ABI = [
  {
    type: "function",
    name: "setAgentURI",
    stateMutability: "nonpayable",
    inputs: [
      { name: "agentId", type: "uint256" },
      { name: "newURI", type: "string" },
    ],
    outputs: [],
  },
];

const account = privateKeyToAccount(
  rawKey.startsWith("0x") ? rawKey : `0x${rawKey}`
);
const rpcUrl =
  process.env.CELO_RPC_URL?.trim() ||
  process.env.NEXT_PUBLIC_CELO_RPC_URL?.trim() ||
  "https://forno.celo.org";

const publicClient = createPublicClient({ chain: celo, transport: http(rpcUrl) });
const walletClient = createWalletClient({
  account,
  chain: celo,
  transport: http(rpcUrl),
});

console.log(`Updating ERC-8004 Agent #${agentId} URI to ${newURI}...`);
const hash = await walletClient.writeContract({
  address: IDENTITY_REGISTRY,
  abi: ABI,
  functionName: "setAgentURI",
  args: [agentId, newURI],
});
console.log("Tx:", `https://celoscan.io/tx/${hash}`);
await publicClient.waitForTransactionReceipt({ hash });
console.log("ERC-8004 Agent URI updated successfully!");
