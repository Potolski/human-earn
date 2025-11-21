'use client';

import { useState } from 'react';
import MiniKit from '@worldcoin/minikit-js';
import { API_BASE_URL } from '@/config';

interface TaskCardProps {
  task: any;
  onComplete: () => void;
}

export default function TaskCard({ task, onComplete }: TaskCardProps) {
  const [showModal, setShowModal] = useState(false);
  const [answers, setAnswers] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleStartTask = () => {
    setAnswers(new Array(task.questions.length).fill(''));
    setShowModal(true);
  };

  const handleSubmit = async () => {
    try {
      setIsSubmitting(true);

      // Get user's wallet address
      const address = await MiniKit.commands.getAddress();

      // Verify World ID
      const verifyPayload = {
        action: 'complete_task',
        signal: task.id.toString(),
      };

      const verifyResult = await MiniKit.commands.verify(verifyPayload);

      if (verifyResult.status !== 'success') {
        alert('World ID verification failed. Please try again.');
        return;
      }

      // Submit task response to backend
      const response = await fetch(`${API_BASE_URL}/api/tasks/${task.id}/submit`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          address: address,
          answers: answers,
          worldIdProof: verifyResult.proof,
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        alert(error.message || 'Failed to submit task');
        return;
      }

      const result = await response.json();

      // Show success message
      alert(`Task completed! You earned $${result.payout} 🎉`);

      setShowModal(false);
      onComplete();
    } catch (error: any) {
      console.error('Error submitting task:', error);
      alert('Failed to submit task: ' + error.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const progress = (task.currentResponses / task.maxResponses) * 100;
  const timeLeft = Math.ceil((new Date(task.expiresAt).getTime() - Date.now()) / (1000 * 60 * 60 * 24));

  return (
    <>
      <div className="bg-gray-800 rounded-lg overflow-hidden hover:shadow-2xl transition-all duration-300 hover:-translate-y-1">
        {/* Task Image */}
        {task.mediaUrls && task.mediaUrls[0] && (
          <div className="h-48 bg-gray-700 overflow-hidden">
            <img
              src={task.mediaUrls[0]}
              alt={task.title}
              className="w-full h-full object-cover"
            />
          </div>
        )}

        <div className="p-6">
          {/* Title & Description */}
          <h3 className="text-xl font-bold mb-2">{task.title}</h3>
          <p className="text-gray-400 text-sm mb-4 line-clamp-2">{task.description}</p>

          {/* Stats */}
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center space-x-4">
              <div>
                <p className="text-2xl font-bold text-green-400">${task.payoutPerResponse}</p>
                <p className="text-xs text-gray-500">per response</p>
              </div>
              <div>
                <p className="text-lg font-semibold">{task.questions.length} Q's</p>
                <p className="text-xs text-gray-500">~2 min</p>
              </div>
            </div>
          </div>

          {/* Progress Bar */}
          <div className="mb-4">
            <div className="flex justify-between text-xs text-gray-400 mb-1">
              <span>{task.currentResponses} / {task.maxResponses} responses</span>
              <span>{timeLeft}d left</span>
            </div>
            <div className="w-full bg-gray-700 rounded-full h-2">
              <div
                className="bg-blue-500 h-2 rounded-full transition-all duration-300"
                style={{ width: `${progress}%` }}
              ></div>
            </div>
          </div>

          {/* CTA Button */}
          <button
            onClick={handleStartTask}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 rounded-lg transition-colors"
          >
            Start Task →
          </button>
        </div>
      </div>

      {/* Task Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-4">
          <div className="bg-gray-800 rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex justify-between items-start mb-6">
                <div>
                  <h2 className="text-2xl font-bold mb-2">{task.title}</h2>
                  <p className="text-gray-400">{task.description}</p>
                </div>
                <button
                  onClick={() => setShowModal(false)}
                  className="text-gray-400 hover:text-white text-2xl"
                >
                  ×
                </button>
              </div>

              {/* Media Display */}
              {task.mediaUrls && task.mediaUrls.length > 0 && (
                <div className="mb-6 grid grid-cols-2 gap-4">
                  {task.mediaUrls.map((url: string, idx: number) => (
                    <img
                      key={idx}
                      src={url}
                      alt={`Media ${idx + 1}`}
                      className="w-full rounded-lg"
                    />
                  ))}
                </div>
              )}

              {/* Questions */}
              <div className="space-y-6 mb-6">
                {task.questions.map((question: string, idx: number) => (
                  <div key={idx}>
                    <label className="block text-white font-semibold mb-2">
                      {idx + 1}. {question}
                    </label>
                    <textarea
                      value={answers[idx] || ''}
                      onChange={(e) => {
                        const newAnswers = [...answers];
                        newAnswers[idx] = e.target.value;
                        setAnswers(newAnswers);
                      }}
                      className="w-full bg-gray-700 text-white rounded-lg p-3 focus:ring-2 focus:ring-blue-500 outline-none"
                      rows={3}
                      placeholder="Your answer..."
                    />
                  </div>
                ))}
              </div>

              {/* Submit Button */}
              <div className="flex space-x-4">
                <button
                  onClick={() => setShowModal(false)}
                  className="flex-1 bg-gray-700 hover:bg-gray-600 text-white font-semibold py-3 rounded-lg transition-colors"
                  disabled={isSubmitting}
                >
                  Cancel
                </button>
                <button
                  onClick={handleSubmit}
                  disabled={isSubmitting || answers.some((a) => !a.trim())}
                  className="flex-1 bg-green-600 hover:bg-green-700 text-white font-semibold py-3 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isSubmitting ? 'Submitting...' : `Submit & Earn $${task.payoutPerResponse}`}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

