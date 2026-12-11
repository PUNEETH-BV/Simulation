import React, { useState } from 'react';
import { ScheduleStep } from '../../types/disk';

interface TrackMovementGraphProps {
  steps: ScheduleStep[];
  currentStepIndex: number;
  minCylinder: number;
  maxCylinder: number;
  onSelectStep?: (stepIndex: number) => void;
  height?: number;
}

export const TrackMovementGraph: React.FC<TrackMovementGraphProps> = ({
  steps,
  currentStepIndex,
  minCylinder,
  maxCylinder,
  onSelectStep,
  height = 220,
}) => {
  const [hoveredStep, setHoveredStep] = useState<ScheduleStep | null>(null);

  const width = 640;
  const padLeft = 44;
  const padRight = 24;
  const padTop = 26;
  const padBottom = 34;

  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const span = Math.max(1, maxCylinder - minCylinder);
  const totalSteps = Math.max(1, steps.length - 1);

  const getX = (cyl: number) =>
    padLeft + ((cyl - minCylinder) / span) * plotW;

  const getY = (stepIdx: number) =>
    padTop + (stepIdx / totalSteps) * plotH;

  const ticks = [
    minCylinder,
    Math.round(minCylinder + span * 0.25),
    Math.round(minCylinder + span * 0.5),
    Math.round(minCylinder + span * 0.75),
    maxCylinder,
  ];

  const completedPathPoints = steps
    .slice(0, currentStepIndex + 1)
    .map((s) => `${getX(s.toCylinder)},${getY(s.stepIndex)}`)
    .join(' ');

  const futurePathPoints = steps
    .slice(currentStepIndex)
    .map((s) => `${getX(s.toCylinder)},${getY(s.stepIndex)}`)
    .join(' ');

  return (
    <div className="relative w-full">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full overflow-visible"
        role="img"
        aria-label="Cylinder head movement sequence graph"
      >
        {/* Top Cylinder Axis Ticks */}
        {ticks.map((tick, idx) => {
          const x = getX(tick);
          return (
            <g key={`${tick}-${idx}`}>
              <line
                x1={x}
                y1={padTop}
                x2={x}
                y2={height - padBottom}
                stroke="#1e293b"
                strokeWidth={1}
                strokeDasharray="3 3"
              />
              <text
                x={x}
                y={14}
                textAnchor="middle"
                className="fill-slate-400 font-mono text-[10px]"
              >
                {tick}
              </text>
            </g>
          );
        })}

        {/* Axis Base Line */}
        <line
          x1={padLeft}
          y1={padTop}
          x2={width - padRight}
          y2={padTop}
          stroke="#334155"
          strokeWidth={1}
        />

        {/* Future Dotted Path */}
        {steps.length > 1 && futurePathPoints && (
          <polyline
            fill="none"
            stroke="#334155"
            strokeWidth={1.75}
            strokeDasharray="4 4"
            points={futurePathPoints}
          />
        )}

        {/* Active Completed Path */}
        {currentStepIndex > 0 && (
          <polyline
            fill="none"
            stroke="#22d3ee"
            strokeWidth={2.4}
            strokeLinejoin="round"
            strokeLinecap="round"
            points={completedPathPoints}
          />
        )}

        {/* Step Nodes */}
        {steps.map((step) => {
          const cx = getX(step.toCylinder);
          const cy = getY(step.stepIndex);
          const isReached = step.stepIndex <= currentStepIndex;
          const isCurrent = step.stepIndex === currentStepIndex;

          const nodeColor = isCurrent
            ? '#22d3ee'
            : step.isBoundaryMove
              ? '#f59e0b'
              : isReached
                ? '#3b82f6'
                : '#475569';

          return (
            <g
              key={step.stepIndex}
              className={onSelectStep ? 'cursor-pointer' : ''}
              onMouseEnter={() => setHoveredStep(step)}
              onMouseLeave={() => setHoveredStep(null)}
              onClick={() => onSelectStep?.(step.stepIndex)}
            >
              {/* Left step index label */}
              <text
                x={padLeft - 10}
                y={cy + 3}
                textAnchor="end"
                className="fill-slate-500 font-mono text-[9px]"
              >
                S{step.stepIndex}
              </text>

              {isCurrent && (
                <circle
                  cx={cx}
                  cy={cy}
                  r={8}
                  fill="#22d3ee"
                  fillOpacity={0.22}
                />
              )}
              <circle
                cx={cx}
                cy={cy}
                r={isCurrent ? 4.8 : 3.6}
                fill={nodeColor}
                stroke="#060b14"
                strokeWidth={1.4}
              />

              {(isCurrent || step.stepIndex === 0) && (
                <g transform={`translate(${cx}, ${cy - 10})`}>
                  <rect
                    x={-16}
                    y={-12}
                    width={32}
                    height={14}
                    rx={3}
                    fill={isCurrent ? '#0891b2' : '#1e293b'}
                  />
                  <text
                    x={0}
                    y={-2}
                    textAnchor="middle"
                    className="fill-white font-mono text-[9px] font-semibold"
                  >
                    {step.toCylinder}
                  </text>
                </g>
              )}
            </g>
          );
        })}

        {/* Bottom Axis Caption */}
        <text
          x={padLeft + plotW / 2}
          y={height - 8}
          textAnchor="middle"
          className="fill-slate-500 font-mono text-[10px]"
        >
          Disk Cylinder Range ({minCylinder} – {maxCylinder})
        </text>
      </svg>

      {/* Hover Inspector Tooltip */}
      {hoveredStep && (
        <div className="pointer-events-none absolute right-2 top-6 rounded-lg border border-cyan-500/30 bg-[#070d19]/95 px-2.5 py-1.5 font-mono text-[11px] text-slate-200 shadow-lg">
          <div>
            Step {hoveredStep.stepIndex}: Cyl{' '}
            <span className="text-cyan-300">{hoveredStep.toCylinder}</span>
          </div>
          <div className="text-slate-400">
            Delta: {hoveredStep.distance} · Total: {hoveredStep.cumulativeMovement}
          </div>
          {hoveredStep.isBoundaryMove && (
            <div className="text-amber-300">Boundary Sweep</div>
          )}
        </div>
      )}
    </div>
  );
};
