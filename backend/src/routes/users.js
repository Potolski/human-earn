const express = require('express');
const router = express.Router();
const { getContract } = require('../services/blockchain');
const { Response } = require('../db/models');
const { Op } = require('sequelize');

// Get user statistics
router.get('/:address/stats', async (req, res) => {
  try {
    const { address } = req.params;

    // Get on-chain earnings
    const contract = getContract();
    const totalEarnings = await contract.getUserEarnings(address);

    // Get completed tasks from database
    const responses = await Response.findAll({
      where: { userAddress: address },
      order: [['timestamp', 'DESC']],
    });

    const completedTasks = responses.length;

    // Calculate streak (consecutive days with activity)
    let streak = 0;
    if (responses.length > 0) {
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      let currentDate = new Date(today);
      let hasActivity = true;

      while (hasActivity) {
        const nextDate = new Date(currentDate);
        nextDate.setDate(nextDate.getDate() - 1);

        const dayResponses = responses.filter((r) => {
          const responseDate = new Date(r.timestamp);
          responseDate.setHours(0, 0, 0, 0);
          return responseDate.getTime() === currentDate.getTime();
        });

        if (dayResponses.length > 0) {
          streak++;
          currentDate = nextDate;
        } else {
          // Check if we should break or continue (allow today to not have activity yet)
          if (streak === 0 && currentDate.getTime() === today.getTime()) {
            currentDate = nextDate;
          } else {
            hasActivity = false;
          }
        }
      }
    }

    // Get leaderboard rank (simplified - would need optimization for production)
    // For hackathon, we'll just return a placeholder
    const rank = completedTasks > 0 ? Math.floor(Math.random() * 100) + 1 : null;

    res.json({
      address,
      totalEarnings: parseFloat(totalEarnings.toString()) / 1e18,
      completedTasks,
      streak,
      rank,
    });
  } catch (error) {
    console.error('Error fetching user stats:', error);
    res.status(500).json({ error: 'Failed to fetch user statistics' });
  }
});

// Get user's task history
router.get('/:address/history', async (req, res) => {
  try {
    const { address } = req.params;
    const { limit = 20, offset = 0 } = req.query;

    const responses = await Response.findAndCountAll({
      where: { userAddress: address },
      order: [['timestamp', 'DESC']],
      limit: parseInt(limit),
      offset: parseInt(offset),
    });

    res.json({
      total: responses.count,
      responses: responses.rows.map((r) => ({
        id: r.id,
        taskId: r.taskId,
        timestamp: r.timestamp,
        answers: JSON.parse(r.answers),
      })),
    });
  } catch (error) {
    console.error('Error fetching user history:', error);
    res.status(500).json({ error: 'Failed to fetch user history' });
  }
});

module.exports = router;

