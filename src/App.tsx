import React from 'react';
import { Sidebar } from './components/layout/Sidebar';
import { TopBar } from './components/layout/TopBar';
import { AlgorithmLabView } from './components/views/AlgorithmLabView';
import { DashboardView } from './components/views/DashboardView';
import { HardwareExplorerView } from './components/views/HardwareExplorerView';
import { PerformanceAnalysisView } from './components/views/PerformanceAnalysisView';
import { SimulationProvider, useSimulation } from './state/SimulationContext';

const MainShell: React.FC = () => {
  const { activeSection } = useSimulation();

  return (
    <div className="flex min-h-screen bg-[#060b14] text-slate-100">
      <Sidebar />

      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar />

        <main className="flex-1 overflow-y-auto p-4 pb-20 sm:p-6 lg:pb-6 bg-engineering-grid">
          <div className="mx-auto max-w-[1600px]">
            {activeSection === 'dashboard' && <DashboardView />}
            {activeSection === 'hardware' && <HardwareExplorerView />}
            {activeSection === 'algorithms' && <AlgorithmLabView />}
            {activeSection === 'performance' && <PerformanceAnalysisView />}
          </div>
        </main>
      </div>
    </div>
  );
};

export function App() {
  return (
    <SimulationProvider>
      <MainShell />
    </SimulationProvider>
  );
}

export default App;
