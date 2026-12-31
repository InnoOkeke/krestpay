import fs from "node:fs";
import path from "node:path";
import solc from "solc";

const contractPath = path.resolve("contracts/KrestPayEscrow.sol");
const source = fs.readFileSync(contractPath, "utf8");

const input = {
  language: "Solidity",
  sources: {
    "KrestPayEscrow.sol": { content: source },
  },
  settings: {
    evmVersion: "cancun",
    optimizer: { enabled: true, runs: 200 },
    viaIR: true,
    outputSelection: {
      "*": {
        "*": ["abi", "evm.bytecode.object"],
      },
    },
  },
};

const output = JSON.parse(solc.compile(JSON.stringify(input)));

if (output.errors) {
  const fatal = output.errors.filter((e) => e.severity === "error");
  for (const err of output.errors) {
    console[err.severity === "error" ? "error" : "warn"](err.formattedMessage);
  }
  if (fatal.length > 0) process.exit(1);
}

const compiled = output.contracts["KrestPayEscrow.sol"]["KrestPayEscrow"];
const artifact = {
  contractName: "KrestPayEscrow",
  abi: compiled.abi,
  bytecode: `0x${compiled.evm.bytecode.object}`,
};

fs.mkdirSync("contracts/artifacts", { recursive: true });
fs.writeFileSync(
  "contracts/artifacts/KrestPayEscrow.json",
  JSON.stringify(artifact, null, 2)
);

console.log(
  `Compiled KrestPayEscrow successfully (${compiled.evm.bytecode.object.length / 2} bytes)`
);
