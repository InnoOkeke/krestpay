import { createPublicClient, createWalletClient, http, parseEventLogs } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { celo } from "viem/chains";

const rawKey = process.env.DEPLOYER_PRIVATE_KEY?.trim();
if (!rawKey) {
  console.error("Missing DEPLOYER_PRIVATE_KEY in .env");
  process.exit(1);
}

const agentURI =
  process.argv[2] ||
  process.env.AGENT_REGISTRATION_URI ||
  "https://krestpay.vercel.app/agent-registration.json";

const IDENTITY_REGISTRY = "0x8004A169FB4a3325136EB29fA0ceB6D2e539a432";
const ABI = [
  {
    type: "function",
    name: "register",
    stateMutability: "nonpayable",
    inputs: [{ name: "agentURI", type: "string" }],
    outputs: [{ name: "agentId", type: "uint256" }],
  },
  {
    type: "event",
    name: "Registered",
    inputs: [
      { name: "agentId", type: "uint256", indexed: true },
      { name: "agentURI", type: "string", indexed: false },
      { name: "owner", type: "address", indexed: true },
    ],
  },
] as const;

const account = privateKeyToAccount(
  rawKey.startsWith("0x") ? rawKey : `0x${rawKey}`
);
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

console.log("Registering KrestPay Agent on Celo Mainnet ERC-8004 Identity Registry...");
console.log("Owner:", account.address);
console.log("Agent URI:", agentURI);

const hash = await walletClient.writeContract({
  address: IDENTITY_REGISTRY,
  abi: ABI,
  functionName: "register",
  args: [agentURI],
});

console.log("Tx:", `https://celoscan.io/tx/${hash}`);
const receipt = await publicClient.waitForTransactionReceipt({ hash });

const logs = parseEventLogs({
  abi: ABI,
  eventName: "Registered",
  logs: receipt.logs,
});

const agentId = logs[0]?.args?.agentId?.toString() ?? "unknown";
console.log("Registered ERC-8004 Agent ID:", agentId);
console.log("8004scan URL:", `https://www.8004scan.io/agents/celo/${agentId}`);
