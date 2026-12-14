import React, { useState } from 'react';
import { Eraser, PenLine, Minimize2, Maximize2 } from 'lucide-react';

interface DigitalScratchpadProps {
  questionId: string;
  isListeningOnly: boolean;
}

export const DigitalScratchpad: React.FC<DigitalScratchpadProps> = ({
  questionId,
  isListeningOnly,
}) => {
  const [collapsed, setCollapsed] = useState(false);
  const [choiceNotes, setChoiceNotes] = useState<Record<string, [string, string, string, string]>>({});
  const [freeNotes, setFreeNotes] = useState<Record<string, string>>({});

  const currentChoices = choiceNotes[questionId] ?? ['', '', '', ''];
  const currentFree = freeNotes[questionId] ?? '';

  const updateChoiceNote = (index: number, val: string) => {
    const next: [string, string, string, string] = [...currentChoices] as [string, string, string, string];
    next[index] = val;
    setChoiceNotes((prev) => ({ ...prev, [questionId]: next }));
  };

  const clearCurrent = () => {
    setChoiceNotes((prev) => ({ ...prev, [questionId]: ['', '', '', ''] }));
    setFreeNotes((prev) => ({ ...prev, [questionId]: '' }));
  };

  if (collapsed) {
    return (
      <button
        type="button"
        onClick={() => setCollapsed(false)}
        className="flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 shadow-sm hover:bg-slate-50"
      >
        <PenLine className="h-3.5 w-3.5 text-[#1B365D]" />
        <span>展開メモ帳 (草稿白板)</span>
        <Maximize2 className="h-3 w-3 text-slate-400" />
      </button>
    );
  }

  return (
    <div className="flex flex-col rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-3.5 py-2.5 rounded-t-xl">
        <div className="flex items-center gap-2">
          <PenLine className="h-4 w-4 text-[#1B365D]" />
          <div>
            <div className="text-xs font-bold text-slate-800">CBT テスト用メモ帳 (草稿板)</div>
            <div className="text-[10px] text-slate-500">模拟考场发给考生的白板与记号笔</div>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={clearCurrent}
            title="清空本题草稿"
            className="rounded p-1 text-slate-500 hover:bg-slate-200/70 hover:text-slate-800"
          >
            <Eraser className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setCollapsed(true)}
            title="收起草稿板"
            className="rounded p-1 text-slate-500 hover:bg-slate-200/70 hover:text-slate-800"
          >
            <Minimize2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div className="space-y-3 p-3.5">
        {isListeningOnly && (
          <div className="space-y-1.5">
            <div className="text-[11px] font-semibold text-[#1B365D]">
              選択肢キーワード速記（纯听盲选必备）
            </div>
            {[0, 1, 2, 3].map((idx) => (
              <div key={idx} className="flex items-center gap-1.5">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded bg-[#1B365D]/10 text-[11px] font-bold text-[#1B365D]">
                  {idx + 1}
                </span>
                <input
                  type="text"
                  value={currentChoices[idx]}
                  onChange={(e) => updateChoiceNote(idx, e.target.value)}
                  placeholder={`选项 ${idx + 1} 关键词...`}
                  className="w-full rounded-md border border-slate-200 bg-slate-50/70 px-2 py-1 text-xs text-slate-800 placeholder:text-slate-400 focus:border-[#1B365D] focus:bg-white focus:outline-none"
                />
              </div>
            ))}
          </div>
        )}

        <div>
          <div className="mb-1 text-[11px] font-semibold text-slate-600">
            自由メモ（人物・数字・日時・条件変更）
          </div>
          <textarea
            rows={isListeningOnly ? 5 : 8}
            value={currentFree}
            onChange={(e) =>
              setFreeNotes((prev) => ({ ...prev, [questionId]: e.target.value }))
            }
            placeholder="例：&#10;・時間：木14時→金15:30&#10;・条件：500個×1000＋印刷7500&#10;・結論：○○に確認後折り返し"
            className="w-full resize-y rounded-lg border border-slate-200 bg-[#FFFDF5] p-2.5 text-xs leading-relaxed text-slate-800 placeholder:text-slate-400 focus:border-[#1B365D] focus:outline-none"
          />
        </div>
      </div>
    </div>
  );
};
