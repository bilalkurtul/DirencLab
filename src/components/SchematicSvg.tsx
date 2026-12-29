import React, { forwardRef } from 'react';
import { type CircuitNode, type EvaluatedResistor } from '../core/circuit';
import { formatCurrent, formatPower, formatResistanceCompact, formatVoltage } from '../core/units';

interface Box {
  w: number;
  h: number;
  cy: number; // connection port y relative to top
}

const RES_W = 86;
const RES_H = 44;
const LEAD = 16;
const SER_GAP = 16;
const PAR_PAD_X = 24;
const PAR_GAP_Y = 22;

function measureNode(node: CircuitNode, showDetails: boolean): Box {
  if (node.type === 'resistor') {
    return {
      w: RES_W + LEAD * 2,
      h: showDetails ? RES_H + 34 : RES_H + 14,
      cy: showDetails ? 28 : 22,
    };
  }

  if (node.type === 'series') {
    const boxes = node.children.map((c) => measureNode(c, showDetails));
    const totalW = boxes.reduce((acc, b) => acc + b.w, 0) + Math.max(0, boxes.length - 1) * SER_GAP;
    const maxAbove = Math.max(...boxes.map((b) => b.cy));
    const maxBelow = Math.max(...boxes.map((b) => b.h - b.cy));
    return { w: totalW, h: maxAbove + maxBelow, cy: maxAbove };
  }

  // parallel
  const boxes = node.children.map((c) => measureNode(c, showDetails));
  const maxW = Math.max(...boxes.map((b) => b.w));
  const totalH = boxes.reduce((acc, b) => acc + b.h, 0) + Math.max(0, boxes.length - 1) * PAR_GAP_Y;
  return { w: maxW + PAR_PAD_X * 2, h: totalH, cy: totalH / 2 };
}

interface SchematicSvgProps {
  node: CircuitNode;
  evaluationMap?: Record<string, EvaluatedResistor>;
  supplyVoltage?: number;
  className?: string;
}

