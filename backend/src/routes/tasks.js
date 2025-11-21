const express = require('express');
const router = express.Router();
const { verifyWorldId } = require('../services/worldid');
const { getContract, processTaskCompletion } = require('../services/blockchain');
const { Task, Response } = require('../db/models');

// Get all active tasks
router.get('/active', async (req, res) => {
  try {
    const contract = getContract();
    const taskCounter = await contract.taskCounter();

    const tasks = [];

    for (let i = 1; i <= taskCounter; i++) {
      const task = await contract.getTask(i);
      
      // Only include active tasks that haven't expired
      if (task.isActive && Date.now() < task.expiresAt * 1000) {
        const questions = await contract.getTaskQuestions(i);
        const mediaUrls = await contract.getTaskMedia(i);

        tasks.push({
          id: task.id.toString(),
          title: task.title,
          description: task.description,
          questions: questions,
          mediaUrls: mediaUrls,
          payoutPerResponse: parseFloat(task.payoutPerResponse.toString()) / 1e18,
          maxResponses: task.maxResponses.toString(),
          currentResponses: task.currentResponses.toString(),
          expiresAt: new Date(Number(task.expiresAt) * 1000).toISOString(),
          creator: task.creator,
        });
      }
    }

    res.json(tasks);
  } catch (error) {
    console.error('Error fetching tasks:', error);
    res.status(500).json({ error: 'Failed to fetch tasks' });
  }
});

// Get specific task
router.get('/:taskId', async (req, res) => {
  try {
    const { taskId } = req.params;
    const contract = getContract();

    const task = await contract.getTask(taskId);

    if (task.id.toString() === '0') {
      return res.status(404).json({ error: 'Task not found' });
    }

    const questions = await contract.getTaskQuestions(taskId);
    const mediaUrls = await contract.getTaskMedia(taskId);

    res.json({
      id: task.id.toString(),
      title: task.title,
      description: task.description,
      questions: questions,
      mediaUrls: mediaUrls,
      payoutPerResponse: parseFloat(task.payoutPerResponse.toString()) / 1e18,
      maxResponses: task.maxResponses.toString(),
      currentResponses: task.currentResponses.toString(),
      expiresAt: new Date(Number(task.expiresAt) * 1000).toISOString(),
      creator: task.creator,
      isActive: task.isActive,
    });
  } catch (error) {
    console.error('Error fetching task:', error);
    res.status(500).json({ error: 'Failed to fetch task' });
  }
});

// Submit task response
router.post('/:taskId/submit', async (req, res) => {
  try {
    const { taskId } = req.params;
    const { address, answers, worldIdProof } = req.body;

    // Validate inputs
    if (!address || !answers || !worldIdProof) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    // Verify World ID proof
    const worldIdVerification = await verifyWorldId(worldIdProof, taskId);

    if (!worldIdVerification.success) {
      return res.status(403).json({ error: 'World ID verification failed' });
    }

    // Check if user already responded
    const contract = getContract();
    const hasResponded = await contract.hasUserResponded(taskId, address);

    if (hasResponded) {
      return res.status(400).json({ error: 'You have already completed this task' });
    }

    // Check if World ID already used for this task
    const worldIdHash = worldIdVerification.nullifierHash;
    const isWorldIdUsed = await contract.isWorldIdUsed(taskId, worldIdHash);

    if (isWorldIdUsed) {
      return res.status(400).json({ error: 'This World ID has already been used for this task' });
    }

    // Store response in database
    await Response.create({
      taskId: taskId,
      userAddress: address,
      worldIdHash: worldIdHash,
      answers: JSON.stringify(answers),
      timestamp: new Date(),
    });

    // Process task completion on blockchain
    const result = await processTaskCompletion(taskId, address, worldIdHash);

    res.json({
      success: true,
      payout: result.payout,
      transactionHash: result.transactionHash,
      message: 'Task completed successfully!',
    });
  } catch (error) {
    console.error('Error submitting task:', error);
    res.status(500).json({ 
      error: 'Failed to submit task',
      message: error.message 
    });
  }
});

// Get task responses (for task creator)
router.get('/:taskId/responses', async (req, res) => {
  try {
    const { taskId } = req.params;
    const { creatorAddress } = req.query;

    // Verify creator owns this task
    const contract = getContract();
    const task = await contract.getTask(taskId);

    if (task.creator.toLowerCase() !== creatorAddress?.toLowerCase()) {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    // Get responses from database
    const responses = await Response.findAll({
      where: { taskId: taskId },
      order: [['timestamp', 'DESC']],
    });

    res.json(
      responses.map((r) => ({
        id: r.id,
        answers: JSON.parse(r.answers),
        timestamp: r.timestamp,
        worldIdHash: r.worldIdHash, // Anonymized
      }))
    );
  } catch (error) {
    console.error('Error fetching responses:', error);
    res.status(500).json({ error: 'Failed to fetch responses' });
  }
});

module.exports = router;

