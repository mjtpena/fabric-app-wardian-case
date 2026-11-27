import type { DataQualitySummary, IntensitySummary, ScopeTotals, TargetStatus } from '../domain/rules';

export type WardianLens = 'scopes' | 'quality' | 'scope2' | 'pathway' | 'disclosures';

export interface WardianSvgProps {
  currentYear: number;
  baseYear: number;
  currentTotals: ScopeTotals;
  baseTotals: ScopeTotals;
  quality: DataQualitySummary;
  intensity: IntensitySummary;
  targets: TargetStatus[];
  recalcPending: boolean;
  disclosureReviewedCount: number;
  disclosureTotalCount: number;
  lens: WardianLens;
  selectedScope: 1 | 2 | 3 | null;
  onSelectScope: (scope: 1 | 2 | 3 | null) => void;
  dark: boolean;
}

export function WardianSvg({
  currentYear,
  baseYear,
  currentTotals,
  baseTotals,
  quality,
  intensity,
  targets,
  recalcPending,
  disclosureReviewedCount,
  disclosureTotalCount,
  lens,
  selectedScope,
  onSelectScope,
  dark,
}: WardianSvgProps) {
  const skyTop = dark ? '#0d151d' : '#edf4f8';
  const skyBot = dark ? '#162430' : '#d8e5ee';
  const iron = dark ? '#8ba3b5' : '#2c3d4a';
  const ironHighlight = dark ? '#b8d0e0' : '#4a6274';
  const sillTop = dark ? '#24313c' : '#9aaab6';
  const sillFront = dark ? '#18222b' : '#738594';
  const textMain = dark ? '#e4eef5' : '#1d2d38';
  const textMuted = dark ? '#9bb2c2' : '#4c6272';

  const maxTotal = Math.max(1, currentTotals.totalLocationKg, baseTotals.totalLocationKg);
  const chamberTop = 186;
  const chamberBot = 468;
  const chamberH = chamberBot - chamberTop;

  const bandHeights = (t: ScopeTotals) => {
    const s1 = (t.scope1Kg / maxTotal) * (chamberH * 0.85);
    const s2 = ((lens === 'scope2' ? t.scope2LocationKg : t.scope2MarketKg) / maxTotal) * (chamberH * 0.85);
    const s3 = (t.scope3Kg / maxTotal) * (chamberH * 0.85);
    return {
      s1: Math.max(24, s1),
      s2: Math.max(24, s2),
      s3: Math.max(28, s3),
    };
  };

  const currB = bandHeights(currentTotals);
  const baseB = bandHeights(baseTotals);

  const mistOpacity = Math.min(0.68, 0.14 + quality.spendOrEstimatedShare * 0.55);

  const s12Target = targets.find((t) => t.scopeGroup === 's12');
  const s3Target = targets.find((t) => t.scopeGroup === 's3');

  const s1Y = chamberBot - currB.s1;
  const s2Y = s1Y - currB.s2;
  const s3Y = Math.max(chamberTop + 10, s2Y - currB.s3);

  const baseS1Y = chamberBot - baseB.s1;
  const baseS2Y = baseS1Y - baseB.s2;
  const baseS3Y = Math.max(chamberTop + 10, baseS2Y - baseB.s3);

  return (
    <svg
      viewBox="0 0 920 580"
      className="h-full w-full select-none"
      role="img"
      aria-label="Victorian iron-and-glass Wardian case showing stratified Scope 1, 2, and 3 emissions"
      data-testid="wardian-svg"
      onClick={(e) => {
        if (e.target === e.currentTarget) onSelectScope(null);
      }}
    >
      <defs>
        <linearGradient id="wc-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={skyTop} />
          <stop offset="100%" stopColor={skyBot} />
        </linearGradient>
        <linearGradient id="wc-glass" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ffffff" stopOpacity={dark ? 0.14 : 0.45} />
          <stop offset="45%" stopColor="#cce6f5" stopOpacity={dark ? 0.04 : 0.14} />
          <stop offset="100%" stopColor="#ffffff" stopOpacity={dark ? 0.09 : 0.28} />
        </linearGradient>
        <linearGradient id="wc-mist" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={dark ? '#a5c4d9' : '#d5e4ee'} stopOpacity={mistOpacity} />
          <stop offset="100%" stopColor={dark ? '#4d6a80' : '#eff5f9'} stopOpacity="0.05" />
        </linearGradient>
      </defs>

      {/* Conservatory winter skylight background */}
      <rect width="920" height="580" fill="url(#wc-sky)" />

      {/* Cool slate sill */}
      <polygon points="70,486 850,486 880,520 40,520" fill={sillTop} />
      <rect x="40" y="520" width="840" height="22" fill={sillFront} />

      {/* Ghost Pane: Base Year (left) */}
      <g opacity={0.82}>
        <polygon
          points="130,186 240,126 350,186 350,486 130,486"
          fill={dark ? '#13202a' : '#e6eff5'}
          fillOpacity={0.55}
          stroke={iron}
          strokeWidth={1.8}
          strokeDasharray="6 4"
        />
        <text x="240" y="106" textAnchor="middle" fill={textMuted} fontSize={12} fontWeight={600}>
          BASE YEAR ({baseYear})
        </text>
        <text x="240" y="121" textAnchor="middle" fill={textMuted} fontSize={11} fontFamily="monospace">
          {(baseTotals.totalMarketKg / 1000).toFixed(1)} t CO2e
        </text>

        {/* Base year stratified bands */}
        <rect x="136" y={baseS3Y} width="208" height={Math.max(12, baseS2Y - baseS3Y)} fill={dark ? '#4d7ea1' : '#7ba9c9'} fillOpacity={0.35} />
        <rect x="136" y={baseS2Y} width="208" height={baseB.s2} fill={dark ? '#3d8f9c' : '#58a8b5'} fillOpacity={0.42} />
        <rect x="136" y={baseS1Y} width="208" height={baseB.s1} fill={dark ? '#38627a' : '#43738f'} fillOpacity={0.55} />

        {recalcPending && (
          <g transform="translate(150, 210)">
            <rect width="180" height="38" rx="6" fill={dark ? '#3b2c1a' : '#fdf3e3'} stroke="#c9852b" strokeWidth={1.2} />
            <text x="90" y="16" textAnchor="middle" fill={dark ? '#f5cfa0' : '#7a4d11'} fontSize={10} fontWeight={700}>
              RECALCULATION PENDING
            </text>
            <text x="90" y="30" textAnchor="middle" fill={dark ? '#e8b97e' : '#8f5b17'} fontSize={9.5}>
              +6.1% structural change (&gt;= 5%)
            </text>
          </g>
        )}
      </g>

      {/* Main Victorian Wardian Case: Current Year (center-right) */}
      <g>
        {/* Back glass & gable */}
        <polygon
          points="390,186 600,88 810,186 810,486 390,486"
          fill={dark ? '#111e28' : '#f4f9fc'}
          fillOpacity={0.78}
        />

        {/* Scope 3 Upper Canopy Band */}
        <g
          className="cursor-pointer"
          role="button"
          tabIndex={0}
          aria-label={`Scope 3 upper canopy: ${(currentTotals.scope3Kg / 1000).toFixed(1)} tonnes CO2e`}
          onClick={(e) => {
            e.stopPropagation();
            onSelectScope(3);
          }}
        >
          <rect
            x="394"
            y={s3Y}
            width="412"
            height={Math.max(20, s2Y - s3Y)}
            fill={dark ? '#5a8eb3' : '#7eb0d4'}
            fillOpacity={lens === 'quality' ? 0.55 : 0.36}
            stroke={selectedScope === 3 ? ironHighlight : 'none'}
            strokeWidth={selectedScope === 3 ? 2.5 : 0}
          />
          {/* Mist overlay driven by spend-based share */}
          <rect x="394" y={s3Y} width="412" height={Math.max(20, s2Y - s3Y)} fill="url(#wc-mist)" />
          <text x="410" y={s3Y + 22} fill={textMain} fontSize={12} fontWeight={700}>
            SCOPE 3 · {(currentTotals.scope3Kg / 1000).toFixed(1)} t
          </text>
          <text x="410" y={s3Y + 37} fill={textMuted} fontSize={10.5}>
            {lens === 'quality'
              ? `Mean quality ${quality.weightedMeanQuality.toFixed(1)} · ${Math.round(quality.spendOrEstimatedShare * 100)}% spend/est.`
              : lens === 'pathway' && s3Target
                ? `Allowed ${(s3Target.allowedKg / 1000).toFixed(1)} t · ${s3Target.onTrack ? 'On track' : 'Over target'}`
                : 'Upper canopy · value chain'}
          </text>
        </g>

        {/* Scope 2 Mid-Glass Band */}
        <g
          className="cursor-pointer"
          role="button"
          tabIndex={0}
          aria-label={`Scope 2 mid-glass: market ${(currentTotals.scope2MarketKg / 1000).toFixed(1)} tonnes, location ${(currentTotals.scope2LocationKg / 1000).toFixed(1)} tonnes`}
          onClick={(e) => {
            e.stopPropagation();
            onSelectScope(2);
          }}
        >
          <rect
            x="394"
            y={s2Y}
            width="412"
            height={currB.s2}
            fill={dark ? '#3896a6' : '#52adbd'}
            fillOpacity={0.44}
            stroke={selectedScope === 2 ? ironHighlight : 'none'}
            strokeWidth={selectedScope === 2 ? 2.5 : 0}
          />
          <text x="410" y={s2Y + 20} fill={textMain} fontSize={12} fontWeight={700}>
            SCOPE 2 · Market {(currentTotals.scope2MarketKg / 1000).toFixed(1)} t
          </text>
          <text x="790" y={s2Y + 20} textAnchor="end" fill={textMuted} fontSize={10.5} fontFamily="monospace">
            Location {(currentTotals.scope2LocationKg / 1000).toFixed(1)} t
          </text>
        </g>

        {/* Scope 1 Soil Band + Botanical Fern Silhouettes */}
        <g
          className="cursor-pointer"
          role="button"
          tabIndex={0}
          aria-label={`Scope 1 soil band: ${(currentTotals.scope1Kg / 1000).toFixed(1)} tonnes CO2e`}
          onClick={(e) => {
            e.stopPropagation();
            onSelectScope(1);
          }}
        >
          <rect
            x="394"
            y={s1Y}
            width="412"
            height={currB.s1}
            fill={dark ? '#2b5870' : '#3a728f'}
            fillOpacity={0.56}
            stroke={selectedScope === 1 ? ironHighlight : 'none'}
            strokeWidth={selectedScope === 1 ? 2.5 : 0}
          />
          <text x="410" y={s1Y + 22} fill={dark ? '#eef6fb' : '#ffffff'} fontSize={12} fontWeight={700}>
            SCOPE 1 · {(currentTotals.scope1Kg / 1000).toFixed(1)} t
          </text>
          <text x="790" y={s1Y + 22} textAnchor="end" fill={dark ? '#cfe3f0' : '#e6f3fa'} fontSize={10.5}>
            {lens === 'pathway' && s12Target
              ? `S1+2 allowed ${(s12Target.allowedKg / 1000).toFixed(1)} t`
              : 'Direct metered fuel & gas'}
          </text>
        </g>

        {/* Soil bed & botanical fern silhouettes */}
        <rect x="394" y="468" width="412" height="16" fill={dark ? '#1c2a33' : '#374c59'} />
        <g stroke={dark ? '#7ec4cf' : '#2e6b78'} strokeWidth={1.6} fill="none" opacity={0.5}>
          <path d="M460,468 C455,432 438,408 422,395 M460,468 C468,430 482,410 498,400" />
          <path d="M600,468 C595,420 578,392 560,378 M600,468 C606,422 626,396 644,384" />
          <path d="M735,468 C730,434 716,412 700,400 M735,468 C742,434 758,414 772,404" />
        </g>

        {/* Specular glass reflection */}
        <polygon points="394,186 520,126 575,126 420,486 394,486" fill="url(#wc-glass)" pointerEvents="none" />

        {/* Victorian wrought-iron mullions & frame */}
        <g pointerEvents="none">
          <polygon points="390,186 600,88 810,186 810,486 390,486" fill="none" stroke={iron} strokeWidth={3.2} />
          <line x1="390" y1="186" x2="810" y2="186" stroke={iron} strokeWidth={2.4} />
          <line x1="600" y1="88" x2="600" y2="486" stroke={iron} strokeWidth={2} strokeOpacity={0.75} />
          <line x1="495" y1="137" x2="495" y2="486" stroke={iron} strokeWidth={1.3} strokeOpacity={0.5} />
          <line x1="705" y1="137" x2="705" y2="486" stroke={iron} strokeWidth={1.3} strokeOpacity={0.5} />
          <circle cx="600" cy="84" r={5.5} fill={ironHighlight} />
        </g>

        {/* Header caption above gable */}
        <text x="600" y="56" textAnchor="middle" fill={textMain} fontSize={14} fontWeight={700}>
          {currentYear} GHG INVENTORY · {(currentTotals.totalMarketKg / 1000).toFixed(1)} t CO2e (Market)
        </text>
        <text x="600" y="73" textAnchor="middle" fill={textMuted} fontSize={11}>
          {lens === 'disclosures'
            ? `Disclosures: ${disclosureReviewedCount}/${disclosureTotalCount} reviewed`
            : intensity.decouplingFlag
              ? 'Decoupling flag: intensity falling while absolute emissions rose'
              : intensity.summaryText}
        </text>
      </g>
    </svg>
  );
}