export const SchematicSvg = forwardRef<SVGSVGElement, SchematicSvgProps>(
  ({ node, evaluationMap, supplyVoltage, className = '' }, ref) => {
    const showDetails = Boolean(evaluationMap);
    const box = measureNode(node, showDetails);
    const padX = supplyVoltage !== undefined ? 64 : 36;
    const padY = 26;
    const totalW = box.w + padX * 2;
    const totalH = Math.max(108, box.h + padY * 2);
    const originX = padX;
    const originY = (totalH - box.h) / 2;

    const elements: React.ReactNode[] = [];
    let uid = 0;

    function renderNode(n: CircuitNode, x: number, y: number, b: Box): void {
      const portY = y + b.cy;

      if (n.type === 'resistor') {
        const rx = x + LEAD;
        const ry = portY - 11;
        const evalInfo = evaluationMap?.[n.id];

        elements.push(
          <g key={`r-${uid++}`}>
            <line x1={x} y1={portY} x2={rx} y2={portY} stroke="var(--dl-wire, #64748b)" strokeWidth="2" />
            <line
              x1={rx + RES_W}
              y1={portY}
              x2={x + b.w}
              y2={portY}
              stroke="var(--dl-wire, #64748b)"
              strokeWidth="2"
            />
            <rect
              x={rx}
              y={ry}
              width={RES_W}
              height="22"
              rx="3"
              fill="var(--dl-res-fill, #ffffff)"
              stroke="var(--dl-accent, #0f766e)"
              strokeWidth="2"
            />
            <text
              x={rx + RES_W / 2}
              y={ry - 6}
              textAnchor="middle"
              fontSize="10"
              fontWeight="600"
              fontFamily="Inter, system-ui, sans-serif"
              fill="var(--dl-ink, #0f172a)"
            >
              {n.label}
            </text>
            <text
              x={rx + RES_W / 2}
              y={portY + 4}
              textAnchor="middle"
              fontSize="11"
              fontWeight="700"
              fontFamily="JetBrains Mono, Consolas, monospace"
              fill="var(--dl-ink, #0f172a)"
            >
              {formatResistanceCompact(n.ohms)}
            </text>
            {evalInfo && (
              <text
                x={rx + RES_W / 2}
                y={ry + 35}
                textAnchor="middle"
                fontSize="8.5"
                fontFamily="JetBrains Mono, Consolas, monospace"
                fill="var(--dl-ink-muted, #64748b)"
              >
                {`${formatVoltage(evalInfo.voltage, 2)} · ${formatCurrent(evalInfo.current, 1)}`}
              </text>
            )}
            {evalInfo && (
              <text
                x={rx + RES_W / 2}
                y={ry + 46}
                textAnchor="middle"
                fontSize="8.5"
                fontFamily="JetBrains Mono, Consolas, monospace"
                fill="var(--dl-amber, #b45309)"
              >
                {formatPower(evalInfo.power, 2)}
              </text>
            )}
          </g>,
        );
        return;
      }

      if (n.type === 'series') {
        const childBoxes = n.children.map((c) => measureNode(c, showDetails));
        let cursorX = x;
        childBoxes.forEach((cb, i) => {
          const childY = portY - cb.cy;
          renderNode(n.children[i], cursorX, childY, cb);
          if (i < childBoxes.length - 1) {
            elements.push(
              <line
                key={`sg-${uid++}`}
                x1={cursorX + cb.w}
                y1={portY}
                x2={cursorX + cb.w + SER_GAP}
                y2={portY}
                stroke="var(--dl-wire, #64748b)"
                strokeWidth="2"
              />,
            );
          }
          cursorX += cb.w + SER_GAP;
        });
        return;
      }

      // Parallel
      const childBoxes = n.children.map((c) => measureNode(c, showDetails));
      const leftBusX = x + PAR_PAD_X / 2;
      const rightBusX = x + b.w - PAR_PAD_X / 2;

      const branchPortYs: number[] = [];
      let cursorY = y;

      childBoxes.forEach((cb, i) => {
        const childX = x + (b.w - cb.w) / 2;
        const bPortY = cursorY + cb.cy;
        branchPortYs.push(bPortY);

        elements.push(
          <line
            key={`pl-${uid++}`}
            x1={leftBusX}
            y1={bPortY}
            x2={childX}
            y2={bPortY}
            stroke="var(--dl-wire, #64748b)"
            strokeWidth="2"
          />,
        );
        elements.push(
          <line
            key={`pr-${uid++}`}
            x1={childX + cb.w}
            y1={bPortY}
            x2={rightBusX}
            y2={bPortY}
            stroke="var(--dl-wire, #64748b)"
            strokeWidth="2"
          />,
        );

        renderNode(n.children[i], childX, cursorY, cb);
        cursorY += cb.h + PAR_GAP_Y;
      });

      const topBus = Math.min(...branchPortYs);
      const botBus = Math.max(...branchPortYs);
      elements.push(
        <g key={`pbus-${uid++}`}>
          <line x1={x} y1={portY} x2={leftBusX} y2={portY} stroke="var(--dl-wire, #64748b)" strokeWidth="2" />
          <line x1={leftBusX} y1={topBus} x2={leftBusX} y2={botBus} stroke="var(--dl-wire, #64748b)" strokeWidth="2" />
          <line x1={rightBusX} y1={topBus} x2={rightBusX} y2={botBus} stroke="var(--dl-wire, #64748b)" strokeWidth="2" />
          <line x1={rightBusX} y1={portY} x2={x + b.w} y2={portY} stroke="var(--dl-wire, #64748b)" strokeWidth="2" />
          <circle cx={leftBusX} cy={portY} r="3.2" fill="var(--dl-accent, #0f766e)" />
          <circle cx={rightBusX} cy={portY} r="3.2" fill="var(--dl-accent, #0f766e)" />
        </g>,
      );
    }

    renderNode(node, originX, originY, box);
    const termY = originY + box.cy;

    return (
      <svg
        ref={ref}
        viewBox={`0 0 ${totalW} ${totalH}`}
        className={`w-full h-auto max-h-[420px] ${className}`}
        role="img"
        aria-label="Circuit schematic diagram"
      >
        <line x1={originX - 20} y1={termY} x2={originX} y2={termY} stroke="var(--dl-wire, #64748b)" strokeWidth="2" />
        <line
          x1={originX + box.w}
          y1={termY}
          x2={originX + box.w + 20}
          y2={termY}
          stroke="var(--dl-wire, #64748b)"
          strokeWidth="2"
        />
        <circle cx={originX - 20} cy={termY} r="4" fill="none" stroke="var(--dl-accent, #0f766e)" strokeWidth="2" />
        <circle
          cx={originX + box.w + 20}
          cy={termY}
          r="4"
          fill="none"
          stroke="var(--dl-accent, #0f766e)"
          strokeWidth="2"
        />
        <text
          x={originX - 30}
          y={termY + 4}
          textAnchor="end"
          fontSize="11"
          fontWeight="600"
          fontFamily="JetBrains Mono, Consolas, monospace"
          fill="var(--dl-ink, #0f172a)"
        >
          {supplyVoltage !== undefined ? `${supplyVoltage}V` : 'A'}
        </text>
        <text
          x={originX + box.w + 30}
          y={termY + 4}
          textAnchor="start"
          fontSize="11"
          fontWeight="600"
          fontFamily="JetBrains Mono, Consolas, monospace"
          fill="var(--dl-ink, #0f172a)"
        >
          {supplyVoltage !== undefined ? 'GND' : 'B'}
        </text>
        {elements}
      </svg>
    );
  },
);

SchematicSvg.displayName = 'SchematicSvg';

/** Dedicated SVG schematic for Voltage Divider */
export const VoltageDividerSvg = forwardRef<
  SVGSVGElement,
  { vin: number; r1Ohms: number; r2Ohms: number; vout: number; loadOhms?: number }
