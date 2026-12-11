import React from 'react';
import { ArrowRight } from 'lucide-react';
import { useSimulation } from '../../state/SimulationContext';

export const NowLine: React.FC = () => {
  const {
    config,
    scheduleResult,
    stepIndex,
    currentStep,
    nextStepInfo,
    status,
    slowMotionPhase,
    activeRequest,
  } = useSimulation();

  const totalSteps = Math.max(0, scheduleResult.steps.length - 1);

  let headline = '';
  if (totalSteps === 0) {
    headline = `Idle at cylinder ${currentStep.toCylinder} — add requests in Setup to begin.`;
  } else if (stepIndex === 0 && status === 'ready') {
    const nextPart = nextStepInfo
      ? ` Next target: cylinder ${nextStepInfo.toCylinder}.`
      : '';
    headline = `Ready at cylinder ${currentStep.toCylinder} (${config.requests.length} requests queued).${nextPart}`;
  } else if (status === 'slow_motion' && slowMotionPhase !== 'idle') {
    const phaseText: Record<string, string> = {
      seeking: `moving actuator to cylinder ${currentStep.toCylinder}`,
      surface_select: `activating platter ${(currentStep.hardware?.platter ?? 0) + 1}, surface ${currentStep.hardware?.surface ?? 0}`,
      track_lock: `locking onto concentric track ${currentStep.toCylinder}`,
      sector_approach: `rotating sector ${currentStep.hardware?.sector ?? 0} under the read/write head`,
      data_transfer: `${activeRequest?.operation === 'WRITE' ? 'writing' : 'reading'} "${activeRequest?.keyName ?? 'block'}" at sector ${currentStep.hardware?.sector ?? 0}`,
    };
    headline = `Step ${stepIndex} of ${totalSteps} (Slow-Mo): ${phaseText[slowMotionPhase] ?? ''}.`;
  } else if (status === 'completed') {
    headline = `Completed all ${scheduleResult.requestCount} requests in ${scheduleResult.totalHeadMovement} tracks using ${config.algorithm}.`;
  } else if (currentStep.isWrapJump) {
    headline = `Step ${stepIndex} of ${totalSteps}: head wraps ${currentStep.fromCylinder} -> ${currentStep.toCylinder} (${currentStep.distance} tracks).`;
  } else if (currentStep.isBoundaryMove) {
    headline = `Step ${stepIndex} of ${totalSteps}: head sweeps to boundary ${currentStep.fromCylinder} -> ${currentStep.toCylinder} (${currentStep.distance} tracks).`;
  } else {
    const opInfo = activeRequest
      ? ` · ${activeRequest.operation} ${activeRequest.keyName ?? ''}`
      : '';
    headline = `Step ${stepIndex} of ${totalSteps}: head moves ${currentStep.fromCylinder} -> ${currentStep.toCylinder} (${currentStep.distance} tracks)${opInfo}.`;
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-cyan-500/25 bg-[#0b1324] px-4 py-2.5">
      <div className="flex items-center gap-2.5 min-w-0">
        <span className="inline-flex h-2 w-2 shrink-0 rounded-full bg-cyan-400" />
        <p className="text-xs sm:text-sm font-medium text-slate-100 leading-snug">
          {headline}
        </p>
      </div>
      {nextStepInfo && status !== 'completed' && (
        <span className="inline-flex items-center gap-1 rounded-md border border-slate-800 bg-[#070d19] px-2.5 py-0.5 font-mono text-[11px] text-slate-400">
          Next <ArrowRight className="h-3 w-3 text-cyan-400" /> Cyl{' '}
          <strong className="text-cyan-300">{nextStepInfo.toCylinder}</strong>
        </span>
      )}
    </div>
  );
};
