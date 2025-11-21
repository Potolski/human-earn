const { ethers } = require('ethers');
const contractABI = require('../abi/HumanEarn.json');

let provider;
let contract;
let wallet;

function initBlockchain() {
  const rpcUrl = process.env.WORLD_CHAIN_RPC_URL;
  const contractAddress = process.env.CONTRACT_ADDRESS;
  const privateKey = process.env.ADMIN_PRIVATE_KEY;

  if (!rpcUrl || !contractAddress || !privateKey) {
    throw new Error('Missing blockchain configuration');
  }

  provider = new ethers.JsonRpcProvider(rpcUrl);
  wallet = new ethers.Wallet(privateKey, provider);
  contract = new ethers.Contract(contractAddress, contractABI, wallet);

  console.log('✅ Blockchain service initialized');
  console.log('   Contract:', contractAddress);
  console.log('   Admin:', wallet.address);
}

function getContract() {
  if (!contract) {
    initBlockchain();
  }
  return contract;
}

async function processTaskCompletion(taskId, responderAddress, worldIdHash) {
  try {
    const contract = getContract();

    // Get task details
    const task = await contract.getTask(taskId);
    const payoutPerResponse = task.payoutPerResponse;

    // Call completeTask on the smart contract
    const tx = await contract.completeTask(taskId, responderAddress, worldIdHash);
    
    console.log('Task completion transaction sent:', tx.hash);

    // Wait for confirmation
    const receipt = await tx.wait();

    console.log('Task completion confirmed:', receipt.hash);

    return {
      success: true,
      transactionHash: receipt.hash,
      payout: parseFloat(payoutPerResponse.toString()) / 1e18,
    };
  } catch (error) {
    console.error('Error processing task completion:', error);
    throw error;
  }
}

module.exports = {
  initBlockchain,
  getContract,
  processTaskCompletion,
};

