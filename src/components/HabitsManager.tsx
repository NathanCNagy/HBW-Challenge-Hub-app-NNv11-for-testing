/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Goal, PlanProgressState } from '../types';
import { Info, Trash2, RotateCcw, Plus, Check } from 'lucide-react';
import { getPillarTheme } from '../utils/pillarTheme';

interface HabitsManagerProps {
  activeGoal: Goal;
  setActiveGoal: (goal: Goal) => void;
  activePlans?: Goal[];
  planProgressMap?: Record<string, PlanProgressState>;
  onSelectPlan?: (goal: Goal) => void;
  onRemovePlan?: (goalId: string) => void;
  onAddPlan?: () => void;
  onResetQuiz: () => void;
  theme?: 'dark' | 'light';
}

export default function HabitsManager({
  activeGoal,
  setActiveGoal,
  activePlans,
  planProgressMap,
  onSelectPlan,
  onRemovePlan,
  onAddPlan,
  onResetQuiz,
  theme = 'light'
}: HabitsManagerProps) {
  const isDark = theme === 'dark';
  const plans: Goal[] =
    activePlans && activePlans.length > 0
      ? activePlans.some((g) => g.id === activeGoal.id)
        ? activePlans
        : [activeGoal, ...activePlans]
      : [activeGoal];

  const handleMakeActive = (goal: Goal) => {
    if (onSelectPlan) {
      onSelectPlan(goal);
    } else {
      setActiveGoal(goal);
    }
  };

  const handleRemove = (id: string) => {
    if (plans.length <= 1) return;
    if (onRemovePlan) {
      onRemovePlan(id);
    }
  };

  const canAddMorePlans = plans.length < 4 && Boolean(onAddPlan);

  return (
    <div className={`flex flex-col gap-4 w-full ${isDark ? 'text-white' : 'text-[#1C1C1E]'}`}>
      {/* Currently Active & Selected Habits */}
      <div
        className={`p-4 border rounded-[16px] shadow-xs flex flex-col gap-3 ${
          isDark ? 'bg-[#121214] border-[#1F1F24]' : 'bg-white border-[#E5E5EA]'
        }`}
      >
        <div className="flex flex-col gap-1">
          <div className="flex items-center justify-between gap-2">
            <h4
              className={`text-xs font-sans font-bold uppercase tracking-wider ${
                isDark ? 'text-white' : 'text-[#1C1C1E]'
              }`}
            >
              My Active Habits
            </h4>
            <span
              className={`text-[11px] font-mono tabular-nums ${
                isDark ? 'text-[#98989D]' : 'text-[#6C6C70]'
              }`}
            >
              {plans.length} {plans.length === 1 ? 'plan' : 'plans'}
            </span>
          </div>
          <p
            className={`text-xs leading-relaxed font-sans font-normal ${
              isDark ? 'text-[#98989D]' : 'text-[#6C6C70]'
            }`}
          >
            Focusing on{' '}
            <span className={`font-semibold ${isDark ? 'text-white' : 'text-[#1C1C1E]'}`}>
              one habit at a time
            </span>{' '}
            makes you{' '}
            <span className={`font-semibold ${isDark ? 'text-white' : 'text-[#1C1C1E]'}`}>
              80% more likely to succeed
            </span>
            .
          </p>
        </div>

        <div className="space-y-2.5">
          {plans.map((habit) => {
            const isActive = activeGoal.id === habit.id;
            const pillar = getPillarTheme(habit.category);
            const PillarIcon = pillar.icon;
            const planStats = planProgressMap?.[habit.id];

            return (
              <div
                key={habit.id}
                style={isActive ? { borderColor: pillar.accentHex } : undefined}
                className={`p-3.5 rounded-[14px] border flex justify-between items-center gap-3 transition-all ${
                  isActive
                    ? isDark
                      ? 'bg-[#18181B] shadow-xs'
                      : 'bg-[#F9FAFB] shadow-xs'
                    : isDark
                      ? 'bg-[#0A0A0C] border-[#1F1F24]'
                      : 'bg-white border-[#E5E5EA]'
                }`}
              >
                <div className="flex items-start gap-2.5 min-w-0 flex-1">
                  {/* Pillar Icon */}
                  <div
                    className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 mt-0.5"
                    style={{
                      backgroundColor: `${pillar.accentHex}18`,
                      color: pillar.accentHex
                    }}
                  >
                    <PillarIcon className="w-4 h-4" />
                  </div>

                  <div className="space-y-0.5 min-w-0 flex-1">
                    <div className="flex items-center flex-wrap gap-x-1.5 text-[10px] font-mono uppercase tracking-wider">
                      <span
                        className="font-semibold"
                        style={{ color: pillar.accentHex }}
                      >
                        {pillar.shortLabel}
                      </span>
                      {isActive && (
                        <>
                          <span aria-hidden="true" className={isDark ? 'text-[#52525B]' : 'text-[#AEAEB2]'}>
                            ·
                          </span>
                          <span className="font-bold text-[#34C759]">Active</span>
                        </>
                      )}
                      {planStats && (planStats.individualEnergy > 0 || planStats.streak > 0) && (
                        <>
                          <span aria-hidden="true" className={isDark ? 'text-[#52525B]' : 'text-[#AEAEB2]'}>
                            ·
                          </span>
                          <span className={isDark ? 'text-[#98989D]' : 'text-[#6C6C70]'}>
                            {planStats.individualEnergy} pts
                          </span>
                        </>
                      )}
                    </div>
                    <h5
                      className={`font-serif font-semibold text-sm leading-tight truncate ${
                        isDark ? 'text-white' : 'text-[#1C1C1E]'
                      }`}
                    >
                      {habit.title}
                    </h5>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {isActive ? (
                    <span
                      className="w-8 h-8 rounded-full flex items-center justify-center"
                      style={{
                        backgroundColor: `${pillar.accentHex}18`,
                        color: pillar.accentHex
                      }}
                      aria-label="Currently active plan"
                      title="Currently active plan"
                    >
                      <Check className="w-4 h-4" />
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleMakeActive(habit)}
                      className="h-[36px] px-3 bg-[#0080FF] hover:bg-[#0066CC] text-white font-sans text-xs font-semibold rounded-full transition-colors cursor-pointer whitespace-nowrap"
                    >
                      Switch
                    </button>
                  )}

                  {plans.length > 1 && onRemovePlan && (
                    <button
                      type="button"
                      onClick={() => handleRemove(habit.id)}
                      className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                        isDark
                          ? 'text-[#98989D] hover:text-red-400 hover:bg-red-950/40'
                          : 'text-[#98989D] hover:text-red-600 hover:bg-red-50'
                      }`}
                      title="Remove plan"
                      aria-label={`Remove ${habit.title}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Informational note if multiple plans are tracked */}
        {plans.length > 1 && (
          <div
            className={`p-3 border rounded-[12px] flex items-center gap-2 ${
              isDark
                ? 'bg-[#0080FF]/10 border-[#0080FF]/25 text-[#E5E5EA]'
                : 'bg-[#F2F8FF] border-[#BDE0FE] text-[#1C1C1E]'
            }`}
          >
            <Info className="w-4 h-4 text-[#0080FF] shrink-0" />
            <p className="text-xs leading-tight">
              Each plan saves its own Growth, streak, and plant progress when you switch.
            </p>
          </div>
        )}

        {/* Add Plan & Redo Quiz Actions */}
        <div
          className={`border-t pt-3 mt-1 flex flex-col gap-2 ${
            isDark ? 'border-[#1F1F24]' : 'border-[#E5E5EA]'
          }`}
        >
          {canAddMorePlans && (
            <button
              type="button"
              onClick={onAddPlan}
              className="w-full h-[44px] bg-[#0080FF] hover:bg-[#0066CC] active:scale-[0.99] text-white font-sans text-xs font-semibold rounded-full transition-all flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap shadow-xs"
            >
              <Plus className="w-4 h-4 shrink-0" />
              <span>Add Plan</span>
            </button>
          )}

          <button
            type="button"
            onClick={onResetQuiz}
            className={`w-full h-[44px] border font-sans text-xs font-semibold rounded-full transition-all flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap ${
              isDark
                ? 'bg-[#18181B] hover:bg-[#27272A] text-white border-[#27272A]'
                : 'bg-[#F5F5F7] hover:bg-[#E5E5EA] text-[#1C1C1E] border-[#E5E5EA]'
            }`}
          >
            <RotateCcw className="w-4 h-4 text-[#0080FF] shrink-0" />
            <span>Redo Questions to Change Plan</span>
          </button>
        </div>
      </div>
    </div>
  );
}