>(({ vin, r1Ohms, r2Ohms, vout, loadOhms }, ref) => (
  <svg
    ref={ref}
    viewBox="0 0 380 230"
    className="w-full h-auto max-w-[420px] mx-auto"
    role="img"
    aria-label="Voltage divider schematic"
  >
    {/* Vin rail */}
    <text x="112" y="24" textAnchor="middle" fontSize="12" fontWeight="700" fontFamily="JetBrains Mono, Consolas, monospace" fill="var(--dl-accent, #0f766e)">
      {`Vin = ${formatVoltage(vin, 2)}`}
    </text>
    <circle cx="112" cy="34" r="3.5" fill="var(--dl-accent, #0f766e)" />
    <line x1="112" y1="38" x2="112" y2="54" stroke="var(--dl-wire, #64748b)" strokeWidth="2" />

    {/* R1 */}
    <rect x="98" y="54" width="28" height="50" rx="3" fill="var(--dl-res-fill, #fff)" stroke="var(--dl-accent, #0f766e)" strokeWidth="2" />
    <text x="88" y="75" textAnchor="end" fontSize="11" fontWeight="600" fill="var(--dl-ink, #0f172a)">R1</text>
    <text x="88" y="90" textAnchor="end" fontSize="11" fontFamily="JetBrains Mono, Consolas, monospace" fill="var(--dl-ink-muted, #64748b)">
      {formatResistanceCompact(r1Ohms)}
    </text>

    {/* Mid node */}
    <line x1="112" y1="104" x2="112" y2="132" stroke="var(--dl-wire, #64748b)" strokeWidth="2" />
    <circle cx="112" cy="118" r="3.5" fill="var(--dl-accent, #0f766e)" />
    <line x1="112" y1="118" x2="292" y2="118" stroke="var(--dl-wire, #64748b)" strokeWidth="2" />
    <circle cx="292" cy="118" r="4" fill="none" stroke="var(--dl-amber, #b45309)" strokeWidth="2" />
    <text x="302" y="114" fontSize="11" fontWeight="700" fontFamily="JetBrains Mono, Consolas, monospace" fill="var(--dl-amber, #b45309)">
      Vout
    </text>
    <text x="302" y="129" fontSize="11" fontWeight="600" fontFamily="JetBrains Mono, Consolas, monospace" fill="var(--dl-ink, #0f172a)">
      {formatVoltage(vout, 3)}
    </text>

    {/* R2 */}
    <rect x="98" y="132" width="28" height="50" rx="3" fill="var(--dl-res-fill, #fff)" stroke="var(--dl-accent, #0f766e)" strokeWidth="2" />
    <text x="88" y="153" textAnchor="end" fontSize="11" fontWeight="600" fill="var(--dl-ink, #0f172a)">R2</text>
    <text x="88" y="168" textAnchor="end" fontSize="11" fontFamily="JetBrains Mono, Consolas, monospace" fill="var(--dl-ink-muted, #64748b)">
      {formatResistanceCompact(r2Ohms)}
    </text>

    {/* Optional RL */}
    {loadOhms !== undefined && loadOhms > 0 && (
      <g>
        <circle cx="212" cy="118" r="3" fill="var(--dl-wire, #64748b)" />
        <line x1="212" y1="118" x2="212" y2="132" stroke="var(--dl-wire, #64748b)" strokeWidth="2" />
        <rect x="198" y="132" width="28" height="50" rx="3" fill="var(--dl-res-fill, #fff)" stroke="var(--dl-amber, #b45309)" strokeWidth="2" strokeDasharray="4 2" />
        <text x="234" y="153" fontSize="11" fontWeight="600" fill="var(--dl-amber, #b45309)">RL</text>
        <text x="234" y="168" fontSize="11" fontFamily="JetBrains Mono, Consolas, monospace" fill="var(--dl-ink-muted, #64748b)">
          {formatResistanceCompact(loadOhms)}
        </text>
        <line x1="212" y1="182" x2="212" y2="200" stroke="var(--dl-wire, #64748b)" strokeWidth="2" />
        <line x1="196" y1="200" x2="228" y2="200" stroke="var(--dl-wire, #64748b)" strokeWidth="2" />
        <line x1="201" y1="206" x2="223" y2="206" stroke="var(--dl-wire, #64748b)" strokeWidth="2" />
        <line x1="206" y1="212" x2="218" y2="212" stroke="var(--dl-wire, #64748b)" strokeWidth="2" />
      </g>
    )}

    {/* Ground R2 */}
    <line x1="112" y1="182" x2="112" y2="200" stroke="var(--dl-wire, #64748b)" strokeWidth="2" />
    <line x1="96" y1="200" x2="128" y2="200" stroke="var(--dl-wire, #64748b)" strokeWidth="2" />
    <line x1="101" y1="206" x2="123" y2="206" stroke="var(--dl-wire, #64748b)" strokeWidth="2" />
    <line x1="106" y1="212" x2="118" y2="212" stroke="var(--dl-wire, #64748b)" strokeWidth="2" />
  </svg>
));

VoltageDividerSvg.displayName = 'VoltageDividerSvg';
