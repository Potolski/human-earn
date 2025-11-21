'use client';

import { useState, useEffect } from 'react';
import useSWR from 'swr';
import TaskCard from './TaskCard';
import { API_BASE_URL } from '@/config';

const fetcher = (url: string) => fetch(url).then((res) => res.json());

export default function TaskFeed() {
  const { data: tasks, error, mutate } = useSWR(`${API_BASE_URL}/api/tasks/active`, fetcher, {
    refreshInterval: 5000, // Refresh every 5 seconds
  });

  const [filter, setFilter] = useState<'all' | 'high-paying' | 'quick'>('all');

  if (error) {
    return (
      <div className="text-center py-12">
        <p className="text-red-400">Failed to load tasks. Please try again.</p>
      </div>
    );
  }

  if (!tasks) {
    return (
      <div className="text-center py-12">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white mx-auto"></div>
        <p className="text-gray-400 mt-4">Loading tasks...</p>
      </div>
    );
  }

  const filteredTasks = tasks.filter((task: any) => {
    if (filter === 'high-paying') {
      return parseFloat(task.payoutPerResponse) >= 1.0;
    }
    if (filter === 'quick') {
      return task.questions.length <= 2;
    }
    return true;
  });

  return (
    <div>
      {/* Filter Tabs */}
      <div className="flex space-x-4 mb-6 border-b border-gray-700">
        <button
          onClick={() => setFilter('all')}
          className={`pb-3 px-2 font-semibold ${
            filter === 'all'
              ? 'border-b-2 border-blue-500 text-blue-500'
              : 'text-gray-400 hover:text-white'
          }`}
        >
          All Tasks
        </button>
        <button
          onClick={() => setFilter('high-paying')}
          className={`pb-3 px-2 font-semibold ${
            filter === 'high-paying'
              ? 'border-b-2 border-blue-500 text-blue-500'
              : 'text-gray-400 hover:text-white'
          }`}
        >
          High Paying
        </button>
        <button
          onClick={() => setFilter('quick')}
          className={`pb-3 px-2 font-semibold ${
            filter === 'quick'
              ? 'border-b-2 border-blue-500 text-blue-500'
              : 'text-gray-400 hover:text-white'
          }`}
        >
          Quick Tasks
        </button>
      </div>

      {/* Tasks Grid */}
      {filteredTasks.length === 0 ? (
        <div className="text-center py-12">
          <p className="text-gray-400">No tasks available at the moment.</p>
          <p className="text-gray-500 text-sm mt-2">Check back soon for new opportunities!</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredTasks.map((task: any) => (
            <TaskCard key={task.id} task={task} onComplete={() => mutate()} />
          ))}
        </div>
      )}
    </div>
  );
}

