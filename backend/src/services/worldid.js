const axios = require('axios');

/**
 * Verify World ID proof
 * @param {Object} proof - The World ID proof from the client
 * @param {string} signal - The signal (task ID) used for verification
 * @returns {Promise<Object>} Verification result with success status and nullifier hash
 */
async function verifyWorldId(proof, signal) {
  try {
    const appId = process.env.WORLD_ID_APP_ID;
    const action = process.env.WORLD_ID_ACTION || 'complete_task';

    if (!appId) {
      throw new Error('WORLD_ID_APP_ID not configured');
    }

    // Call World ID verification API
    const response = await axios.post(
      `https://developer.worldcoin.org/api/v1/verify/${appId}`,
      {
        merkle_root: proof.merkle_root,
        nullifier_hash: proof.nullifier_hash,
        proof: proof.proof,
        verification_level: proof.verification_level,
        action: action,
        signal: signal,
      },
      {
        headers: {
          'Content-Type': 'application/json',
        },
      }
    );

    if (response.data.success) {
      return {
        success: true,
        nullifierHash: proof.nullifier_hash,
        verificationLevel: proof.verification_level,
      };
    } else {
      return {
        success: false,
        error: response.data.error || 'Verification failed',
      };
    }
  } catch (error) {
    console.error('World ID verification error:', error.response?.data || error.message);
    return {
      success: false,
      error: error.response?.data?.error || error.message,
    };
  }
}

module.exports = {
  verifyWorldId,
};

