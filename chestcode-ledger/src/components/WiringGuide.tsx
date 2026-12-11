import { HALL_DEFINITIONS } from '../data/items';
import {
  AddressLayout,
  BANK_3_CHEST_SLOTS,
  CorridorSideConfig,
  ENCODING_MODE_INFO,
  EncodingMode,
  SectionPrefixMap,
  THREE_BIT_CHEST_LABELS,
  encodeChestsTo8Bit,
  getBankBitRanges,
  getChestOutputContribution,
} from '../utils/encoder';

interface WiringGuideProps {
  mode: EncodingMode;
  layout: AddressLayout;
  corridorConfig: CorridorSideConfig;
  prefixMap: SectionPrefixMap;
}

export function WiringGuide({ mode, layout, corridorConfig, prefixMap }: WiringGuideProps) {
  const corr2Bit = corridorConfig.corridor1Bit === '1' ? '0' : '1';
  const rightBit = corridorConfig.leftBit === '1' ? '0' : '1';
  const ranges = getBankBitRanges(mode);
  const exampleResult = encodeChestsTo8Bit('001', '100', '11', mode);
  const exBank1 = getChestOutputContribution({ bank: 1, chestLabel: '001' }, mode);
  const exBank2 = getChestOutputContribution({ bank: 2, chestLabel: '100' }, mode);
  const exBank3 = getChestOutputContribution({ bank: 3, chestLabel: '11' }, mode);

  return (
    <section aria-labelledby="guide-heading" className="space-y-6">
      <div className="border-b border-slate-200 pb-5">
        <h1 id="guide-heading" className="text-2xl font-bold tracking-tight text-slate-900">
          20-Chest Wiring &amp; Encoding Reference
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          How your 20 encoder chests combine into an 8-bit remote bulk address with the far-right bit selecting Left vs Right wall.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="text-base font-semibold text-slate-900">
            Example Verification: 001 + 100 + 11 → {exampleResult.code8}
          </h2>
          <p className="mt-1.5 text-sm text-slate-600">
            Active mode:{' '}
            <span className="font-mono font-semibold text-slate-900">
              {ENCODING_MODE_INFO[mode].shortFormula}
            </span>
          </p>

          <dl className="mt-4 divide-y divide-slate-100 text-sm">
            <div className="flex items-center justify-between py-2.5">
              <dt className="text-slate-600">Bank 1 Chest (Chests 1–7)</dt>
              <dd className="font-mono font-semibold text-slate-900">
                001 → {exBank1.outputBits} ({exBank1.targetBitsLabel})
              </dd>
            </div>
            <div className="flex items-center justify-between py-2.5">
              <dt className="text-slate-600">Bank 2 Chest (Chests 8–14)</dt>
              <dd className="font-mono font-semibold text-slate-900">
                100 → {exBank2.outputBits} ({exBank2.targetBitsLabel})
              </dd>
            </div>
            <div className="flex items-center justify-between py-2.5">
              <dt className="text-slate-600">Bank 3 Chest (Chests 15–20)</dt>
              <dd className="font-mono font-semibold text-slate-900">
                11 → {exBank3.outputBits} ({exBank3.targetBitsLabel})
              </dd>
            </div>
            <div className="flex items-center justify-between py-2.5">
              <dt className="text-slate-600">Combined 8-Bit Output</dt>
              <dd className="font-mono text-base font-bold text-teal-700">
                {exampleResult.code8}
              </dd>
            </div>
            <div className="flex items-center justify-between py-2.5">
              <dt className="text-slate-600">Decoded Address</dt>
              <dd className="font-mono text-slate-900">
                {layout === 'section-suffix'
                  ? `Slice ${exampleResult.prefixSliceBits} · Section ${exampleResult.suffixSectionBits} (Hall ${exampleResult.suffixSectionBits[0] === '0' ? (exampleResult.sideBit === corridorConfig.leftBit ? 1 : 2) : exampleResult.sideBit === corridorConfig.leftBit ? 3 : 4})`
                  : layout === 'corridor-side'
                    ? `Corridor ${exampleResult.corridorBit === corridorConfig.corridor1Bit ? 1 : 2} (${exampleResult.corridorBit}) · Slice #${exampleResult.hallSliceNumber} (${exampleResult.hallSliceBits}) · ${exampleResult.sideBit === corridorConfig.leftBit ? 'Left' : 'Right'} (${exampleResult.sideBit})`
                    : `Section ${exampleResult.sectionBits} · Slice ${exampleResult.sliceBits} (#${exampleResult.sliceNumber})`}
              </dd>
            </div>
          </dl>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="text-base font-semibold text-slate-900">
            4-Section Suffix &amp; Opposite-Side Bit Flip
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
            In the default 4-section layout, the first 6 bits (<span className="font-mono font-semibold text-slate-900">b1–b6</span>) select the slice across all 4 halls, bit 7 selects the corridor (<span className="font-mono font-semibold text-slate-900">0</span> vs <span className="font-mono font-semibold text-slate-900">1</span>), and the far-right bit (<span className="font-mono font-semibold text-slate-900">b8</span>) flips Left vs Right. Stone (<span className="font-mono">10000000</span>), Sand (<span className="font-mono">10000001</span>), Oak Log (<span className="font-mono">10000010</span>), and Redstone (<span className="font-mono">10000011</span>) align on slice <span className="font-mono">100000</span>.
          </p>

          <div className="mt-4 divide-y divide-slate-100 text-xs">
            {HALL_DEFINITIONS.map((hall) => {
              const isLeft = hall.id === 1 || hall.id === 3;
              const cBit = hall.id <= 2 ? corridorConfig.corridor1Bit : corr2Bit;
              const sBit = isLeft ? corridorConfig.leftBit : rightBit;
              const suffixBits = `${hall.id <= 2 ? '0' : '1'}${sBit}`;
              return (
                <div key={hall.id} className="flex items-center justify-between py-2">
                  <span className="font-medium text-slate-800">
                    {hall.name} ({hall.physicalLocation})
                  </span>
                  <span className="font-mono font-semibold text-teal-700">
                    {layout === 'section-suffix'
                      ? `Ends in ··${suffixBits}${hall.id === 1 && suffixBits === '00' ? ' (Slot #64 → 00000001)' : ''}`
                      : layout === 'corridor-side'
                        ? `b0=${cBit} · slices ${cBit === '1' ? '0–63' : '1–63'} · b7=${sBit}`
                        : `Section ${prefixMap[hall.id]}`}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Complete 20-Chest Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="border-b border-slate-200 px-5 py-3.5">
          <h2 className="text-sm font-semibold text-slate-900">Complete 20-Chest Index</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-600">
                <th scope="col" className="px-4 py-2.5 font-mono">
                  Chest #
                </th>
                <th scope="col" className="px-4 py-2.5">
                  Bank
                </th>
                <th scope="col" className="px-4 py-2.5 font-mono">
                  Label
                </th>
                <th scope="col" className="px-4 py-2.5">
                  Target Bit Positions
                </th>
                <th scope="col" className="px-4 py-2.5 font-mono">
                  Output Contribution
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {THREE_BIT_CHEST_LABELS.map((label, idx) => {
                const contrib = getChestOutputContribution({ bank: 1, chestLabel: label }, mode);
                return (
                  <tr key={`g1-${label}`} className="h-9">
                    <td className="px-4 py-1.5 font-mono text-slate-500">{idx + 1}</td>
                    <td className="px-4 py-1.5 text-slate-800">Bank 1 (Chests 1–7)</td>
                    <td className="px-4 py-1.5 font-mono font-semibold text-slate-900">{label}</td>
                    <td className="px-4 py-1.5 text-slate-600">
                      {contrib.targetBitsLabel.replace('bits', 'Bits')}
                      {ranges.sideBank === 1 ? ' (Bit 8 = Left/Right)' : ''}
                    </td>
                    <td className="px-4 py-1.5 font-mono text-teal-700">{contrib.outputBits}</td>
                  </tr>
                );
              })}
              {THREE_BIT_CHEST_LABELS.map((label, idx) => {
                const contrib = getChestOutputContribution({ bank: 2, chestLabel: label }, mode);
                return (
                  <tr key={`g2-${label}`} className="h-9">
                    <td className="px-4 py-1.5 font-mono text-slate-500">{idx + 8}</td>
                    <td className="px-4 py-1.5 text-slate-800">Bank 2 (Chests 8–14)</td>
                    <td className="px-4 py-1.5 font-mono font-semibold text-slate-900">{label}</td>
                    <td className="px-4 py-1.5 text-slate-600">
                      {contrib.targetBitsLabel.replace('bits', 'Bits')}
                    </td>
                    <td className="px-4 py-1.5 font-mono text-teal-700">{contrib.outputBits}</td>
                  </tr>
                );
              })}
              {BANK_3_CHEST_SLOTS.map((slot) => {
                const contrib = getChestOutputContribution({ bank: 3, chestLabel: slot.label }, mode);
                return (
                  <tr key={slot.slotId} className="h-9">
                    <td className="px-4 py-1.5 font-mono text-slate-500">{slot.chestNumber}</td>
                    <td className="px-4 py-1.5 text-slate-800">Bank 3 (Chests 15–20)</td>
                    <td className="px-4 py-1.5 font-mono font-semibold text-slate-900">{slot.label}</td>
                    <td className="px-4 py-1.5 text-slate-600">
                      {contrib.targetBitsLabel.replace('bits', 'Bits')}
                      {ranges.sideBank === 3 ? ' (Bit 8 = Left/Right)' : ''}
                    </td>
                    <td className="px-4 py-1.5 font-mono text-teal-700">{contrib.outputBits}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
