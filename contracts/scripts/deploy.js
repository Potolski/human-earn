const hre = require("hardhat");

async function main() {
  console.log("Deploying HumanEarn contract...");

  const [deployer] = await hre.ethers.getSigners();
  console.log("Deploying with account:", deployer.address);

  // You can set a custom fee collector or use deployer address
  const feeCollector = process.env.FEE_COLLECTOR_ADDRESS || deployer.address;

  const HumanEarn = await hre.ethers.getContractFactory("HumanEarn");
  const humanEarn = await HumanEarn.deploy(feeCollector);

  await humanEarn.waitForDeployment();

  const address = await humanEarn.getAddress();
  console.log("HumanEarn deployed to:", address);
  console.log("Fee collector:", feeCollector);

  // Save deployment info
  const fs = require("fs");
  const deploymentInfo = {
    network: hre.network.name,
    contractAddress: address,
    feeCollector: feeCollector,
    deployer: deployer.address,
    timestamp: new Date().toISOString(),
  };

  fs.writeFileSync(
    `deployments/${hre.network.name}.json`,
    JSON.stringify(deploymentInfo, null, 2)
  );

  console.log("\nDeployment info saved to deployments/" + hre.network.name + ".json");
  
  // Wait for block confirmations before verifying
  if (hre.network.name !== "hardhat" && hre.network.name !== "localhost") {
    console.log("\nWaiting for block confirmations...");
    await humanEarn.deploymentTransaction().wait(5);
    
    console.log("\nVerifying contract on explorer...");
    try {
      await hre.run("verify:verify", {
        address: address,
        constructorArguments: [feeCollector],
      });
      console.log("Contract verified!");
    } catch (error) {
      console.log("Verification failed:", error.message);
    }
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });

