import React, { useMemo, useState } from 'react';
import {
  calculatePullResistor,
  calculateRc,
  calculateRcResistanceForCutoff,
  calculateShuntResistor,
  measureCurrentFromShunt,
  solveOhmsLaw,
} from '../core/extraTools';
import {
  formatCurrent,
  formatFrequency,
  formatPower,
  formatResistance,
  formatTime,
  formatVoltage,
  parseResistance,
  parseSIValue,
} from '../core/units';
import { AlertBox, FieldLabel, MetricTile, PageHeader } from '../components/ui';
import { useI18n } from '../i18n';

type ToolTab = 'ohm' | 'pull' | 'rc' | 'shunt';

export const ExtraToolsPage: React.FC = () => {
  const { t } = useI18n();
  const [tab, setTab] = useState<ToolTab>('ohm');

  // Ohm's law
  const [ohmV, setOhmV] = useState('12');
  const [ohmI, setOhmI] = useState('');
  const [ohmR, setOhmR] = useState('1k');
  const [ohmP, setOhmP] = useState('');

  const ohmResult = useMemo(() => {
    const v = ohmV.trim() ? parseSIValue(ohmV, 'V') : undefined;
    const i = ohmI.trim() ? parseSIValue(ohmI, 'A') : undefined;
    const r = ohmR.trim() ? parseResistance(ohmR) : undefined;
    const p = ohmP.trim() ? parseSIValue(ohmP, 'W') : undefined;
    return solveOhmsLaw({ voltage: v, current: i, resistance: r, power: p });
  }, [ohmV, ohmI, ohmR, ohmP]);

  // Pull-up / down
  const [pullVdd, setPullVdd] = useState('3.3');
  const [pullLeak, setPullLeak] = useState('5');
  const [pullVth, setPullVth] = useState('2.3');
  const [pullRise, setPullRise] = useState('300');
  const [pullCap, setPullCap] = useState('100');

  const pullResult = useMemo(
    () =>
      calculatePullResistor({
        supplyVoltage: Number(pullVdd.replace(',', '.')),
        leakageCurrentUa: Number(pullLeak.replace(',', '.')),
        thresholdVoltage: Number(pullVth.replace(',', '.')),
        maxRiseTimeNs: pullRise.trim() ? Number(pullRise.replace(',', '.')) : undefined,
        busCapacitancePf: pullCap.trim() ? Number(pullCap.replace(',', '.')) : undefined,
      }),
    [pullVdd, pullLeak, pullVth, pullRise, pullCap],
  );

  // RC
  const [rcR, setRcR] = useState('10k');
  const [rcC, setRcC] = useState('100n');
  const [rcTargetFc, setRcTargetFc] = useState('1000');

  const rcResult = useMemo(
    () => calculateRc(parseResistance(rcR), parseSIValue(rcC, 'F')),
    [rcR, rcC],
  );
  const rcSolvedR = useMemo(
    () => calculateRcResistanceForCutoff(parseSIValue(rcTargetFc, 'Hz'), parseSIValue(rcC, 'F')),
    [rcTargetFc, rcC],
  );

  // Shunt
  const [shuntI, setShuntI] = useState('5');
  const [shuntMv, setShuntMv] = useState('50');
  const [measMv, setMeasMv] = useState('25');
  const [measOhms, setMeasOhms] = useState('0.01');

  const shuntResult = useMemo(
    () =>
      calculateShuntResistor({
        maxCurrentAmps: Number(shuntI.replace(',', '.')),
        maxVoltageDropMv: Number(shuntMv.replace(',', '.')),
      }),
    [shuntI, shuntMv],
  );
  const measResult = useMemo(
    () => measureCurrentFromShunt(Number(measMv.replace(',', '.')), parseResistance(measOhms)),
    [measMv, measOhms],
  );

  return (
    <div className="space-y-6">
      <PageHeader title={t.extraTools.title} subtitle={t.extraTools.subtitle} />

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {(['ohm', 'pull', 'rc', 'shunt'] as ToolTab[]).map((id) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className="px-3.5 py-2 rounded-lg text-xs font-medium border transition-colors"
            style={{
              backgroundColor: tab === id ? 'var(--dl-accent-soft)' : 'var(--dl-surface)',
              borderColor: tab === id ? 'var(--dl-accent)' : 'var(--dl-border)',
              color: tab === id ? 'var(--dl-accent)' : 'var(--dl-ink-muted)',
            }}
          >
            {t.extraTools.tabs[id]}
          </button>
        ))}
      </div>

      {tab === 'ohm' && (
        <div className="space-y-4">
          <div className="dl-card p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs" style={{ color: 'var(--dl-ink-muted)' }}>{t.extraTools.ohmHint}</p>
              <button
                type="button"
                onClick={() => {
                  setOhmV('');
                  setOhmI('');
                  setOhmR('');
                  setOhmP('');
                }}
                className="dl-btn-secondary px-2.5 py-1 text-xs"
              >
                {t.extraTools.ohmClear}
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <FieldLabel htmlFor="ohm-v">{`${t.common.voltage} (V, mV)`}</FieldLabel>
                <input id="ohm-v" type="text" value={ohmV} onChange={(e) => setOhmV(e.target.value)} className="dl-input w-full px-3 py-2 text-sm font-mono-num" />
              </div>
              <div>
                <FieldLabel htmlFor="ohm-i">{`${t.common.current} (A, mA, µA)`}</FieldLabel>
                <input id="ohm-i" type="text" value={ohmI} onChange={(e) => setOhmI(e.target.value)} className="dl-input w-full px-3 py-2 text-sm font-mono-num" />
              </div>
              <div>
                <FieldLabel htmlFor="ohm-r">{`${t.common.resistance} (Ω, k, M)`}</FieldLabel>
                <input id="ohm-r" type="text" value={ohmR} onChange={(e) => setOhmR(e.target.value)} className="dl-input w-full px-3 py-2 text-sm font-mono-num" />
              </div>
              <div>
                <FieldLabel htmlFor="ohm-p">{`${t.common.power} (W, mW)`}</FieldLabel>
                <input id="ohm-p" type="text" value={ohmP} onChange={(e) => setOhmP(e.target.value)} className="dl-input w-full px-3 py-2 text-sm font-mono-num" />
              </div>
            </div>
          </div>

          {ohmResult && (
            <>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
                <MetricTile label={t.common.voltage} value={formatVoltage(ohmResult.voltage)} tone="accent" />
                <MetricTile label={t.common.current} value={formatCurrent(ohmResult.current)} />
                <MetricTile label={t.common.resistance} value={formatResistance(ohmResult.resistance)} />
                <MetricTile label={t.common.power} value={formatPower(ohmResult.power)} tone="amber" />
              </div>
              <AlertBox variant="info" title={t.common.formula}>
                <span className="font-mono-num">{ohmResult.formulaUsed}</span>
              </AlertBox>
            </>
          )}
        </div>
      )}

      {tab === 'pull' && (
        <div className="space-y-4">
          <div className="dl-card p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <FieldLabel htmlFor="pull-vdd">{t.extraTools.pullSupply}</FieldLabel>
              <input id="pull-vdd" type="text" value={pullVdd} onChange={(e) => setPullVdd(e.target.value)} className="dl-input w-full px-3 py-2 text-sm font-mono-num" />
            </div>
            <div>
              <FieldLabel htmlFor="pull-leak">{t.extraTools.pullLeakage}</FieldLabel>
              <input id="pull-leak" type="text" value={pullLeak} onChange={(e) => setPullLeak(e.target.value)} className="dl-input w-full px-3 py-2 text-sm font-mono-num" />
            </div>
            <div>
              <FieldLabel htmlFor="pull-vth">{t.extraTools.pullThreshold}</FieldLabel>
              <input id="pull-vth" type="text" value={pullVth} onChange={(e) => setPullVth(e.target.value)} className="dl-input w-full px-3 py-2 text-sm font-mono-num" />
            </div>
            <div>
              <FieldLabel htmlFor="pull-rise">{t.extraTools.pullRise}</FieldLabel>
              <input id="pull-rise" type="text" value={pullRise} onChange={(e) => setPullRise(e.target.value)} className="dl-input w-full px-3 py-2 text-sm font-mono-num" />
            </div>
            <div>
              <FieldLabel htmlFor="pull-cap">{t.extraTools.pullCap}</FieldLabel>
              <input id="pull-cap" type="text" value={pullCap} onChange={(e) => setPullCap(e.target.value)} className="dl-input w-full px-3 py-2 text-sm font-mono-num" />
            </div>
          </div>

          {pullResult && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              <MetricTile label={t.extraTools.pullMaxLeak} value={formatResistance(pullResult.maxOhmsByLeakage)} />
              <MetricTile
                label={t.extraTools.pullMaxRise}
                value={pullResult.maxOhmsByRiseTime !== undefined ? formatResistance(pullResult.maxOhmsByRiseTime) : '—'}
              />
              <MetricTile
                label={t.extraTools.pullSuggested}
                value={formatResistance(pullResult.suggestedUpperBoundOhms)}
                sub={`${formatCurrent(pullResult.activeCurrentMa / 1000)} · ${formatPower(pullResult.activePowerMw / 1000)}`}
                tone="accent"
              />
            </div>
          )}

          <AlertBox variant="info" title={t.common.assumptions}>
            {t.extraTools.pullNote}
          </AlertBox>
        </div>
      )}

      {tab === 'rc' && (
        <div className="space-y-4">
          <div className="dl-card p-5 grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <FieldLabel htmlFor="rc-r">{t.extraTools.rcR}</FieldLabel>
              <input id="rc-r" type="text" value={rcR} onChange={(e) => setRcR(e.target.value)} className="dl-input w-full px-3 py-2 text-sm font-mono-num" />
            </div>
            <div>
              <FieldLabel htmlFor="rc-c">{t.extraTools.rcC}</FieldLabel>
              <input id="rc-c" type="text" value={rcC} onChange={(e) => setRcC(e.target.value)} className="dl-input w-full px-3 py-2 text-sm font-mono-num" />
            </div>
            <div>
              <FieldLabel htmlFor="rc-fc">{`${t.extraTools.rcTargetFc} (${t.extraTools.rcSolveR})`}</FieldLabel>
              <input id="rc-fc" type="text" value={rcTargetFc} onChange={(e) => setRcTargetFc(e.target.value)} className="dl-input w-full px-3 py-2 text-sm font-mono-num" />
            </div>
          </div>

          {rcResult && (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
              <MetricTile label={t.extraTools.rcTau} value={formatTime(rcResult.tauSeconds)} tone="accent" />
              <MetricTile label={t.extraTools.rc5Tau} value={formatTime(rcResult.fiveTauSeconds)} />
              <MetricTile label={t.extraTools.rcRise} value={formatTime(rcResult.riseTime10To90Seconds)} />
              <MetricTile label={t.extraTools.rcFc} value={formatFrequency(rcResult.cutoffFrequencyHz)} tone="amber" />
            </div>
          )}

          {rcSolvedR !== null && (
            <AlertBox variant="info" title={t.extraTools.rcSolveR}>
              <span className="font-mono-num font-semibold">
                {`fc = ${rcTargetFc} Hz, C = ${rcC}F → R = ${formatResistance(rcSolvedR)}`}
              </span>
              <span className="ml-2" style={{ color: 'var(--dl-ink-muted)' }}>
                (R = 1 / (2π · fc · C))
              </span>
            </AlertBox>
          )}
        </div>
      )}

      {tab === 'shunt' && (
        <div className="space-y-4">
          <div className="dl-card p-5 space-y-4">
            <h2 className="text-sm font-semibold">{t.extraTools.shuntDesign}</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <FieldLabel htmlFor="sh-i">{t.extraTools.shuntMaxI}</FieldLabel>
                <input id="sh-i" type="text" value={shuntI} onChange={(e) => setShuntI(e.target.value)} className="dl-input w-full px-3 py-2 text-sm font-mono-num" />
              </div>
              <div>
                <FieldLabel htmlFor="sh-v">{t.extraTools.shuntMaxV}</FieldLabel>
                <input id="sh-v" type="text" value={shuntMv} onChange={(e) => setShuntMv(e.target.value)} className="dl-input w-full px-3 py-2 text-sm font-mono-num" />
              </div>
            </div>
            {shuntResult && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <MetricTile label={t.extraTools.shuntR} value={formatResistance(shuntResult.shuntOhms)} tone="accent" />
                <MetricTile label={t.extraTools.shuntP} value={formatPower(shuntResult.powerWatts)} tone="amber" />
                <MetricTile label={t.extraTools.shuntRating} value={formatPower(shuntResult.recommendedRatingWatts)} />
              </div>
            )}
          </div>

          <div className="dl-card p-5 space-y-4">
            <h2 className="text-sm font-semibold">{t.extraTools.shuntMeasure}</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
              <div>
                <FieldLabel htmlFor="sh-meas-v">{t.extraTools.shuntMeasuredMv}</FieldLabel>
                <input id="sh-meas-v" type="text" value={measMv} onChange={(e) => setMeasMv(e.target.value)} className="dl-input w-full px-3 py-2 text-sm font-mono-num" />
              </div>
              <div>
                <FieldLabel htmlFor="sh-meas-r">{t.extraTools.shuntOhmsUsed}</FieldLabel>
                <input id="sh-meas-r" type="text" value={measOhms} onChange={(e) => setMeasOhms(e.target.value)} className="dl-input w-full px-3 py-2 text-sm font-mono-num" />
              </div>
              {measResult && (
                <MetricTile label={t.extraTools.shuntCalcI} value={formatCurrent(measResult.currentAmps)} tone="accent" />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
