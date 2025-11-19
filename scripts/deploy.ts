import { ethers } from "hardhat";
import * as fs from "fs";
import * as path from "path";

async function main() {
  console.log("🚀 Starting MineHub Smart Contracts Deployment\n");

  const [deployer] = await ethers.getSigners();
  const deployerAddress = await deployer.getAddress();

  console.log("Deploying contracts with account:", deployerAddress);
  console.log("Account balance:", ethers.formatEther(await ethers.provider.getBalance(deployerAddress)), "ETH\n");

  // ============ Deploy MineHub Main Contract ============

  console.log("📝 Deploying MineHub contract...");

  const treasury = deployerAddress; // Using deployer as treasury for now

  const MineHub = await ethers.getContractFactory("MineHub");
  const mineHub = await MineHub.deploy(treasury);
  await mineHub.waitForDeployment();

  const mineHubAddress = await mineHub.getAddress();
  console.log("✅ MineHub deployed to:", mineHubAddress);
  console.log("   Treasury:", treasury, "\n");

  // ============ Deploy Commission Contract ============

  console.log("📝 Deploying Commission contract...");

  const Commission = await ethers.getContractFactory("Commission");
  const commission = await Commission.deploy(mineHubAddress);
  await commission.waitForDeployment();

  const commissionAddress = await commission.getAddress();
  console.log("✅ Commission deployed to:", commissionAddress, "\n");

  // ============ Deploy Reputation Contract ============

  console.log("📝 Deploying Reputation contract...");

  const Reputation = await ethers.getContractFactory("Reputation");
  const reputation = await Reputation.deploy(mineHubAddress);
  await reputation.waitForDeployment();

  const reputationAddress = await reputation.getAddress();
  console.log("✅ Reputation deployed to:", reputationAddress, "\n");

  // ============ Save Deployment Info ============

  const deploymentInfo = {
    network: (await ethers.provider.getNetwork()).name,
    chainId: (await ethers.provider.getNetwork()).chainId.toString(),
    deployer: deployerAddress,
    timestamp: new Date().toISOString(),
    contracts: {
      MineHub: {
        address: mineHubAddress,
        treasury: treasury,
      },
      Commission: {
        address: commissionAddress,
      },
      Reputation: {
        address: reputationAddress,
      },
    },
  };

  const deploymentsDir = path.join(__dirname, "..", "deployments");
  if (!fs.existsSync(deploymentsDir)) {
    fs.mkdirSync(deploymentsDir, { recursive: true });
  }

  const networkName = (await ethers.provider.getNetwork()).name;
  const deploymentFile = path.join(deploymentsDir, `${networkName}.json`);

  fs.writeFileSync(deploymentFile, JSON.stringify(deploymentInfo, null, 2));

  console.log("💾 Deployment info saved to:", deploymentFile, "\n");

  // ============ Deployment Summary ============

  console.log("=".repeat(60));
  console.log("🎉 DEPLOYMENT COMPLETE");
  console.log("=".repeat(60));
  console.log("\nContract Addresses:");
  console.log("  MineHub:    ", mineHubAddress);
  console.log("  Commission: ", commissionAddress);
  console.log("  Reputation: ", reputationAddress);
  console.log("\nTreasury:     ", treasury);
  console.log("\nNext Steps:");
  console.log("  1. Verify contracts on block explorer");
  console.log("  2. Update frontend with contract addresses");
  console.log("  3. Initialize contracts with default data");
  console.log("  4. Test on frontend\n");

  // ============ Generate TypeScript Types ============

  console.log("📦 Generating TypeScript types...");

  const typesContent = `
// Auto-generated contract addresses
// DO NOT EDIT MANUALLY

export const CONTRACT_ADDRESSES = {
  MineHub: "${mineHubAddress}",
  Commission: "${commissionAddress}",
  Reputation: "${reputationAddress}",
} as const;

export const TREASURY_ADDRESS = "${treasury}";

export const NETWORK_CONFIG = {
  name: "${networkName}",
  chainId: ${(await ethers.provider.getNetwork()).chainId},
  deployedAt: "${new Date().toISOString()}",
};
`;

  const typesFile = path.join(__dirname, "..", "deployments", "addresses.ts");
  fs.writeFileSync(typesFile, typesContent);

  console.log("✅ TypeScript types generated\n");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
