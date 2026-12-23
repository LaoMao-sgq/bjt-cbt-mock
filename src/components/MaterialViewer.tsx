import React from 'react';
import { Mail, FileText, Building2, Calendar, BarChart3, Layers } from 'lucide-react';
import type {
  ChartMaterial,
  DocumentMaterial,
  EmailMaterial,
  QuestionMaterial,
  SceneIllustrationMaterial,
  TableMaterial,
} from '../types/bjt';

interface MaterialViewerProps {
  material: QuestionMaterial;
}

const TableView: React.FC<{ data: TableMaterial }> = ({ data }) => (
  <div className="rounded-xl border border-slate-200 bg-white overflow-hidden shadow-sm">
    <div className="border-b border-slate-200 bg-[#1B365D] px-4 py-2.5 text-white">
      <div className="flex items-center gap-2 text-sm font-bold">
        <FileText className="h-4 w-4 text-sky-200" />
        <span>{data.title}</span>
      </div>
      {data.subtitle && <div className="mt-0.5 text-[11px] text-slate-200">{data.subtitle}</div>}
    </div>
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-left text-xs">
        <thead>
          <tr className="border-b border-slate-200 bg-slate-100/90 text-slate-700">
            {data.headers.map((h, i) => (
              <th key={i} className="px-3.5 py-2.5 font-bold whitespace-nowrap">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {data.rows.map((row, rIdx) => (
            <tr key={rIdx} className={rIdx % 2 === 0 ? 'bg-white' : 'bg-slate-50/60'}>
              {row.map((cell, cIdx) => (
                <td
                  key={cIdx}
                  className={`px-3.5 py-2.5 ${
                    cIdx === 0 ? 'font-semibold text-slate-900' : 'text-slate-700'
                  }`}
                >
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
    {data.footnote && (
      <div className="border-t border-amber-200/80 bg-amber-50/70 px-4 py-2 text-[11px] font-medium text-amber-900">
        {data.footnote}
      </div>
    )}
  </div>
);

const ChartView: React.FC<{ data: ChartMaterial }> = ({ data }) => {
  const allVals = data.series.flatMap((s) => s.values);
  const rawMax = Math.max(...allVals, 10);
  const maxVal = Math.ceil(rawMax / 20) * 20;
  const width = 560;
  const height = 250;
  const padLeft = 48;
  const padRight = 24;
  const padTop = 24;
  const padBottom = 46;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;
  const ticks = 5;

  return (
    <div className="rounded-xl border border-slate-200 bg-white overflow-hidden shadow-sm">
      <div className="border-b border-slate-200 bg-[#1B365D] px-4 py-2.5 text-white">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-bold">
            <BarChart3 className="h-4 w-4 text-sky-200" />
            <span>{data.title}</span>
          </div>
          <span className="rounded bg-white/15 px-2 py-0.5 text-[10px] font-medium">
            単位：{data.unit}
          </span>
        </div>
        {data.subtitle && <div className="mt-0.5 text-[11px] text-slate-200">{data.subtitle}</div>}
      </div>

      <div className="p-4">
        {/* Legend */}
        <div className="mb-3 flex flex-wrap items-center gap-4 text-xs">
          {data.series.map((s, idx) => (
            <div key={idx} className="flex items-center gap-1.5 font-medium text-slate-700">
              <span
                className="inline-block h-2.5 w-2.5 rounded-sm"
                style={{ backgroundColor: s.color }}
              />
              <span>{s.name}</span>
            </div>
          ))}
        </div>

        <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto max-h-[270px]">
          {/* Horizontal grid lines */}
          {Array.from({ length: ticks + 1 }).map((_, idx) => {
            const val = Math.round((maxVal / ticks) * (ticks - idx));
            const y = padTop + (plotH / ticks) * idx;
            return (
              <g key={idx}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={width - padRight}
                  y2={y}
                  stroke="#E2E8F0"
                  strokeDasharray={idx === ticks ? '' : '3,3'}
                />
                <text
                  x={padLeft - 8}
                  y={y + 4}
                  textAnchor="end"
                  fontSize="10"
                  fill="#64748B"
                >
                  {val}
                </text>
              </g>
            );
          })}

          {data.chartKind === 'line' ? (
            <>
              {data.series.map((s, sIdx) => {
                const points = s.values.map((v, i) => {
                  const x =
                    padLeft +
                    (data.labels.length > 1
                      ? (i / (data.labels.length - 1)) * plotW
                      : plotW / 2);
                  const y = padTop + plotH - (v / maxVal) * plotH;
                  return { x, y, v };
                });
                const poly = points.map((p) => `${p.x},${p.y}`).join(' ');
                return (
                  <g key={sIdx}>
                    <polyline
                      fill="none"
                      stroke={s.color}
                      strokeWidth="2.6"
                      points={poly}
                    />
                    {points.map((p, pIdx) => (
                      <g key={pIdx}>
                        <circle cx={p.x} cy={p.y} r="4" fill="#fff" stroke={s.color} strokeWidth="2.5" />
                        <text
                          x={p.x}
                          y={p.y - 8}
                          textAnchor="middle"
                          fontSize="10"
                          fontWeight="600"
                          fill={s.color}
                        >
                          {p.v}
                        </text>
                      </g>
                    ))}
                  </g>
                );
              })}
              {data.labels.map((lbl, i) => {
                const x =
                  padLeft +
                  (data.labels.length > 1
                    ? (i / (data.labels.length - 1)) * plotW
                    : plotW / 2);
                return (
                  <text
                    key={i}
                    x={x}
                    y={height - 16}
                    textAnchor="middle"
                    fontSize="10.5"
                    fill="#334155"
                    fontWeight="600"
                  >
                    {lbl}
                  </text>
                );
              })}
            </>
          ) : (
            /* Bar or Grouped Bar */
            data.labels.map((lbl, lIdx) => {
              const groupW = plotW / data.labels.length;
              const groupX = padLeft + lIdx * groupW;
              const barGap = 4;
              const innerW = groupW * 0.72;
              const barW = Math.min(
                44,
                (innerW - barGap * (data.series.length - 1)) / data.series.length
              );
              const totalBarsW = barW * data.series.length + barGap * (data.series.length - 1);
              const startX = groupX + (groupW - totalBarsW) / 2;

              return (
                <g key={lIdx}>
                  {data.series.map((s, sIdx) => {
                    const v = s.values[lIdx] ?? 0;
                    const barH = (v / maxVal) * plotH;
                    const x = startX + sIdx * (barW + barGap);
                    const y = padTop + plotH - barH;
                    return (
                      <g key={sIdx}>
                        <rect
                          x={x}
                          y={y}
                          width={barW}
                          height={barH}
                          rx="3"
                          fill={s.color}
                          opacity="0.92"
                        />
                        <text
                          x={x + barW / 2}
                          y={y - 5}
                          textAnchor="middle"
                          fontSize="9.5"
                          fontWeight="700"
                          fill="#1E293B"
                        >
                          {v}
                        </text>
                      </g>
                    );
                  })}
                  <text
                    x={groupX + groupW / 2}
                    y={height - 14}
                    textAnchor="middle"
                    fontSize="10"
                    fill="#334155"
                    fontWeight="600"
                  >
                    {lbl.length > 12 ? `${lbl.slice(0, 11)}…` : lbl}
                  </text>
                </g>
              );
            })
          )}
        </svg>
        {data.chartKind === 'bar' && data.labels.some((l) => l.length > 9) && (
          <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[10.5px] text-slate-500">
            {data.labels.map((l, idx) => (
              <span key={idx}>
                [{idx + 1}] {l} ({data.series[0]?.values[idx]}
                {data.unit})
              </span>
            ))}
          </div>
        )}
      </div>

      {data.footnote && (
        <div className="border-t border-amber-200/80 bg-amber-50/70 px-4 py-2 text-[11px] font-medium text-amber-900">
          {data.footnote}
        </div>
      )}
    </div>
  );
};

const EmailView: React.FC<{ data: EmailMaterial }> = ({ data }) => (
  <div className="rounded-xl border border-slate-200 bg-white overflow-hidden shadow-sm">
    <div className="flex items-center gap-2 border-b border-slate-200 bg-slate-800 px-4 py-2 text-xs font-bold text-white">
      <Mail className="h-4 w-4 text-sky-300" />
      <span>社内メールクライアント</span>
    </div>
    <div className="border-b border-slate-200 bg-slate-50 px-4 py-3 text-xs space-y-1.5">
      <div className="flex gap-2">
        <span className="w-14 shrink-0 font-semibold text-slate-500">差出人：</span>
        <span className="font-medium text-slate-800">{data.from}</span>
      </div>
      <div className="flex gap-2">
        <span className="w-14 shrink-0 font-semibold text-slate-500">宛先：</span>
        <span className="text-slate-700">{data.to}</span>
      </div>
      <div className="flex gap-2">
        <span className="w-14 shrink-0 font-semibold text-slate-500">日時：</span>
        <span className="text-slate-600">{data.date}</span>
      </div>
      <div className="flex gap-2 pt-1 border-t border-slate-200/70">
        <span className="w-14 shrink-0 font-semibold text-slate-500">件名：</span>
        <span className="font-bold text-[#1B365D]">{data.subject}</span>
      </div>
    </div>
    <div className="whitespace-pre-line px-5 py-4 text-[13px] leading-7 text-slate-800">
      {data.body}
    </div>
  </div>
);

const DocumentView: React.FC<{ data: DocumentMaterial }> = ({ data }) => (
  <div className="rounded-xl border border-slate-300 bg-[#FFFDF9] overflow-hidden shadow-sm">
    <div className="flex items-center justify-between border-b border-slate-200 bg-slate-100/80 px-4 py-2 text-[11px] font-semibold text-slate-600">
      <span>{data.headerLeft ?? '社内資料'}</span>
      <span>{data.headerRight ?? ''}</span>
    </div>
    <div className="p-5 space-y-4">
      <div className="border-b-2 border-[#1B365D] pb-2 text-center">
        <h3 className="text-base font-bold text-[#1B365D] tracking-wide">{data.title}</h3>
      </div>

      {data.meta && data.meta.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 rounded-lg bg-slate-50 border border-slate-200/80 p-3 text-xs">
          {data.meta.map((m, i) => (
            <div key={i} className="flex gap-2">
              <span className="font-bold text-slate-600 shrink-0">{m.label}：</span>
              <span className="text-slate-800">{m.value}</span>
            </div>
          ))}
        </div>
      )}

      {data.sections?.map((sec, i) => (
        <div key={i} className="space-y-1.5">
          {sec.heading && (
            <h4 className="text-xs font-bold text-[#1B365D] border-l-3 border-[#1B365D] pl-2">
              {sec.heading}
            </h4>
          )}
          {sec.content && (
            <p className="text-[13px] leading-relaxed text-slate-800">{sec.content}</p>
          )}
          {sec.bullets && (
            <ul className="space-y-1.5 text-[12.5px] leading-relaxed text-slate-800 pl-1">
              {sec.bullets.map((b, bIdx) => (
                <li key={bIdx} className="rounded bg-white px-2.5 py-1.5 border border-slate-100">
                  {b}
                </li>
              ))}
            </ul>
          )}
        </div>
      ))}

      {data.table && (
        <div className="overflow-x-auto rounded-lg border border-slate-200">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-100 border-b border-slate-200 text-slate-700">
                {data.table.headers.map((h, idx) => (
                  <th key={idx} className="px-3 py-2 font-bold">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {data.table.rows.map((r, rIdx) => (
                <tr key={rIdx}>
                  {r.map((c, cIdx) => (
                    <td
                      key={cIdx}
                      className={`px-3 py-2 ${cIdx === 0 ? 'font-semibold text-slate-900' : 'text-slate-700'}`}
                    >
                      {c}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {data.footer && (
        <div className="rounded-lg border border-amber-200 bg-amber-50/70 px-3 py-2 text-[11.5px] font-medium text-amber-900">
          {data.footer}
        </div>
      )}
    </div>
  </div>
);

const SceneView: React.FC<{ data: SceneIllustrationMaterial }> = ({ data }) => {
  const renderDiagram = () => {
    const sid = data.sceneId;

    // 1. Taxi escort (Set 3 m3-p1-c02)
    if (sid === 'taxi_escort') {
      return (
        <svg viewBox="0 0 560 225" className="w-full h-auto max-h-[235px]">
          <rect width="560" height="225" rx="10" fill="#F8FAFC" />
          {/* Car body */}
          <rect x="80" y="24" width="320" height="148" rx="28" fill="#FFFFFF" stroke="#475569" strokeWidth="2.5" />
          {/* Windshield & Rear window */}
          <rect x="330" y="40" width="44" height="116" rx="8" fill="#E0F2FE" stroke="#94A3B8" strokeWidth="1.5" />
          <text x="352" y="102" textAnchor="middle" fontSize="10" fontWeight="700" fill="#0369A1">前方</text>
          {/* Driver seat (bottom-right, right-hand drive Japan) */}
          <rect x="255" y="108" width="60" height="46" rx="6" fill="#E2E8F0" stroke="#64748B" />
          <text x="285" y="135" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#334155">運転手</text>
          {/* Front passenger seat */}
          <rect x="255" y="42" width="60" height="46" rx="6" fill="#F1F5F9" stroke="#94A3B8" strokeDasharray="3,2" />
          <text x="285" y="69" textAnchor="middle" fontSize="10" fontWeight="600" fill="#64748B">助手席</text>
          {/* Rear seats */}
          <rect x="108" y="40" width="122" height="116" rx="8" fill="#F0FDFA" stroke="#0F766E" strokeWidth="1.6" />
          <circle cx="169" cy="128" r="16" fill="#0F766E" />
          <text x="169" y="132" textAnchor="middle" fontSize="10" fontWeight="700" fill="#FFFFFF">客1</text>
          <text x="169" y="103" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#0F766E">運転席後ろ(上座)</text>
          <circle cx="169" cy="68" r="16" fill="#0F766E" opacity="0.85" />
          <text x="169" y="72" textAnchor="middle" fontSize="10" fontWeight="700" fill="#FFFFFF">客2</text>
          {/* Host seeing off outside left rear door */}
          <circle cx="465" cy="96" r="18" fill="#1B365D" />
          <text x="465" y="100" textAnchor="middle" fontSize="10" fontWeight="700" fill="#FFFFFF">見送り</text>
          <text x="465" y="132" textAnchor="middle" fontSize="10" fontWeight="600" fill="#1B365D">自社担当</text>
          {/* Bottom caption pill cleanly outside car */}
          <rect x="80" y="186" width="400" height="26" rx="6" fill="#EEF2FF" />
          <text x="280" y="203" textAnchor="middle" fontSize="11" fontWeight="700" fill="#1B365D">
            取引先（2名）をタクシーへお見送りする場面
          </text>
        </svg>
      );
    }

    // 2. Reception gift (Set 2 m2-p1-c02)
    if (sid === 'reception_gift') {
      return (
        <svg viewBox="0 0 560 220" className="w-full h-auto max-h-[230px]">
          <defs>
            <marker id="mv-gift-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#C83E37" />
            </marker>
          </defs>
          <rect width="560" height="220" rx="10" fill="#F8FAFC" />
          <rect x="20" y="16" width="520" height="188" rx="8" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="1.5" />
          {/* Left: Visitor */}
          <circle cx="130" cy="68" r="21" fill="#1B365D" />
          <path d="M96 146 C96 106 164 106 164 146" fill="#1B365D" opacity="0.9" />
          {/* Gift box + paper bag */}
          <rect x="184" y="114" width="32" height="32" rx="4" fill="#F1F5F9" stroke="#94A3B8" strokeDasharray="3,2" />
          <text x="200" y="134" textAnchor="middle" fontSize="9" fill="#64748B">紙袋</text>
          <rect x="234" y="84" width="64" height="38" rx="4" fill="#FEF3C7" stroke="#D97706" strokeWidth="2" />
          <line x1="266" y1="84" x2="266" y2="122" stroke="#DC2626" strokeWidth="2" />
          <line x1="234" y1="103" x2="298" y2="103" stroke="#DC2626" strokeWidth="2" />
          <text x="266" y="76" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#B45309">手土産（箱）</text>
          <path d="M304 103 L350 103" stroke="#C83E37" strokeWidth="2.2" markerEnd="url(#mv-gift-arrow)" />
          {/* Right: Client */}
          <circle cx="420" cy="68" r="21" fill="#0F766E" />
          <path d="M386 146 C386 106 454 106 454 146" fill="#0F766E" opacity="0.9" />
          {/* Labels inside frame */}
          <rect x="40" y="160" width="210" height="28" rx="5" fill="#EEF2FF" />
          <text x="145" y="178" textAnchor="middle" fontSize="11" fontWeight="700" fill="#1B365D">
            訪問側（両手で箱の正面を向ける）
          </text>
          <rect x="315" y="160" width="205" height="28" rx="5" fill="#F0FDFA" />
          <text x="417" y="178" textAnchor="middle" fontSize="11" fontWeight="700" fill="#0F766E">
            訪問先（取引先ご担当者）
          </text>
        </svg>
      );
    }

    // 3. Reception appointment (Set 3 m3-p1-c01)
    if (sid === 'reception_appt') {
      return (
        <svg viewBox="0 0 560 220" className="w-full h-auto max-h-[230px]">
          <rect width="560" height="220" rx="10" fill="#F8FAFC" />
          <rect x="20" y="16" width="520" height="188" rx="8" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="1.5" />
          {/* Reception Counter */}
          <rect x="215" y="102" width="130" height="44" rx="6" fill="#1B365D" />
          <text x="280" y="129" textAnchor="middle" fontSize="12.5" fontWeight="700" fill="#FFFFFF">総合受付</text>
          {/* Visitor left */}
          <circle cx="120" cy="70" r="21" fill="#0F766E" />
          <path d="M86 146 C86 106 154 106 154 146" fill="#0F766E" opacity="0.9" />
          {/* Appointment badge */}
          <rect x="215" y="42" width="130" height="38" rx="6" fill="#FEF3C7" stroke="#D97706" strokeWidth="1.5" />
          <text x="280" y="65" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#92400E">14:00 アポイント</text>
          {/* Receptionist right */}
          <circle cx="440" cy="70" r="21" fill="#1B365D" />
          <path d="M406 146 C406 106 474 106 474 146" fill="#1B365D" opacity="0.9" />
          {/* Labels */}
          <rect x="40" y="160" width="195" height="28" rx="5" fill="#F0FDFA" />
          <text x="137" y="178" textAnchor="middle" fontSize="11" fontWeight="700" fill="#0F766E">
            訪問者（来社・約束を伝える）
          </text>
          <rect x="325" y="160" width="195" height="28" rx="5" fill="#EEF2FF" />
          <text x="422" y="178" textAnchor="middle" fontSize="11" fontWeight="700" fill="#1B365D">
            取引先 総合受付担当
          </text>
        </svg>
      );
    }

    // 4. Phone transfer (Set 2 m2-p1-c03)
    if (sid === 'phone_transfer') {
      return (
        <svg viewBox="0 0 560 205" className="w-full h-auto max-h-[215px]">
          <rect width="560" height="205" rx="10" fill="#F8FAFC" />
          <rect x="24" y="32" width="150" height="118" rx="10" fill="#EFF6FF" stroke="#3B82F6" strokeWidth="1.5" />
          <text x="99" y="64" textAnchor="middle" fontSize="11" fontWeight="700" fill="#1D4ED8">社外からの着信</text>
          <text x="99" y="96" textAnchor="middle" fontSize="12.5" fontWeight="700" fill="#1E293B">取引先ご担当者</text>
          <text x="99" y="120" textAnchor="middle" fontSize="11" fill="#475569">担当者へのお電話</text>
          <line x1="180" y1="91" x2="218" y2="91" stroke="#1B365D" strokeWidth="2.5" strokeDasharray="5,4" />
          <rect x="222" y="42" width="116" height="98" rx="10" fill="#FEF3C7" stroke="#D97706" strokeWidth="1.5" />
          <text x="280" y="76" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#92400E">受電・保留</text>
          <text x="280" y="102" textAnchor="middle" fontSize="10.5" fill="#78350F">（内線取り次ぎ）</text>
          <line x1="342" y1="91" x2="380" y2="91" stroke="#0F766E" strokeWidth="2.5" strokeDasharray="5,4" />
          <rect x="384" y="32" width="152" height="118" rx="10" fill="#F0FDFA" stroke="#0F766E" strokeWidth="1.5" />
          <text x="460" y="68" textAnchor="middle" fontSize="11" fontWeight="700" fill="#0F766E">自席の担当者</text>
          <text x="460" y="98" textAnchor="middle" fontSize="12" fontWeight="700" fill="#1E293B">在席中</text>
          <text x="460" y="122" textAnchor="middle" fontSize="10.5" fill="#475569">これから電話をつなぐ</text>
          <text x="280" y="182" textAnchor="middle" fontSize="11" fontWeight="600" fill="#475569">
            社外からの電話を自席の担当者へ取り次ぐ場面
          </text>
        </svg>
      );
    }

    // 5. Phone recheck with static noise (Set 3 m3-p1-c05)
    if (sid === 'phone_recheck') {
      return (
        <svg viewBox="0 0 560 205" className="w-full h-auto max-h-[215px]">
          <rect width="560" height="205" rx="10" fill="#F8FAFC" />
          <rect x="24" y="30" width="166" height="118" rx="10" fill="#EFF6FF" stroke="#3B82F6" strokeWidth="1.5" />
          <text x="107" y="62" textAnchor="middle" fontSize="11" fontWeight="700" fill="#1D4ED8">社外からの着信</text>
          <text x="107" y="92" textAnchor="middle" fontSize="12" fontWeight="700" fill="#1E293B">社名：？？商事</text>
          <text x="107" y="118" textAnchor="middle" fontSize="11.5" fill="#334155">TEL：03-XXXX-????</text>
          {/* Static noise indicator */}
          <path d="M198 90 L214 76 L226 104 L240 74 L254 104 L268 78 L280 90" fill="none" stroke="#C83E37" strokeWidth="2.5" />
          <rect x="196" y="114" width="88" height="22" rx="4" fill="#FEE2E2" />
          <text x="240" y="129" textAnchor="middle" fontSize="10" fontWeight="700" fill="#991B1B">雑音・通信不良</text>
          <rect x="292" y="30" width="244" height="118" rx="10" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.5" />
          <text x="414" y="64" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#1B365D">自社オフィス（受電担当）</text>
          <rect x="314" y="80" width="200" height="50" rx="6" fill="#FEF3C7" stroke="#F59E0B" />
          <text x="414" y="102" textAnchor="middle" fontSize="11" fontWeight="700" fill="#92400E">
            社名と電話番号を聞き取れず
          </text>
          <text x="414" y="120" textAnchor="middle" fontSize="10.5" fill="#78350F">
            もう一度丁寧に聞き返す場面
          </text>
          <text x="280" y="182" textAnchor="middle" fontSize="11" fontWeight="600" fill="#475569">
            回線状態が悪く、相手の社名・折り返し番号を確認し直す場面
          </text>
        </svg>
      );
    }

    // 6. Presentation projector trouble (Set 2 m2-p1-c04)
    if (sid === 'presentation_trouble') {
      return (
        <svg viewBox="0 0 560 205" className="w-full h-auto max-h-[215px]">
          <rect width="560" height="205" rx="10" fill="#F8FAFC" />
          <rect x="145" y="16" width="270" height="68" rx="6" fill="#1E293B" stroke="#C83E37" strokeWidth="2" />
          <text x="280" y="45" textAnchor="middle" fontSize="13" fontWeight="700" fill="#FCA5A5">
            NO SIGNAL（映像出力なし）
          </text>
          <text x="280" y="66" textAnchor="middle" fontSize="10" fill="#CBD5E1">
            プロジェクター画面が突然真っ暗になった状態
          </text>
          <circle cx="96" cy="100" r="18" fill="#1B365D" />
          <text x="96" y="104" textAnchor="middle" fontSize="9.5" fill="#fff" fontWeight="700">発表者</text>
          {[175, 227, 280, 333, 385].map((x, idx) => (
            <g key={idx}>
              <circle cx={x} cy="144" r="15" fill="#475569" />
              <text x={x} y="148" textAnchor="middle" fontSize="9.5" fill="#fff">先方</text>
            </g>
          ))}
          <text x="280" y="186" textAnchor="middle" fontSize="11" fontWeight="600" fill="#475569">
            商談プレゼン中に機材トラブルが発生した場面
          </text>
        </svg>
      );
    }

    // 7. Exhibition booth (Set 3 m3-p1-c04)
    if (sid === 'expo_booth') {
      return (
        <svg viewBox="0 0 560 215" className="w-full h-auto max-h-[225px]">
          <rect width="560" height="215" rx="10" fill="#F8FAFC" />
          {/* Booth wall */}
          <rect x="40" y="18" width="480" height="52" rx="6" fill="#1B365D" />
          <text x="280" y="49" textAnchor="middle" fontSize="13.5" fontWeight="700" fill="#FFFFFF">
            展示会 出展ブース（新製品コーナー）
          </text>
          {/* Brochure rack */}
          <rect x="210" y="88" width="140" height="56" rx="6" fill="#FEF3C7" stroke="#D97706" strokeWidth="1.5" />
          <text x="280" y="112" textAnchor="middle" fontSize="11" fontWeight="700" fill="#92400E">製品パンフレット</text>
          <text x="280" y="130" textAnchor="middle" fontSize="10" fill="#78350F">展示カウンター</text>
          {/* Visitor left */}
          <circle cx="128" cy="118" r="20" fill="#0F766E" />
          <text x="128" y="122" textAnchor="middle" fontSize="10" fontWeight="700" fill="#FFFFFF">来場者</text>
          {/* Booth staff right */}
          <circle cx="432" cy="118" r="20" fill="#C83E37" />
          <text x="432" y="122" textAnchor="middle" fontSize="10" fontWeight="700" fill="#FFFFFF">担当</text>
          {/* Caption */}
          <rect x="65" y="166" width="430" height="28" rx="6" fill="#EEF2FF" />
          <text x="280" y="184" textAnchor="middle" fontSize="11" fontWeight="700" fill="#1B365D">
            パンフレットを手に取った来場者へブース担当者が声をかける場面
          </text>
        </svg>
      );
    }

    // 8. Meeting room tea serving (Set 2 m2-p1-c01)
    if (sid === 'meeting_room_tea') {
      return (
        <svg viewBox="0 0 560 220" className="w-full h-auto max-h-[230px]">
          <rect width="560" height="220" rx="10" fill="#F8FAFC" />
          <rect x="30" y="16" width="500" height="188" rx="8" fill="#FFFFFF" stroke="#475569" strokeWidth="2" />
          <rect x="70" y="24" width="290" height="22" rx="4" fill="#FEF3C7" stroke="#D97706" />
          <text x="215" y="39" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#92400E">
            奥のソファ（上座）：取引先部長 ・ 取引先担当者
          </text>
          <rect x="95" y="60" width="240" height="36" rx="4" fill="#E2E8F0" stroke="#94A3B8" />
          <text x="215" y="82" textAnchor="middle" fontSize="11" fontWeight="700" fill="#334155">応接テーブル</text>
          <rect x="115" y="110" width="200" height="30" rx="5" fill="#F1F5F9" stroke="#94A3B8" />
          <text x="215" y="129" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#475569">
            手前（下座）：自社課長
          </text>
          {/* Staff bringing tea from door */}
          <circle cx="430" cy="116" r="18" fill="#0F766E" />
          <text x="430" y="120" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#FFFFFF">お茶</text>
          <text x="430" y="150" textAnchor="middle" fontSize="10" fontWeight="700" fill="#0F766E">入室（お盆持参）</text>
          <rect x="466" y="160" width="56" height="32" rx="4" fill="#FEE2E2" stroke="#DC2626" />
          <text x="494" y="180" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#991B1B">入口</text>
          <text x="215" y="184" textAnchor="middle" fontSize="10.5" fontWeight="600" fill="#64748B">
            来客2名と自社課長にお茶をお出しする場面
          </text>
        </svg>
      );
    }

    // 9. Meeting late entrance (Set 3 m3-p1-c03)
    if (sid === 'meeting_late_enter') {
      return (
        <svg viewBox="0 0 560 220" className="w-full h-auto max-h-[230px]">
          <rect width="560" height="220" rx="10" fill="#F8FAFC" />
          <rect x="30" y="16" width="500" height="188" rx="8" fill="#FFFFFF" stroke="#475569" strokeWidth="2" />
          {/* Clock showing 5 min late */}
          <rect x="396" y="28" width="118" height="34" rx="6" fill="#FEE2E2" stroke="#DC2626" />
          <text x="455" y="49" textAnchor="middle" fontSize="11" fontWeight="700" fill="#991B1B">開始5分経過</text>
          {/* Ongoing meeting table */}
          <rect x="85" y="72" width="250" height="60" rx="6" fill="#E2E8F0" stroke="#64748B" />
          <text x="210" y="106" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#334155">社内定例会議（進行中）</text>
          {[125, 210, 295].map((x) => (
            <circle key={`t-${x}`} cx={x} cy="52" r="12" fill="#475569" />
          ))}
          {[145, 275].map((x) => (
            <circle key={`b-${x}`} cx={x} cy="152" r="12" fill="#475569" />
          ))}
          {/* Late staff entering door */}
          <circle cx="430" cy="148" r="18" fill="#1B365D" />
          <text x="430" y="152" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#FFFFFF">遅刻</text>
          <rect x="466" y="158" width="56" height="34" rx="4" fill="#FEF3C7" stroke="#D97706" />
          <text x="494" y="179" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#92400E">入口</text>
          <text x="210" y="190" textAnchor="middle" fontSize="10.5" fontWeight="600" fill="#475569">
            他案件の長引きで5分遅れて入室する場面
          </text>
        </svg>
      );
    }

    // 10. Restaurant closing (Set 2 m2-p1-c05)
    if (sid === 'restaurant_closing') {
      return (
        <svg viewBox="0 0 560 220" className="w-full h-auto max-h-[230px]">
          <rect width="560" height="220" rx="10" fill="#F8FAFC" />
          <rect x="30" y="16" width="500" height="188" rx="8" fill="#FFFFFF" stroke="#475569" strokeWidth="2" />
          <rect x="380" y="28" width="134" height="32" rx="6" fill="#FEF3C7" stroke="#D97706" />
          <text x="447" y="48" textAnchor="middle" fontSize="11" fontWeight="700" fill="#92400E">予定時刻・終了間際</text>
          <rect x="85" y="42" width="230" height="30" rx="6" fill="#F0FDFA" stroke="#0F766E" />
          <text x="200" y="61" textAnchor="middle" fontSize="11" fontWeight="700" fill="#0F766E">取引先ご一行（上座）</text>
          <rect x="85" y="84" width="230" height="36" rx="4" fill="#E2E8F0" stroke="#94A3B8" />
          <text x="200" y="106" textAnchor="middle" fontSize="11" fontWeight="700" fill="#334155">会食テーブル（食事終了）</text>
          <rect x="85" y="132" width="230" height="30" rx="6" fill="#EEF2FF" stroke="#1B365D" />
          <text x="200" y="151" textAnchor="middle" fontSize="11" fontWeight="700" fill="#1B365D">自社ホスト側（下座）</text>
          <text x="280" y="190" textAnchor="middle" fontSize="11" fontWeight="600" fill="#475569">
            接待会食が終了間際になり、ホスト側からお開きを切り出す場面
          </text>
        </svg>
      );
    }

    switch (data.visualType) {
      case 'reception_card':
        return (
          <svg viewBox="0 0 560 220" className="w-full h-auto max-h-[230px]">
            <defs>
              <marker id="mv-card-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#C83E37" />
              </marker>
            </defs>
            <rect width="560" height="220" rx="10" fill="#F8FAFC" />
            <rect x="20" y="16" width="520" height="188" rx="8" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="1.5" />
            <line x1="280" y1="30" x2="280" y2="152" stroke="#CBD5E1" strokeDasharray="4,4" />
            {/* Left Person (Visitor Sato) */}
            <circle cx="145" cy="68" r="22" fill="#1B365D" />
            <path d="M110 148 C110 106 180 106 180 148" fill="#1B365D" opacity="0.9" />
            {/* Card held with both hands slightly lower */}
            <rect x="198" y="104" width="46" height="26" rx="3" fill="#FEF3C7" stroke="#D97706" strokeWidth="1.8" />
            <line x1="205" y1="113" x2="236" y2="113" stroke="#B45309" strokeWidth="1.5" />
            <line x1="205" y1="121" x2="229" y2="121" stroke="#D97706" strokeWidth="1.2" />
            <path d="M250 116 L294 104" stroke="#C83E37" strokeWidth="2.2" markerEnd="url(#mv-card-arrow)" />
            {/* Right Person (Client Tanaka) */}
            <circle cx="415" cy="68" r="22" fill="#0F766E" />
            <path d="M380 148 C380 106 450 106 450 148" fill="#0F766E" opacity="0.9" />
            <rect x="312" y="92" width="46" height="26" rx="3" fill="#E0F2FE" stroke="#0284C7" strokeWidth="1.8" />
            {/* Labels safely inside border */}
            <rect x="42" y="162" width="212" height="28" rx="5" fill="#EEF2FF" />
            <text x="148" y="180" textAnchor="middle" fontSize="11" fontWeight="700" fill="#1B365D">
              訪問側：佐藤（ABC商事）
            </text>
            <rect x="306" y="162" width="212" height="28" rx="5" fill="#F0FDFA" />
            <text x="412" y="180" textAnchor="middle" fontSize="11" fontWeight="700" fill="#0F766E">
              訪問先：田中課長（取引先）
            </text>
          </svg>
        );

      case 'elevator_escort':
        return (
          <svg viewBox="0 0 560 228" className="w-full h-auto max-h-[238px]">
            <rect width="560" height="228" rx="10" fill="#F8FAFC" />
            {/* Elevator Box */}
            <rect x="135" y="16" width="290" height="156" rx="8" fill="#FFFFFF" stroke="#475569" strokeWidth="2.5" />
            <rect x="148" y="28" width="264" height="82" rx="4" fill="#F1F5F9" />
            <text x="280" y="47" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#64748B">
              エレベーター奥（上座）
            </text>
            {/* Guests inside */}
            <circle cx="242" cy="80" r="16" fill="#0F766E" />
            <text x="242" y="84" textAnchor="middle" fontSize="10.5" fill="#fff" fontWeight="700">客1</text>
            <circle cx="318" cy="80" r="16" fill="#0F766E" />
            <text x="318" y="84" textAnchor="middle" fontSize="10.5" fill="#fff" fontWeight="700">客2</text>
            {/* Control panel & Host cleanly positioned inside box */}
            <rect x="154" y="120" width="26" height="42" rx="4" fill="#CBD5E1" stroke="#475569" strokeWidth="1.2" />
            <circle cx="167" cy="133" r="4.5" fill="#C83E37" />
            <text x="167" y="155" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#1E293B">開</text>
            <circle cx="212" cy="141" r="16" fill="#1B365D" />
            <text x="212" y="145" textAnchor="middle" fontSize="10" fill="#fff" fontWeight="700">案内</text>
            {/* Door indicator on bottom right inside box */}
            <rect x="260" y="128" width="140" height="26" rx="4" fill="#F8FAFC" stroke="#CBD5E1" strokeDasharray="3,2" />
            <text x="330" y="145" textAnchor="middle" fontSize="10" fontWeight="600" fill="#64748B">
              出入口ドア側
            </text>
            {/* Caption pill cleanly BELOW the elevator box (zero overlap!) */}
            <rect x="75" y="186" width="410" height="28" rx="6" fill="#EEF2FF" />
            <text x="280" y="204" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#1B365D">
              案内役が操作盤の前で「開」ボタンを押して待機している場面
            </text>
          </svg>
        );

      case 'phone_call':
        return (
          <svg viewBox="0 0 560 200" className="w-full h-auto max-h-[210px]">
            <rect width="560" height="200" rx="10" fill="#F8FAFC" />
            <rect x="24" y="34" width="176" height="132" rx="10" fill="#EFF6FF" stroke="#3B82F6" strokeWidth="1.5" />
            <text x="112" y="66" textAnchor="middle" fontSize="11" fontWeight="700" fill="#1D4ED8">社外からの着信</text>
            <text x="112" y="98" textAnchor="middle" fontSize="13" fontWeight="700" fill="#1E293B">ヤマト電機</text>
            <text x="112" y="124" textAnchor="middle" fontSize="12" fill="#334155">高橋 様</text>
            <path d="M208 100 L268 100" stroke="#1B365D" strokeWidth="2.5" strokeDasharray="5,4" />
            <rect x="276" y="34" width="260" height="132" rx="10" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.5" />
            <text x="406" y="64" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#1B365D">自社オフィス（受電中）</text>
            <rect x="298" y="80" width="216" height="66" rx="6" fill="#FEF2F2" stroke="#FCA5A5" />
            <text x="406" y="106" textAnchor="middle" fontSize="12.5" fontWeight="700" fill="#991B1B">
              鈴木課長：外出中
            </text>
            <text x="406" y="130" textAnchor="middle" fontSize="11" fill="#7F1D1D">
              帰社予定：15:00ごろ
            </text>
          </svg>
        );

      case 'meeting_room':
      case 'restaurant_seating':
        return (
          <svg viewBox="0 0 560 224" className="w-full h-auto max-h-[234px]">
            <rect width="560" height="224" rx="10" fill="#F8FAFC" />
            <rect x="32" y="16" width="496" height="192" rx="8" fill="#FFFFFF" stroke="#475569" strokeWidth="2" />
            {/* Top Kamiza wall */}
            <rect x="86" y="26" width="268" height="20" rx="3" fill="#DBEAFE" />
            <text x="220" y="40" textAnchor="middle" fontSize="10" fontWeight="700" fill="#1E40AF">
              {data.visualType === 'restaurant_seating' ? '床の間（最上座の目印）' : '窓側・入口から最も遠い奥側'}
            </text>
            {/* Sofa / Kamiza seat */}
            <rect x="115" y="56" width="210" height="30" rx="6" fill="#FEF3C7" stroke="#D97706" strokeWidth="1.8" />
            <text x="220" y="75" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#92400E">
              奥の席（上座）
            </text>
            {/* Table */}
            <rect x="115" y="98" width="210" height="34" rx="4" fill="#E2E8F0" stroke="#94A3B8" />
            <text x="220" y="119" textAnchor="middle" fontSize="11" fontWeight="600" fill="#475569">テーブル</text>
            {/* Shimoza */}
            <rect x="122" y="144" width="88" height="28" rx="5" fill="#F1F5F9" stroke="#94A3B8" />
            <rect x="230" y="144" width="88" height="28" rx="5" fill="#F1F5F9" stroke="#94A3B8" />
            <text x="220" y="192" textAnchor="middle" fontSize="10.5" fontWeight="600" fill="#64748B">
              手前（下座・ホスト側）
            </text>
            {/* Door */}
            <rect x="454" y="152" width="64" height="40" rx="4" fill="#FEE2E2" stroke="#DC2626" strokeWidth="1.5" />
            <text x="486" y="176" textAnchor="middle" fontSize="11" fontWeight="700" fill="#991B1B">入口</text>
          </svg>
        );

      case 'factory_tour':
        return (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-4 bg-slate-50 rounded-lg border border-slate-200">
            {[
              { badge: '必須', title: 'ヘルメット着用', desc: '工場エリア内は常時着用', tone: 'bg-amber-100 text-amber-900 border-amber-300' },
              { badge: '安全', title: '黄色通路内歩行', desc: 'ライン内側への立入禁止', tone: 'bg-sky-100 text-sky-900 border-sky-300' },
              { badge: '厳禁', title: '写真・動画撮影不可', desc: '機密保持のため撮影禁止', tone: 'bg-red-100 text-red-900 border-red-300' },
            ].map((item, idx) => (
              <div key={idx} className={`rounded-lg border p-3 text-center ${item.tone}`}>
                <span className="inline-block rounded bg-white/80 px-2 py-0.5 text-[10px] font-bold mb-1">
                  {item.badge}
                </span>
                <div className="text-xs font-bold">{item.title}</div>
                <div className="mt-1 text-[10.5px] opacity-85">{item.desc}</div>
              </div>
            ))}
          </div>
        );

      case 'presentation':
        return (
          <svg viewBox="0 0 560 205" className="w-full h-auto max-h-[215px]">
            <rect width="560" height="205" rx="10" fill="#F8FAFC" />
            <rect x="140" y="16" width="280" height="62" rx="6" fill="#1B365D" />
            <text x="280" y="43" textAnchor="middle" fontSize="12.5" fontWeight="700" fill="#FFFFFF">
              新システム導入のご提案
            </text>
            <text x="280" y="63" textAnchor="middle" fontSize="10.5" fill="#BAE6FD">
              ― ご清聴ありがとうございました ―
            </text>
            <circle cx="96" cy="96" r="18" fill="#C83E37" />
            <text x="96" y="100" textAnchor="middle" fontSize="10" fill="#fff" fontWeight="700">発表</text>
            {[172, 226, 280, 334, 388].map((x, idx) => (
              <g key={idx}>
                <circle cx={x} cy="142" r="15" fill="#475569" />
                <text x={x} y="146" textAnchor="middle" fontSize="9.5" fill="#fff">役員</text>
              </g>
            ))}
            <text x="280" y="186" textAnchor="middle" fontSize="11" fontWeight="600" fill="#475569">
              説明終了直後・これから質疑応答へ移行する場面
            </text>
          </svg>
        );

      case 'seating_chart': {
        const isRestaurant = sid === 'seating_chart_m2';
        return (
          <svg viewBox="0 0 640 248" className="w-full h-auto max-h-[260px]">
            <rect width="640" height="248" rx="10" fill="#F8FAFC" />
            <rect x="18" y="14" width="604" height="220" rx="8" fill="#FFFFFF" stroke="#475569" strokeWidth="2" />
            <rect x="44" y="22" width="448" height="22" rx="4" fill="#E0F2FE" />
            <text x="268" y="37" textAnchor="middle" fontSize="11" fontWeight="700" fill="#0369A1">
              {isRestaurant
                ? '窓側（上座側） ／ 入口は右下（F席すぐ横）'
                : '窓側（上座側） ／ モニターは正面（下側壁面）'}
            </text>
            {/* Top row A B C — spacious 2-line stacked labels */}
            {[
              { id: 'A席', sub: '奥・窓側', x: 44 },
              { id: 'B席', sub: '中央・窓側', x: 198 },
              { id: 'C席', sub: '入口側・窓', x: 352 },
            ].map((seat) => (
              <g key={seat.id}>
                <rect x={seat.x} y="54" width="140" height="44" rx="6" fill="#EEF2FF" stroke="#1B365D" strokeWidth="1.6" />
                <text x={seat.x + 70} y="73" textAnchor="middle" fontSize="12.5" fontWeight="700" fill="#1B365D">
                  {seat.id}
                </text>
                <text x={seat.x + 70} y="90" textAnchor="middle" fontSize="10" fontWeight="600" fill="#475569">
                  （{seat.sub}）
                </text>
              </g>
            ))}
            {/* Table */}
            <rect x="44" y="110" width="448" height="38" rx="5" fill="#CBD5E1" stroke="#64748B" />
            <text x="268" y="133" textAnchor="middle" fontSize="12" fontWeight="700" fill="#334155">
              {isRestaurant ? '会食テーブル' : '会議テーブル'}
            </text>
            {/* Bottom row D E F */}
            {[
              { id: 'D席', sub: '奥・壁側', x: 44 },
              { id: 'E席', sub: '中央・壁側', x: 198 },
              { id: 'F席', sub: '入口すぐ横', x: 352 },
            ].map((seat) => (
              <g key={seat.id}>
                <rect x={seat.x} y="160" width="140" height="44" rx="6" fill="#F8FAFC" stroke="#64748B" strokeWidth="1.5" />
                <text x={seat.x + 70} y="179" textAnchor="middle" fontSize="12.5" fontWeight="700" fill="#334155">
                  {seat.id}
                </text>
                <text x={seat.x + 70} y="196" textAnchor="middle" fontSize="10" fontWeight="600" fill="#64748B">
                  （{seat.sub}）
                </text>
              </g>
            ))}
            {/* Door cleanly separated on right */}
            <rect x="520" y="162" width="82" height="50" rx="5" fill="#FEE2E2" stroke="#DC2626" strokeWidth="1.6" />
            <text x="561" y="191" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#991B1B">
              入口ドア
            </text>
          </svg>
        );
      }

      case 'office_floorplan':
        return (
          <svg viewBox="0 0 640 248" className="w-full h-auto max-h-[260px]">
            <rect width="640" height="248" rx="10" fill="#F8FAFC" />
            <rect x="18" y="14" width="604" height="220" rx="8" fill="#FFFFFF" stroke="#334155" strokeWidth="2" />
            {/* Top 3 Rooms — generous 184px width each */}
            <rect x="32" y="28" width="184" height="78" rx="6" fill="#FEF3C7" stroke="#D97706" strokeWidth="1.5" />
            <text x="124" y="60" textAnchor="middle" fontSize="12.5" fontWeight="700" fill="#92400E">② 大会議室</text>
            <text x="124" y="84" textAnchor="middle" fontSize="10.5" fill="#78350F">（定員30名・EV左手前）</text>

            <rect x="228" y="28" width="184" height="78" rx="6" fill="#EEF2FF" stroke="#1B365D" strokeWidth="1.5" />
            <text x="320" y="60" textAnchor="middle" fontSize="12.5" fontWeight="700" fill="#1B365D">① 応接室A（個室）</text>
            <text x="320" y="84" textAnchor="middle" fontSize="10.5" fill="#334155">（受付正面奥・機密対応）</text>

            <rect x="424" y="28" width="184" height="78" rx="6" fill="#ECFDF5" stroke="#059669" strokeWidth="1.5" />
            <text x="516" y="60" textAnchor="middle" fontSize="12.5" fontWeight="700" fill="#065F46">③ セミナールーム</text>
            <text x="516" y="84" textAnchor="middle" fontSize="10.5" fill="#047857">（定員80名・EV右手奥）</text>

            {/* Corridor */}
            <text x="320" y="131" textAnchor="middle" fontSize="10.5" fontWeight="600" fill="#64748B">
              ───────── メイン廊下 ─────────
            </text>

            {/* Bottom: EV + Reception + Booth — generous 184px width each */}
            <rect x="32" y="150" width="184" height="66" rx="6" fill="#E2E8F0" stroke="#64748B" strokeWidth="1.5" />
            <text x="124" y="187" textAnchor="middle" fontSize="12" fontWeight="700" fill="#1E293B">
              エレベーターホール
            </text>

            <rect x="228" y="150" width="184" height="66" rx="6" fill="#1B365D" />
            <text x="320" y="187" textAnchor="middle" fontSize="12.5" fontWeight="700" fill="#FFFFFF">
              総合受付
            </text>

            <rect x="424" y="150" width="184" height="66" rx="6" fill="#F0F9FF" stroke="#0284C7" strokeDasharray="4,2" strokeWidth="1.5" />
            <text x="516" y="177" textAnchor="middle" fontSize="12" fontWeight="700" fill="#0369A1">④ 商談ブース</text>
            <text x="516" y="198" textAnchor="middle" fontSize="10" fill="#0369A1">（ガラス張り・受付右横）</text>
          </svg>
        );

      case 'org_chart': {
        const divisions = (data.diagramData?.divisions as { name: string; depts: string[] }[]) ?? [];
        return (
          <div className="p-4 bg-slate-50 rounded-lg border border-slate-200 space-y-4">
            <div className="mx-auto w-44 rounded-lg bg-[#1B365D] py-2 text-center text-xs font-bold text-white shadow-sm">
              代表取締役社長
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {divisions.map((div, idx) => (
                <div key={idx} className="rounded-lg border border-slate-300 bg-white p-3 shadow-xs">
                  <div className="mb-2 rounded bg-slate-800 py-1.5 text-center text-xs font-bold text-white">
                    {div.name}
                  </div>
                  <div className="space-y-1.5">
                    {div.depts.map((d, dIdx) => (
                      <div
                        key={dIdx}
                        className="rounded border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-800"
                      >
                        {d}
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        );
      }

      case 'project_timeline':
        return (
          <div className="p-4 bg-white rounded-lg border border-slate-200 space-y-3">
            <div className="grid grid-cols-8 text-[10px] font-bold text-slate-500 text-center border-b border-slate-200 pb-1.5">
              <div className="col-span-2 text-left">工程</div>
              <div>5月前</div>
              <div>5月後</div>
              <div>6月前</div>
              <div>6月後</div>
              <div>7月前</div>
              <div>7月後〜8/1</div>
            </div>
            {[
              { name: '① 仕様確定', start: 0, span: 1, color: 'bg-slate-600' },
              { name: '② 試作・検証', start: 1, span: 2, color: 'bg-amber-600' },
              { name: '③ 量産準備', start: 3, span: 2, color: 'bg-[#1B365D]' },
              { name: '④ 販売開始 (8/1)', start: 5, span: 1, color: 'bg-[#C83E37]' },
            ].map((row, idx) => (
              <div key={idx} className="grid grid-cols-8 items-center text-xs gap-1">
                <div className="col-span-2 font-semibold text-slate-800">{row.name}</div>
                {Array.from({ length: 6 }).map((_, cIdx) => {
                  const active = cIdx >= row.start && cIdx < row.start + row.span;
                  return (
                    <div key={cIdx} className="h-6 rounded bg-slate-100 p-0.5">
                      {active && <div className={`h-full w-full rounded ${row.color}`} />}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        );

      case 'delivery_warehouse': {
        const bays = (data.diagramData?.bays as { bay: string; type: string }[]) ?? [];
        return (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 bg-slate-50 rounded-lg border border-slate-200">
            {bays.map((b, idx) => (
              <div key={idx} className="rounded-lg border border-slate-300 bg-white p-3 shadow-xs">
                <div className="flex items-center justify-between">
                  <span className="rounded bg-[#1B365D] px-2 py-0.5 text-xs font-bold text-white">
                    {b.bay}
                  </span>
                  <Building2 className="h-4 w-4 text-slate-400" />
                </div>
                <div className="mt-2 text-xs font-semibold text-slate-800">{b.type}</div>
              </div>
            ))}
          </div>
        );
      }

      case 'product_comparison': {
        const plans =
          (data.diagramData?.plans as { name: string; users: string; sso: string; support: string }[]) ?? [];
        return (
          <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-100 text-slate-700 border-b border-slate-200">
                  <th className="px-3 py-2 font-bold">プラン名</th>
                  <th className="px-3 py-2 font-bold">利用人数</th>
                  <th className="px-3 py-2 font-bold">SSO連携</th>
                  <th className="px-3 py-2 font-bold">サポート体制</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {plans.map((p, idx) => (
                  <tr key={idx}>
                    <td className="px-3 py-2 font-bold text-[#1B365D]">{p.name}</td>
                    <td className="px-3 py-2">{p.users}</td>
                    <td className="px-3 py-2 font-bold">{p.sso}</td>
                    <td className="px-3 py-2">{p.support}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
      }

      case 'conference_schedule': {
        const slots =
          (data.diagramData?.slots as { time: string; trackA: string; trackB: string }[]) ?? [];
        return (
          <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-[#1B365D] text-white">
                  <th className="px-3 py-2 font-bold flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5" /> 時間帯
                  </th>
                  <th className="px-3 py-2 font-bold">会場A（トラックA）</th>
                  <th className="px-3 py-2 font-bold">会場B（トラックB）</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {slots.map((s, idx) => (
                  <tr key={idx} className={idx % 2 === 0 ? 'bg-white' : 'bg-slate-50'}>
                    <td className="px-3 py-2.5 font-mono font-bold text-slate-700 whitespace-nowrap">
                      {s.time}
                    </td>
                    <td className="px-3 py-2.5 font-medium text-slate-800">{s.trackA}</td>
                    <td className="px-3 py-2.5 font-medium text-slate-800">{s.trackB}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
      }

      default:
        return null;
    }
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-white overflow-hidden shadow-sm">
      <div className="flex items-center justify-between border-b border-slate-200 bg-slate-100/90 px-4 py-2">
        <div className="flex items-center gap-2 text-xs font-bold text-[#1B365D]">
          <Layers className="h-4 w-4" />
          <span>{data.captionJa}</span>
        </div>
        <span className="rounded-full bg-[#1B365D]/10 px-2.5 py-0.5 text-[10.5px] font-semibold text-[#1B365D]">
          {data.settingLabel}
        </span>
      </div>
      <div className="p-3.5">{renderDiagram()}</div>
    </div>
  );
};

export const MaterialViewer: React.FC<MaterialViewerProps> = ({ material }) => {
  switch (material.type) {
    case 'table':
      return <TableView data={material} />;
    case 'chart':
      return <ChartView data={material} />;
    case 'email':
      return <EmailView data={material} />;
    case 'document':
      return <DocumentView data={material} />;
    case 'scene':
      return <SceneView data={material} />;
    default:
      return null;
  }
};
