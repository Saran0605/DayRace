import React from 'react';
import { render } from '@testing-library/react';
import { describe, test, expect } from 'vitest';
import Mascot from '../components/Mascot';
import Dashboard from '../components/Dashboard';

describe('Frontend Component Mount Tests', () => {
  test('Mascot component mounts and renders without crashing', () => {
    const { container } = render(<Mascot state="idle" size={100} />);
    expect(container).toBeInTheDocument();
    
    const svgElement = container.querySelector('svg');
    expect(svgElement).toBeInTheDocument();
  });

  test('Dashboard component mounts and renders without crashing', () => {
    const mockDay = {
      date: '2026-07-19',
      dayStatus: 'in-progress',
      tasks: []
    };
    
    const { container } = render(
      <Dashboard 
        apiBase="http://localhost:5000/api" 
        todayDay={mockDay} 
        onDayStarted={() => {}} 
      />
    );
    expect(container).toBeInTheDocument();
  });
});
