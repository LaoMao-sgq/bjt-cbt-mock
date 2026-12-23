import React from 'react';
import { AlertCircle, Award, BookOpen, Headphones, Lightbulb, ShieldCheck, Table } from 'lucide-react';
import { BJT_LEVELS, BJT_PARTS, BJT_SUBSECTIONS } from '../data/bjtMeta';

export const BjtExamGuide: React.FC = () => {
  return (
    <div className="space-y-6">
      {/* Why listening is so hard callout */}
      <div className="rounded-2xl border border-red-200 bg-gradient-to-br from-red-50 via-white to-amber-50/40 p-6 shadow-xs">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#C83E37] text-white">
            <Headphones className="h-5 w-5" />
          </div>
          <div className="space-y-2">
            <h2 className="text-base font-bold text-slate-900">
              为什么文字版商务日语觉得简单，一上真实 BJT 机考听力就很难？
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1 text-xs leading-relaxed text-slate-700">
              <div className="rounded-xl border border-red-100 bg-white/90 p-3.5">
                <div className="font-bold text-[#C83E37]">1. 听力占比高达 62.5%（50 / 80 题）</div>
                <p className="mt-1">
                  第1部听解（25题・约45分）+ 第2部听读解（25题・约30分）合计 75 分钟高强度商务听觉处理，全程无休息。
                </p>
              </div>
              <div className="rounded-xl border border-red-100 bg-white/90 p-3.5">
                <div className="font-bold text-[#C83E37]">2. 第1部四个选项完全不显示文字！</div>
                <p className="mt-1">
                  真实 Pearson VUE 机考中，第1部屏幕只有图片或 1〜4 单选框，四个长选项全靠耳朵听一遍记住并瞬间比较敬语细微差别，极易“听到第4个忘了第1个”。
                </p>
              </div>
              <div className="rounded-xl border border-red-100 bg-white/90 p-3.5">
                <div className="font-bold text-[#C83E37]">3. 播完 1〜2 秒自动切题 + 不可返回</div>
                <p className="mt-1">
                  第1、2部音频播完仅停顿 1〜2 秒就会自动跳到下一题，必须边听选项边点击；第2部以邮件、信函、日程表、进度表为主，对话常直接推翻原定安排。
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Official Structure Table */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        <div className="border-b border-slate-200 bg-slate-50 px-6 py-4 flex items-center gap-2">
          <Table className="h-4 w-4 text-[#1B365D]" />
          <h3 className="text-sm font-bold text-slate-900">
            BJT 官方試験構成（CBT 方式・全 80 問・約 2 時間・休憩なし）
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-100/80 text-slate-700">
                <th className="px-4 py-3 font-bold">部門（パート）</th>
                <th className="px-4 py-3 font-bold">セクション（9大题型）</th>
                <th className="px-4 py-3 font-bold">公式問題数</th>
                <th className="px-4 py-3 font-bold">目安時間</th>
                <th className="px-4 py-3 font-bold">リアルCBT仕様・攻略ポイント</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {BJT_SUBSECTIONS.map((sub) => {
                const p = BJT_PARTS[sub.part];
                return (
                  <tr key={sub.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-bold text-[#1B365D] whitespace-nowrap">
                      {p.nameJa}
                    </td>
                    <td className="px-4 py-3 font-semibold text-slate-800 whitespace-nowrap">
                      {sub.nameJa}
                      <span className="ml-1.5 text-[11px] font-normal text-slate-500">
                        ({sub.nameZh})
                      </span>
                    </td>
                    <td className="px-4 py-3 font-mono font-bold text-slate-800">
                      {sub.officialCount} 問
                    </td>
                    <td className="px-4 py-3 text-slate-600 whitespace-nowrap">
                      パート計 {p.officialMinutes} 分
                    </td>
                    <td className="px-4 py-3 text-slate-600 leading-relaxed">
                      <span className="inline-block rounded bg-slate-100 px-1.5 py-0.5 text-[10.5px] font-semibold text-slate-700 mr-1.5">
                        {sub.cbtRuleNote}
                      </span>
                      {sub.descriptionZh}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* IRT Scoring & Level Scale + HSP Visa */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
          <div className="flex items-center gap-2">
            <Award className="h-4 w-4 text-[#1B365D]" />
            <h3 className="text-sm font-bold text-slate-900">
              IRT（項目応答理論）0〜800 点评分与 J5〜J1+ 等级对照
            </h3>
          </div>
          <p className="text-xs leading-relaxed text-slate-600">
            BJT 不设“及格线”，而是采用 IRT（項目応答理論）进行统计等化与能力值估计（当场出分，并附带三大部门 1–7 级「部門別ランク」）。IRT 并非简单按题数加分：<strong>基础/标准题失误对能力值 θ 的下拽最重，基础不稳时答对高难题还会触发四选一猜测折损</strong>；本模拟器已采用 3PL-EAP 算法还原该评分特性。
          </p>
          <div className="space-y-2">
            {BJT_LEVELS.map((lv) => (
              <div
                key={lv.level}
                className="flex flex-wrap sm:flex-nowrap items-center gap-3 rounded-xl border border-slate-200 p-3 text-xs"
              >
                <span className={`w-12 text-center rounded-lg py-1 font-extrabold shrink-0 ${lv.badgeClass}`}>
                  {lv.level}
                </span>
                <span className="w-20 font-mono font-bold text-slate-800 shrink-0">
                  {lv.min}–{lv.max}
                </span>
                <div className="text-slate-700 leading-relaxed">
                  <div className="font-semibold text-slate-900">{lv.titleJa}</div>
                  <div className="text-[11px] text-slate-500">{lv.descZh}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 space-y-5">
          <div className="rounded-2xl border border-indigo-200 bg-indigo-50/40 p-5 space-y-3">
            <div className="flex items-center gap-2 text-sm font-bold text-[#1B365D]">
              <ShieldCheck className="h-4 w-4" />
              <span>日本高度人才签证 & 职场实用分数线</span>
            </div>
            <ul className="space-y-2.5 text-xs leading-relaxed text-slate-700">
              <li className="rounded-lg bg-white border border-indigo-100 p-3">
                <strong className="text-[#C83E37]">480 分以上（J2 高段 / J1）：</strong>
                日本出入国在留管理厅「高度専門職」积分表直接加 <strong>15 分</strong>（与 JLPT N1 同等），也是头部日企法人营业/管理岗的黄金门槛。
              </li>
              <li className="rounded-lg bg-white border border-indigo-100 p-3">
                <strong className="text-amber-700">400 分以上（J3 高段 / J2）：</strong>
                高度人才积分表加 <strong>10 分</strong>（与 JLPT N2 同等），且满足多数日企新卒及特定技能/商务签证要求。
              </li>
              <li className="rounded-lg bg-white border border-indigo-100 p-3">
                <strong className="text-[#1B365D]">随时可考机制（Pearson VUE）：</strong>
                全年几乎每天可预约机考，考完当场出分；但注意官方规定<strong>两次考试之间需间隔 3 个月（90 天）以上</strong>（防止短时间刷同一题库）。
              </li>
            </ul>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <Lightbulb className="h-4 w-4 text-amber-600" />
              <span>真实考场 4 大高分实战技巧</span>
            </div>
            <ul className="space-y-2 text-xs leading-relaxed text-slate-700">
              <li className="flex gap-2">
                <AlertCircle className="h-4 w-4 text-[#1B365D] shrink-0 mt-0.5" />
                <span>
                  <strong>第1部草稿白板速记法：</strong>在白板提前写好 1/2/3/4 四行，听选项时只记 2〜3 字核心词（如「1.謝罪 / 2.延期 / 3.二重敬語×」），彻底避免听完忘前项。
                </span>
              </li>
              <li className="flex gap-2">
                <BookOpen className="h-4 w-4 text-[#1B365D] shrink-0 mt-0.5" />
                <span>
                  <strong>第2部黄金预读 10 秒：</strong>音频响起前立刻扫清「标题、单位、横纵轴、最底部 ※ 脚注」，听音频时专门捕捉推翻或修正图表的变量。
                </span>
              </li>
              <li className="flex gap-2">
                <Headphones className="h-4 w-4 text-[#1B365D] shrink-0 mt-0.5" />
                <span>
                  <strong>敬语主语瞬间反射：</strong>听到「申しておりました（谦让）」立刻反应是己方上司；听到「おっしゃいました（尊敬）」则是对方高管，0.5 秒内判断主语归属。
                </span>
              </li>
              <li className="flex gap-2">
                <Award className="h-4 w-4 text-[#1B365D] shrink-0 mt-0.5" />
                <span>
                  <strong>第3部 30 分钟配速：</strong>语汇文法 10 题控制在 5〜6 分钟内，留足 20 分钟以上给长篇商务邮件、规章制度与先看题干再定位。
                </span>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};
