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
    switch (data.visualType) {
      case 'reception_card':
        return (
          <svg viewBox="0 0 520 200" className="w-full h-auto max-h-[210px]">
            <rect width="520" height="200" rx="10" fill="#F8FAFC" />
            {/* Office backdrop */}
            <rect x="20" y="20" width="480" height="160" rx="8" fill="#FFFFFF" stroke="#E2E8F0" />
            <line x1="260" y1="35" x2="260" y2="165" stroke="#CBD5E1" strokeDasharray="4,4" />
            {/* Left Person (Visitor Sato) */}
            <circle cx="145" cy="72" r="22" fill="#1B365D" />
            <path d="M110 155 C110 112 180 112 180 155" fill="#1B365D" opacity="0.9" />
            {/* Card held with both hands slightly lower */}
            <rect x="195" y="106" width="42" height="24" rx="2" fill="#FEF3C7" stroke="#D97706" strokeWidth="1.8" />
            <line x1="201" y1="114" x2="229" y2="114" stroke="#B45309" strokeWidth="1.5" />
            <line x1="201" y1="121" x2="222" y2="121" stroke="#D97706" strokeWidth="1.2" />
            <path d="M240 118 L272 108" stroke="#C83E37" strokeWidth="2" markerEnd="url(#arrow)" />
            {/* Right Person (Client Tanaka) */}
            <circle cx="375" cy="70" r="22" fill="#0F766E" />
            <path d="M340 155 C340 112 410 112 410 155" fill="#0F766E" opacity="0.9" />
            <rect x="285" y="96" width="42" height="24" rx="2" fill="#E0F2FE" stroke="#0284C7" strokeWidth="1.8" />
            {/* Labels */}
            <rect x="45" y="158" width="195" height="24" rx="4" fill="#EEF2FF" />
            <text x="142" y="174" textAnchor="middle" fontSize="11" fontWeight="700" fill="#1B365D">
              訪問側：佐藤（ABC商事）
            </text>
            <rect x="285" y="158" width="190" height="24" rx="4" fill="#F0FDFA" />
            <text x="380" y="174" textAnchor="middle" fontSize="11" fontWeight="700" fill="#0F766E">
              訪問先：田中課長（取引先）
            </text>
          </svg>
        );

      case 'elevator_escort':
        return (
          <svg viewBox="0 0 520 200" className="w-full h-auto max-h-[210px]">
            <rect width="520" height="200" rx="10" fill="#F8FAFC" />
            {/* Elevator Box */}
            <rect x="130" y="22" width="260" height="156" rx="6" fill="#FFFFFF" stroke="#475569" strokeWidth="2.5" />
            <rect x="140" y="32" width="240" height="90" fill="#F1F5F9" />
            <text x="260" y="50" textAnchor="middle" fontSize="10" fontWeight="700" fill="#64748B">
              エレベーター奥（上座）
            </text>
            {/* Guests inside/entering */}
            <circle cx="235" cy="84" r="15" fill="#0F766E" />
            <text x="235" y="88" textAnchor="middle" fontSize="10" fill="#fff" fontWeight="700">客1</text>
            <circle cx="290" cy="84" r="15" fill="#0F766E" />
            <text x="290" y="88" textAnchor="middle" fontSize="10" fill="#fff" fontWeight="700">客2</text>
            {/* Control panel & Host */}
            <rect x="144" y="128" width="22" height="38" rx="3" fill="#CBD5E1" stroke="#475569" />
            <circle cx="155" cy="140" r="4" fill="#C83E37" />
            <text x="155" y="160" textAnchor="middle" fontSize="8" fontWeight="700" fill="#1E293B">開</text>
            <circle cx="195" cy="145" r="15" fill="#1B365D" />
            <text x="195" y="149" textAnchor="middle" fontSize="9.5" fill="#fff" fontWeight="700">案内</text>
            <text x="300" y="150" textAnchor="middle" fontSize="11" fontWeight="700" fill="#1B365D">
              案内役が先に乗り「開」ボタンを押して待機
            </text>
          </svg>
        );

      case 'phone_call':
        return (
          <svg viewBox="0 0 520 190" className="w-full h-auto max-h-[200px]">
            <rect width="520" height="190" rx="10" fill="#F8FAFC" />
            <rect x="24" y="34" width="160" height="120" rx="10" fill="#EFF6FF" stroke="#3B82F6" strokeWidth="1.5" />
            <text x="104" y="64" textAnchor="middle" fontSize="11" fontWeight="700" fill="#1D4ED8">社外からの着信</text>
            <text x="104" y="92" textAnchor="middle" fontSize="13" fontWeight="700" fill="#1E293B">ヤマト電機</text>
            <text x="104" y="114" textAnchor="middle" fontSize="12" fill="#334155">高橋 様</text>
            <path d="M192 94 L250 94" stroke="#1B365D" strokeWidth="2.5" strokeDasharray="5,4" />
            <rect x="256" y="34" width="240" height="120" rx="10" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.5" />
            <text x="376" y="62" textAnchor="middle" fontSize="11" fontWeight="700" fill="#1B365D">自社オフィス（受電中）</text>
            <rect x="276" y="76" width="200" height="62" rx="6" fill="#FEF2F2" stroke="#FCA5A5" />
            <text x="376" y="100" textAnchor="middle" fontSize="12" fontWeight="700" fill="#991B1B">
              鈴木課長：外出中
            </text>
            <text x="376" y="122" textAnchor="middle" fontSize="11" fill="#7F1D1D">
              帰社予定：15:00ごろ
            </text>
          </svg>
        );

      case 'meeting_room':
      case 'restaurant_seating':
        return (
          <svg viewBox="0 0 520 200" className="w-full h-auto max-h-[210px]">
            <rect width="520" height="200" rx="10" fill="#F8FAFC" />
            <rect x="40" y="20" width="440" height="160" rx="8" fill="#FFFFFF" stroke="#475569" strokeWidth="2" />
            {/* Top Kamiza wall */}
            <rect x="90" y="26" width="240" height="14" rx="2" fill="#DBEAFE" />
            <text x="210" y="36" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#1E40AF">
              {data.visualType === 'restaurant_seating' ? '床の間（最上座の目印）' : '窓側・入口から最も遠い奥側'}
            </text>
            {/* Sofa / Kamiza seat */}
            <rect x="115" y="48" width="190" height="28" rx="6" fill="#FEF3C7" stroke="#D97706" strokeWidth="1.8" />
            <text x="210" y="66" textAnchor="middle" fontSize="11" fontWeight="700" fill="#92400E">
              奥の席（上座）
            </text>
            {/* Table */}
            <rect x="115" y="88" width="190" height="32" rx="4" fill="#E2E8F0" stroke="#94A3B8" />
            <text x="210" y="108" textAnchor="middle" fontSize="10.5" fill="#475569">テーブル</text>
            {/* Shimoza */}
            <rect x="125" y="132" width="75" height="26" rx="5" fill="#F1F5F9" stroke="#94A3B8" />
            <rect x="220" y="132" width="75" height="26" rx="5" fill="#F1F5F9" stroke="#94A3B8" />
            <text x="210" y="172" textAnchor="middle" fontSize="10" fill="#64748B">手前（下座・ホスト側）</text>
            {/* Door */}
            <rect x="425" y="138" width="55" height="34" rx="3" fill="#FEE2E2" stroke="#DC2626" />
            <text x="452" y="159" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#991B1B">入口</text>
          </svg>
        );

      case 'factory_tour':
        return (
          <div className="grid grid-cols-3 gap-3 p-4 bg-slate-50 rounded-lg border border-slate-200">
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
          <svg viewBox="0 0 520 185" className="w-full h-auto max-h-[195px]">
            <rect width="520" height="185" rx="10" fill="#F8FAFC" />
            <rect x="130" y="16" width="260" height="58" rx="4" fill="#1B365D" />
            <text x="260" y="42" textAnchor="middle" fontSize="12" fontWeight="700" fill="#FFFFFF">
              新システム導入のご提案
            </text>
            <text x="260" y="60" textAnchor="middle" fontSize="10" fill="#BAE6FD">
              ― ご清聴ありがとうございました ―
            </text>
            <circle cx="96" cy="86" r="16" fill="#C83E37" />
            <text x="96" y="90" textAnchor="middle" fontSize="9.5" fill="#fff" fontWeight="700">発表</text>
            {[160, 210, 260, 310, 360].map((x, idx) => (
              <g key={idx}>
                <circle cx={x} cy="136" r="14" fill="#475569" />
                <text x={x} y="140" textAnchor="middle" fontSize="9" fill="#fff">役員</text>
              </g>
            ))}
            <text x="260" y="172" textAnchor="middle" fontSize="11" fontWeight="600" fill="#475569">
              説明終了直後・これから質疑応答へ移行する場面
            </text>
          </svg>
        );

      case 'seating_chart':
        return (
          <svg viewBox="0 0 540 220" className="w-full h-auto max-h-[230px]">
            <rect width="540" height="220" rx="10" fill="#F8FAFC" />
            <rect x="20" y="14" width="500" height="192" rx="8" fill="#FFFFFF" stroke="#475569" strokeWidth="2" />
            <rect x="55" y="20" width="350" height="18" rx="3" fill="#E0F2FE" />
            <text x="230" y="33" textAnchor="middle" fontSize="10" fontWeight="700" fill="#0369A1">
              窓側（上座側） ／ モニターは正面（下側壁面）
            </text>
            {/* Top row A B C */}
            {[
              { id: 'A', label: 'A席（奥・窓側）', x: 65 },
              { id: 'B', label: 'B席（中央・窓側）', x: 185 },
              { id: 'C', label: 'C席（入口側・窓）', x: 305 },
            ].map((seat) => (
              <g key={seat.id}>
                <rect x={seat.x} y="48" width="105" height="34" rx="6" fill="#EEF2FF" stroke="#1B365D" strokeWidth="1.6" />
                <text x={seat.x + 52} y="69" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#1B365D">
                  {seat.label}
                </text>
              </g>
            ))}
            {/* Conference Table */}
            <rect x="60" y="92" width="355" height="36" rx="5" fill="#CBD5E1" stroke="#64748B" />
            <text x="238" y="114" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#334155">
              会議テーブル
            </text>
            {/* Bottom row D E F */}
            {[
              { id: 'D', label: 'D席（奥・壁側）', x: 65 },
              { id: 'E', label: 'E席（中央・壁側）', x: 185 },
              { id: 'F', label: 'F席（入口すぐ横）', x: 305 },
            ].map((seat) => (
              <g key={seat.id}>
                <rect x={seat.x} y="138" width="105" height="34" rx="6" fill="#F8FAFC" stroke="#64748B" strokeWidth="1.5" />
                <text x={seat.x + 52} y="159" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#334155">
                  {seat.label}
                </text>
              </g>
            ))}
            {/* Door */}
            <rect x="445" y="148" width="62" height="44" rx="4" fill="#FEE2E2" stroke="#DC2626" strokeWidth="1.5" />
            <text x="476" y="174" textAnchor="middle" fontSize="11" fontWeight="700" fill="#991B1B">
              入口ドア
            </text>
          </svg>
        );

      case 'office_floorplan':
        return (
          <svg viewBox="0 0 540 220" className="w-full h-auto max-h-[230px]">
            <rect width="540" height="220" rx="10" fill="#F8FAFC" />
            <rect x="20" y="16" width="500" height="188" rx="8" fill="#FFFFFF" stroke="#334155" strokeWidth="2" />
            {/* Rooms */}
            <rect x="34" y="28" width="145" height="72" rx="6" fill="#FEF3C7" stroke="#D97706" strokeWidth="1.5" />
            <text x="106" y="58" textAnchor="middle" fontSize="12" fontWeight="700" fill="#92400E">② 大会議室</text>
            <text x="106" y="78" textAnchor="middle" fontSize="10" fill="#78350F">（定員30名・EV左手前）</text>

            <rect x="195" y="28" width="150" height="72" rx="6" fill="#EEF2FF" stroke="#1B365D" strokeWidth="1.5" />
            <text x="270" y="58" textAnchor="middle" fontSize="12" fontWeight="700" fill="#1B365D">① 応接室A（個室）</text>
            <text x="270" y="78" textAnchor="middle" fontSize="10" fill="#334155">（受付正面奥・機密対応）</text>

            <rect x="360" y="28" width="146" height="72" rx="6" fill="#ECFDF5" stroke="#059669" strokeWidth="1.5" />
            <text x="433" y="58" textAnchor="middle" fontSize="12" fontWeight="700" fill="#065F46">③ セミナールーム</text>
            <text x="433" y="78" textAnchor="middle" fontSize="10" fill="#047857">（定員80名・EV右手奥）</text>

            {/* Corridor */}
            <text x="270" y="122" textAnchor="middle" fontSize="10" fill="#64748B">─── メイン廊下 ───</text>

            {/* Bottom: EV + Reception + Booth */}
            <rect x="44" y="138" width="120" height="52" rx="6" fill="#E2E8F0" stroke="#64748B" />
            <text x="104" y="168" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#1E293B">エレベーターホール</text>

            <rect x="195" y="138" width="150" height="52" rx="6" fill="#1B365D" />
            <text x="270" y="168" textAnchor="middle" fontSize="12" fontWeight="700" fill="#FFFFFF">総合受付</text>

            <rect x="360" y="138" width="146" height="52" rx="6" fill="#F0F9FF" stroke="#0284C7" strokeDasharray="4,2" />
            <text x="433" y="162" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#0369A1">④ 商談ブース</text>
            <text x="433" y="179" textAnchor="middle" fontSize="9.5" fill="#0369A1">（ガラス張り・受付右横）</text>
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
