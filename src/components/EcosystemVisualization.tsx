import React, { useState, useEffect, useRef } from 'react';
import { Trophy, ShieldCheck, Heart, Sparkles, Zap, Users, Flame, Cloud, X, ArrowRight, CheckCircle2, Droplets, Info, Share2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useHabit } from '../context/HabitContext';
import { CloudBubble, AccomplishedMilestone } from '../types';
import MilestoneShareModal from './MilestoneShareModal';
import {
  MILESTONE_STAGES,
  MASTERY_OVERFLOW_STAGE,
  MilestoneStageConfig
} from '../utils/milestones';
import { getPillarTheme } from '../utils/pillarTheme';

interface EcosystemVisualizationProps {
  category: 'Environment' | 'Well-Being' | 'Compassion' | 'Responsible AI';
  streak: number;
  individualEnergy: number;
  setIndividualEnergy: React.Dispatch<React.SetStateAction<number>>;
  hasLoggedToday: boolean;
  onLogToday: () => void;
  goalTitle: string;
  bubbles: CloudBubble[];
  setBubbles: React.Dispatch<React.SetStateAction<CloudBubble[]>>;
  onPopCloud?: (taskId?: string, poppedValue?: number) => void;
  onShareMilestone?: (milestone: AccomplishedMilestone) => void;
  theme?: 'dark' | 'light';
  children?: React.ReactNode;
  isWeekly?: boolean;
}

const TASK_MILESTONES: MilestoneStageConfig[] = [
  ...MILESTONE_STAGES,
  MASTERY_OVERFLOW_STAGE
];

const DAILY_TASKS_TARGET = 4; // Base 3 task clouds + 1 daily habit log = 4 Growth / day

export default function EcosystemVisualization({
  category,
  streak,
  individualEnergy,
  setIndividualEnergy,
  hasLoggedToday,
  onLogToday,
  goalTitle,
  bubbles,
  setBubbles,
  onPopCloud,
  onShareMilestone,
  theme = 'light',
  children,
  isWeekly = false
}: EcosystemVisualizationProps) {
  const [raindrops, setRaindrops] = useState<{ id: string; startX: number; startY: number; targetX: number; delay: number; size: number }[]>([]);
  const [isHydrating, setIsHydrating] = useState<boolean>(false);
  const [hydrationMessage, setHydrationMessage] = useState<string>('');
  const { unitSystem } = useHabit();

  // Milestone Celebration Animation State (stage-specific & escalating)
  const [celebrationMilestone, setCelebrationMilestone] = useState<MilestoneStageConfig | null>(null);
  const [recentShareMilestone, setRecentShareMilestone] = useState<AccomplishedMilestone | null>(null);
  const [localShareMilestone, setLocalShareMilestone] = useState<AccomplishedMilestone | null>(null);

  const [celebrationParticles, setCelebrationParticles] = useState<{
    id: number;
    x: number;
    y: number;
    color: string;
    size: number;
    rotation: number;
    delay: number;
    driftX: number;
  }[]>([]);

  const celebrationTimerRef = useRef<number | null>(null);

  const triggerMilestoneCelebration = (milestone: MilestoneStageConfig) => {
    if (celebrationTimerRef.current) {
      window.clearTimeout(celebrationTimerRef.current);
    }

    setCelebrationMilestone(milestone);

    const particleCount =
      milestone.motif === 'aurora' ? 36 :
      milestone.motif === 'petals' ? 32 :
      milestone.motif === 'breeze' ? 28 :
      milestone.motif === 'fireflies' ? 24 :
      milestone.motif === 'butterflies' ? 20 :
      18;

    const particles = Array.from({ length: particleCount }).map((_, i) => ({
      id: Date.now() + i,
      x: 8 + Math.random() * 84,
      y: 12 + Math.random() * 68,
      color: milestone.particleColors[i % milestone.particleColors.length],
      size: 9 + Math.random() * 8,
      rotation: Math.random() * 360,
      delay: (i % 9) * 0.09,
      driftX: (Math.random() - 0.5) * 26
    }));
    setCelebrationParticles(particles);

    celebrationTimerRef.current = window.setTimeout(() => {
      setCelebrationMilestone(null);
      setCelebrationParticles([]);
    }, 4800);
  };

  useEffect(() => {
    return () => {
      if (celebrationTimerRef.current) {
        window.clearTimeout(celebrationTimerRef.current);
      }
    };
  }, []);

  // Auto-dismiss temporary post-unlock social share prompt below visualization after 12s
  useEffect(() => {
    if (!recentShareMilestone) return;
    const timer = window.setTimeout(() => {
      setRecentShareMilestone(null);
    }, 12000);
    return () => window.clearTimeout(timer);
  }, [recentShareMilestone]);

  const prevEnergyRef = useRef(individualEnergy);
  useEffect(() => {
    const prev = prevEnergyRef.current;
    if (individualEnergy > prev) {
      const crossed = MILESTONE_STAGES.find(m => prev < m.targetTasks && individualEnergy >= m.targetTasks);
      if (crossed) {
        triggerMilestoneCelebration(crossed);
        setRecentShareMilestone({
          targetTasks: crossed.targetTasks,
          stageName: crossed.stageName,
          streakAtUnlock: Math.max(1, streak),
          goalTitle,
          category,
          unlockedAt: new Date().toISOString()
        });
      }
    }
    prevEnergyRef.current = individualEnergy;
  }, [individualEnergy, streak, goalTitle, category]);

  // Target milestone is anchored cleanly below the top stat pills (y = 88)
  const currentMilestone = TASK_MILESTONES.find(m => individualEnergy < m.targetTasks) || TASK_MILESTONES[TASK_MILESTONES.length - 1];
  const targetMilestoneY = 88;
  const isMastered = individualEnergy >= 100;
  const tasksRemaining = isMastered ? 0 : Math.max(0, currentMilestone.targetTasks - individualEnergy);
  const effectiveDailyGrowth = streak >= 7 ? 6 : streak >= 1 ? 5 : DAILY_TASKS_TARGET;
  const daysToNext = isMastered ? 0 : Math.max(1, Math.ceil(tasksRemaining / effectiveDailyGrowth));

  // Progress within the current milestone stage (0.0 to 1.0)
  const stageSpan = currentMilestone.targetTasks - currentMilestone.prevTasks;
  const stageProgress = isMastered 
    ? 1 
    : Math.min(1, Math.max(0, (individualEnergy - currentMilestone.prevTasks) / stageSpan));

  // Dynamic botanical scaling: plant grows upward toward the milestone line (y = 88)
  const milestoneIndex = TASK_MILESTONES.indexOf(currentMilestone);
  const stageBaseTipY = 
    milestoneIndex === 0 ? 305 :
    milestoneIndex === 1 ? 270 :
    milestoneIndex === 2 ? 230 :
    milestoneIndex === 3 ? 185 :
    milestoneIndex === 4 ? 140 :
    milestoneIndex === 5 ? 106 :
    106;

  const stageTargetTipY = 
    milestoneIndex === 0 ? 270 :
    milestoneIndex === 1 ? 230 :
    milestoneIndex === 2 ? 185 :
    milestoneIndex === 3 ? 140 :
    milestoneIndex === 4 ? 106 :
    targetMilestoneY;

  const plantTipY = isMastered 
    ? targetMilestoneY 
    : Math.round(stageBaseTipY - stageProgress * (stageBaseTipY - stageTargetTipY));

  const trunkTopY = Math.min(322, Math.round(plantTipY + (individualEnergy < 3 ? 16 : individualEnergy < 7 ? 26 : individualEnergy < 15 ? 38 : individualEnergy < 30 ? 50 : individualEnergy < 60 ? 60 : 66)));
  const foliageCenterY = Math.round((plantTipY + trunkTopY) / 2);
  const progressRatio = Math.min(1, individualEnergy / 100);
  const canopyW = Math.min(70, Math.round(26 + progressRatio * 44));
  const canopyH = Math.min(62, Math.round(22 + progressRatio * 40));

  const handlePopBubble = (id: number, value: number, cx: number, cy: number) => {
    const poppedBubble = bubbles.find(b => b.id === id);
    const increment = value || 1;
    setIndividualEnergy(prev => prev + increment);
    setBubbles(prev => prev.filter(b => b.id !== id));
    if (poppedBubble?.taskId && onPopCloud) {
      onPopCloud(poppedBubble.taskId, increment);
    }

    // Generate cheerful hydration rainfall drops originating from cloud position down to the tree
    const newRaindrops = Array.from({ length: 16 }).map((_, i) => ({
      id: `rain-${Date.now()}-${i}-${Math.random()}`,
      startX: cx + (Math.random() * 10 - 5), // slight horizontal variance
      startY: cy + 3, // starting below the cloud
      targetX: 60 + (Math.random() * 16 - 8), // lands near tree base (x: 60% of stage)
      delay: i * 0.035,
      size: 9 + Math.random() * 8
    }));

    setRaindrops(prev => [...prev, ...newRaindrops]);
    setIsHydrating(true);
    setHydrationMessage(`Plant Watered! (+${increment} Growth) 💧`);

    // Clear drops after animation
    setTimeout(() => {
      setRaindrops(prev => prev.filter(r => !newRaindrops.some(nr => nr.id === r.id)));
    }, 1100);

    setTimeout(() => {
      setIsHydrating(false);
    }, 1400);
  };

  // Real-world impact translator calculated from completed tasks
  const getImpactDetails = (cat: string, tasks: number, unit: 'imperial' | 'metric') => {
    switch (cat) {
      case 'Environment': {
        const dollarsSaved = Math.round(tasks * 4.5);
        const distVal = unit === 'imperial'
          ? Math.round(tasks * 2.5) // ~110 miles per 45 tasks
          : Math.round(tasks * 4.0); // ~180 km per 45 tasks
        const distUnit = unit === 'imperial' ? 'mi' : 'km';
        const co2Val = unit === 'imperial'
          ? `${Math.round(tasks * 5.2)} lbs CO2 avoided`
          : `${(tasks * 2.4).toFixed(1)} kg CO2 avoided`;
        return {
          headline: `$${dollarsSaved} saved on groceries & ~${distVal} ${distUnit} emissions avoided`,
          tangibleShort: `$${dollarsSaved} saved`,
          metric1Label: 'PERSONAL ADVANTAGE',
          metric1Value: `$${dollarsSaved}`,
          metric2Label: 'ENVIRONMENT IMPACT',
          metric2Value: `~${distVal} ${distUnit}`,
          context: `Every plant-based swap puts money back in your pocket and protects long-term cardiovascular health—while cutting carbon emissions equal to driving ${distVal} ${distUnit} less (${co2Val}).`
        };
      }
      case 'Well-Being': {
        const sleepHours = Math.round(tasks * 1.5);
        const standbyHours = Math.round(tasks * 2.0);
        return {
          headline: `+${sleepHours} hrs deep sleep & ${standbyHours} hrs standby power saved`,
          tangibleShort: `+${sleepHours} hrs sleep`,
          metric1Label: 'PERSONAL ADVANTAGE',
          metric1Value: `+${sleepHours} hrs`,
          metric2Label: 'ENVIRONMENT IMPACT',
          metric2Value: `~${standbyHours} hrs`,
          context: 'Powering down screens calms your nervous system for deeper sleep cycles—while extending device hardware life and lowering grid demand.'
        };
      }
      case 'Compassion': {
        const moodLift = Math.min(35, Math.round(15 + tasks * 0.5));
        return {
          headline: `+${moodLift}% mood lift & ${tasks} neighbors touched`,
          tangibleShort: `+${moodLift}% mood`,
          metric1Label: 'PERSONAL ADVANTAGE',
          metric1Value: `+${moodLift}%`,
          metric2Label: 'COMMUNITY IMPACT',
          metric2Value: `${tasks} acts`,
          context: 'Expressing appreciation releases feel-good neurochemistry that builds personal resilience while weaving a more connected, resilient community.'
        };
      }
      case 'Responsible AI':
      default: {
        const focusHours = (tasks * 0.25).toFixed(1);
        const waterLiters = Math.round(tasks * 1.5); // ~0.5L water & cooling compute per query/task
        return {
          headline: `+${focusHours} hrs deep focus & ~${waterLiters}L cooling water saved`,
          tangibleShort: `+${focusHours} hrs focus`,
          metric1Label: 'PERSONAL ADVANTAGE',
          metric1Value: `+${focusHours} hrs`,
          metric2Label: 'ENVIRONMENT IMPACT',
          metric2Value: `~${waterLiters}L`,
          context: 'Mindful prompting protects your analytical edge and frees up hours of deep focus—while lightening the electrical and water footprint of global server hubs.'
        };
      }
    }
  };

  const currentImpact = getImpactDetails(category, individualEnergy, unitSystem);

  // Group stats mapped to categories
  const co2RawKg = 125480 + (individualEnergy * 2.3);
  const co2Display = unitSystem === 'imperial'
    ? `${(co2RawKg * 2.20462).toLocaleString(undefined, { maximumFractionDigits: 0 })} lbs`
    : `${co2RawKg.toLocaleString(undefined, { maximumFractionDigits: 0 })} kg`;

  const groupStats = {
    'Environment': {
      groupName: 'The Plant-Forward Kitchen & Active Travelers',
      subgroup: 'Environmental Challenge Group',
      activeMembers: '24,198',
      collectiveTasks: 76240 + individualEnergy,
      personalMetricLabel: 'Personal Advantage',
      personalMetricValue: `$${Math.round(individualEnergy * 4.5)}`,
      personalMetricSubtext: 'saved on groceries & digestion',
      planetMetricLabel: 'Environment Impact',
      planetMetricValue: unitSystem === 'metric'
        ? `~${Math.round(individualEnergy * 4.0)} km`
        : `~${Math.round(individualEnergy * 2.5)} mi`,
      planetMetricSubtext: 'car emissions cut (EPA standard)',
      dualExplanation: 'Every plant-based swap puts money back in your pocket and protects long-term health—while cutting carbon emissions equal to driving 110 miles (180 km) less per quarter.',
      visualColor: 'from-[#0285ff]/30 to-emerald-500/20'
    },
    'Well-Being': {
      groupName: 'Universal Vitality & Digital Mindfulness',
      subgroup: 'Well-Being Challenge Group',
      activeMembers: '18,402',
      collectiveTasks: 34120 + individualEnergy,
      personalMetricLabel: 'Personal Advantage',
      personalMetricValue: `+${Math.round(individualEnergy * 1.5)} hrs`,
      personalMetricSubtext: 'restorative deep sleep & calm',
      planetMetricLabel: 'Environment Impact',
      planetMetricValue: `~${Math.round(individualEnergy * 2.0)} hrs`,
      planetMetricSubtext: 'battery health & grid relief',
      dualExplanation: 'Powering down screens calms your nervous system for deeper sleep cycles—while extending device hardware life and lowering grid demand.',
      visualColor: 'from-[#0285ff]/30 to-indigo-500/20'
    },
    'Compassion': {
      groupName: 'Everyday Kindness & Food Security allies',
      subgroup: 'Kindness Challenge Group',
      activeMembers: '15,221',
      collectiveTasks: 18230 + individualEnergy,
      personalMetricLabel: 'Personal Advantage',
      personalMetricValue: `+${Math.min(35, Math.round(15 + individualEnergy * 0.5))}%`,
      personalMetricSubtext: 'boost in mood vitality & joy',
      planetMetricLabel: 'Community Impact',
      planetMetricValue: `${individualEnergy} acts`,
      planetMetricSubtext: 'people uplifted in circle',
      dualExplanation: 'Expressing appreciation releases feel-good neurochemistry that builds personal resilience while weaving a more connected, resilient community.',
      visualColor: 'from-[#0285ff]/30 to-pink-500/20'
    },
    'Responsible AI': {
      groupName: 'Cognitive Integrity & AI Fact-Checkers',
      subgroup: 'Mindful AI Challenge Group',
      activeMembers: '9,812',
      collectiveTasks: 9840 + individualEnergy,
      personalMetricLabel: 'Personal Advantage',
      personalMetricValue: `+${(individualEnergy * 0.25).toFixed(1)} hrs`,
      personalMetricSubtext: 'deep work focus & sharp retention',
      planetMetricLabel: 'Environment Impact',
      planetMetricValue: `~${Math.round(individualEnergy * 1.5)}L`,
      planetMetricSubtext: 'cooling water saved (~0.5L/query)',
      dualExplanation: 'Mindful prompting protects your analytical edge and frees up hours of deep focus—while lightening the electrical and water footprint of global server hubs.',
      visualColor: 'from-[#0285ff]/30 to-teal-500/20'
    }
  }[category];

  const [showGroupModal, setShowGroupModal] = useState<boolean>(false);
  const [showGrowthModal, setShowGrowthModal] = useState<boolean>(false);

  // Close modals on Escape key press
  useEffect(() => {
    if (!showGroupModal && !showGrowthModal) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowGroupModal(false);
        setShowGrowthModal(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showGroupModal, showGrowthModal]);

  // Group Progress & Team Milestone Calculations (measured in clouds clicked on)
  const cloudsPerMilestone = 10000;
  const currentTeamMilestone = Math.max(1, Math.floor(groupStats.collectiveTasks / cloudsPerMilestone));
  const nextMilestoneNum = currentTeamMilestone + 1;
  const milestoneFloor = currentTeamMilestone * cloudsPerMilestone;
  const nextMilestoneCloudsTarget = nextMilestoneNum * cloudsPerMilestone;
  const teamCloudsRemaining = Math.max(0, nextMilestoneCloudsTarget - groupStats.collectiveTasks);
  const teamMilestoneProgressPercent = Math.min(100, Math.max(0, Math.round(((groupStats.collectiveTasks - milestoneFloor) / cloudsPerMilestone) * 100)));
  const dailyTeamVelocity = 1850; // community average clouds clicked per day
  const daysToTeamMilestone = Math.max(1, Math.ceil(teamCloudsRemaining / dailyTeamVelocity));

  // Individual user stacking benchmark against their team (measured in clouds clicked)
  const teamAverageClouds = 12; // benchmark median clouds clicked per member
  const userVsTeamDiff = teamAverageClouds > 0 ? Math.round(((individualEnergy - teamAverageClouds) / teamAverageClouds) * 100) : 0;
  const userTier = 
    individualEnergy >= 25 ? 'Top 10% Impact Contributor 🏆' :
    individualEnergy >= 12 ? 'Above Team Median 🌟' :
    'Active Impact Explorer 🌱';

  const pillarTheme = getPillarTheme(category);
  const PillarIcon = pillarTheme.icon;

  return (
    <div className="flex flex-col gap-4 w-full">
      {/* Interactive Alipay-Style Ant Forest Stage */}
      <div className={`relative w-full h-[420px] rounded-[20px] overflow-hidden flex flex-col justify-between p-4 transition-all duration-300 border ${
        theme === 'dark' 
          ? 'bg-[#0A0A0C] border-[#1F1F24] shadow-md text-white' 
          : `${pillarTheme.skyLightBg} ${pillarTheme.stageLightBorder} shadow-sm text-[#1C1C1E]`
      }`}>
        {/* Dynamic visual overlay corresponding to pillar */}
        <div
          className={`absolute inset-0 bg-gradient-to-b ${
            theme === 'dark' ? pillarTheme.skyDarkOverlay : pillarTheme.skyLightOverlay
          } pointer-events-none transition-colors duration-300`}
        />

        {/* Escalating Stage-Specific Full-Stage Light & Aurora Burst */}
        <AnimatePresence>
          {celebrationMilestone && (
            <motion.div
              key={`stage-wash-${celebrationMilestone.targetTasks}`}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: [0, 0.95, 0.75, 0.9], scale: [0.92, 1.04, 1] }}
              exit={{ opacity: 0 }}
              transition={{ duration: 1.8, ease: 'easeOut' }}
              style={{ background: celebrationMilestone.glowGradient }}
              className="absolute inset-0 pointer-events-none z-10"
            />
          )}
        </AnimatePresence>

        {/* Top Header stats overlay */}
        <div className="flex justify-between items-start z-10">
          <div className={`space-y-0.5 p-2 px-3 rounded-full border backdrop-blur-md ${
            theme === 'dark' ? 'bg-[#121214]/80 border-[#1F1F24]' : 'bg-white/90 border-white/80 shadow-2xs'
          }`}>
            <div className="flex items-center gap-1">
              <PillarIcon className="w-2.5 h-2.5 shrink-0" style={{ color: pillarTheme.accentHex }} />
              <span className={`text-[9px] font-sans uppercase tracking-wider font-bold block ${
                theme === 'dark' ? 'text-[#98989D]' : 'text-[#5C6C7E]'
              }`}>
                GROWTH · {pillarTheme.shortLabel}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <Cloud className="w-3.5 h-3.5 text-[#0080FF]" />
              <span className={`text-sm font-serif font-semibold tabular-nums ${
                theme === 'dark' ? 'text-white' : 'text-[#1C1C1E]'
              }`}>{individualEnergy}</span>
              <span className={`text-[10px] font-sans ${theme === 'dark' ? 'text-[#8E8E93]' : 'text-[#6C6C70]'}`}>
                pts
              </span>
            </div>
          </div>

          {/* Group Progress interactive button with see group progress icon */}
          <button
            type="button"
            onClick={() => setShowGroupModal(true)}
            className={`text-right space-y-0.5 p-2 px-3 rounded-full border backdrop-blur-md transition-all cursor-pointer group hover:scale-[1.03] active:scale-[0.98] ${
              theme === 'dark' 
                ? 'bg-[#121214]/80 hover:bg-[#1A1A1E] border-[#1F1F24] hover:border-[#0080FF]/50 text-white' 
                : 'bg-white/90 hover:bg-white border-[#BDE0FE] hover:border-[#0080FF]/50 text-[#1C1C1E] shadow-2xs'
            }`}
            title="See group progress & how you stack up against your team"
            aria-label="See group progress"
          >
            <div className="flex items-center justify-end">
              <span className={`text-[9px] font-sans uppercase tracking-wider font-bold block ${
                theme === 'dark' ? 'text-[#98989D]' : 'text-[#5C6C7E]'
              }`}>GROUP PROGRESS</span>
            </div>
            <div className="flex items-center gap-1.5 justify-end">
              <Users className="w-3.5 h-3.5 text-[#0080FF]" />
              <span className={`text-xs font-sans font-semibold ${
                theme === 'dark' ? 'text-white' : 'text-[#1C1C1E]'
              }`}>Milestone {currentTeamMilestone}</span>
              <span className="text-[10px] text-[#0080FF] font-medium group-hover:translate-x-0.5 transition-transform">
                &rarr;
              </span>
            </div>
          </button>
        </div>

        {/* Floating Monochromatic Cloud Outlines */}
        <div className="absolute inset-x-0 top-16 bottom-20 z-20 overflow-visible pointer-events-none">
          <AnimatePresence>
            {bubbles.map((bubble) => (
              <div
                key={bubble.id}
                style={{ left: `${bubble.cx}%`, top: `${bubble.cy}%`, transform: 'translate(-50%, -50%)' }}
                className="absolute z-20 pointer-events-auto"
              >
                <motion.button
                  initial={{ scale: 0, y: 15, opacity: 0 }}
                  animate={{ 
                    scale: 1, 
                    y: [0, -6, 0], 
                    opacity: 0.98,
                    transition: {
                      y: {
                        repeat: Infinity,
                        duration: 3 + (bubble.id % 3) * 0.7,
                        ease: "easeInOut"
                      }
                    }
                  }}
                  exit={{ scale: 1.25, opacity: 0, transition: { duration: 0.2 } }}
                  whileHover={{ scale: 1.12 }}
                  whileTap={{ scale: 0.92 }}
                  onClick={() => handlePopBubble(bubble.id, bubble.value, bubble.cx, bubble.cy)}
                  aria-label={
                    bubble.isStreakBonus
                      ? `Water plant with +${bubble.value} streak bonus growth`
                      : `Water plant with +${bubble.value} growth`
                  }
                  className="relative flex flex-col items-center justify-center cursor-pointer select-none group pointer-events-auto focus:outline-hidden min-w-[44px] min-h-[44px]"
                >
                  {/* Monochromatic Vector Cloud Outline (larger with streak badge for consistency bonus) */}
                  <div className="relative flex items-center justify-center">
                    {bubble.isStreakBonus && (
                      <div className="absolute -inset-1.5 rounded-full bg-[#0080FF]/15 blur-xs pointer-events-none" />
                    )}
                    <svg
                      width={bubble.isStreakBonus ? 88 : 68}
                      height={bubble.isStreakBonus ? 56 : 44}
                      viewBox="0 0 68 44"
                      className="overflow-visible filter drop-shadow-xs relative z-0"
                    >
                      <path
                        d="M 14 36 
                           C 7 36, 2 30, 3 23 
                           C 4 16, 11 11, 18 12 
                           C 21 5, 29 1, 37 3 
                           C 45 4, 50 10, 51 16 
                           C 58 16, 64 21, 63 28 
                           C 62 35, 56 36, 50 36 
                           Z"
                        fill={
                          bubble.isStreakBonus
                            ? theme === 'dark' ? 'rgba(0, 128, 255, 0.34)' : 'rgba(219, 238, 255, 0.96)'
                            : bubble.isNew
                              ? theme === 'dark' ? 'rgba(0, 128, 255, 0.25)' : 'rgba(0, 128, 255, 0.12)'
                              : theme === 'dark' ? 'rgba(18, 18, 20, 0.85)' : 'rgba(255, 255, 255, 0.92)'
                        }
                        stroke={
                          bubble.isStreakBonus
                            ? theme === 'dark' ? '#38BDF8' : '#0080FF'
                            : bubble.isNew
                              ? '#0080FF'
                              : theme === 'dark' ? '#38BDF8' : '#0080FF'
                        }
                        strokeWidth={bubble.isStreakBonus ? '2.4' : '2'}
                        strokeLinejoin="round"
                      />
                    </svg>

                    {/* Compact Flame Streak Badge on larger streak cloud */}
                    {bubble.isStreakBonus && (
                      <div
                        className={`absolute -top-2 -right-1.5 px-1.5 py-0.5 rounded-full border flex items-center gap-0.5 shadow-xs pointer-events-none z-10 ${
                          theme === 'dark'
                            ? 'bg-[#121214] border-[#FF9500]/70 text-[#FF9500]'
                            : 'bg-white border-[#FF9500]/60 text-[#D97706]'
                        }`}
                      >
                        <Flame className="w-2.5 h-2.5 fill-current shrink-0" />
                        <span className="text-[9px] font-mono font-bold leading-none tabular-nums">
                          {bubble.streakCount || streak}
                        </span>
                      </div>
                    )}

                    {/* Centered +Growth value */}
                    <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-10 pt-0.5">
                      <span className={`font-mono font-extrabold tracking-tight leading-none tabular-nums ${
                        bubble.isStreakBonus
                          ? theme === 'dark' ? 'text-sm text-white' : 'text-sm text-[#0080FF]'
                          : bubble.isNew
                            ? 'text-[12px] text-[#0080FF]'
                            : theme === 'dark' ? 'text-[12px] text-white' : 'text-[12px] text-[#0080FF]'
                      }`}>
                        +{bubble.value}
                      </span>
                    </div>
                  </div>
                </motion.button>
              </div>
            ))}
          </AnimatePresence>
        </div>

        {/* Rainfall Particles Container */}
        <AnimatePresence>
          {raindrops.map((drop) => (
            <motion.div
              key={drop.id}
              initial={{ 
                left: `${drop.startX}%`, 
                top: `${drop.startY}%`, 
                opacity: 0,
                scale: 0.5
              }}
              animate={{ 
                left: `${drop.targetX}%`, 
                top: '78%', // Hits the plant milestone
                opacity: [0, 1, 1, 0.8, 0],
                scale: [0.5, 1, 0.9, 0.3]
              }}
              transition={{ 
                duration: 0.75, 
                delay: drop.delay, 
                ease: "easeIn" 
              }}
              className="absolute z-30 pointer-events-none transform -translate-x-1/2"
            >
              {/* Hydration Rain Drop SVG */}
              <svg width={drop.size} height={drop.size * 1.4} viewBox="0 0 16 22" className="drop-shadow-xs">
                <path 
                  d="M 8 1 C 8 1 1 10 1 15 A 7 7 0 0 0 15 15 C 15 10 8 1 8 1 Z" 
                  fill="#38BDF8" 
                  opacity="0.9"
                />
                <circle cx="6" cy="13" r="1.8" fill="#FFFFFF" opacity="0.8" />
              </svg>
            </motion.div>
          ))}
        </AnimatePresence>

        {/* Hydration Ripple FX & Banner */}
        <AnimatePresence>
          {isHydrating && (
            <>
              <motion.div
                initial={{ scale: 0.3, opacity: 0.9 }}
                animate={{ scale: 1.8, opacity: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.9, repeat: 1 }}
                className="absolute bottom-6 left-1/2 -translate-x-1/2 w-28 h-7 rounded-full border-2 border-sky-400 bg-sky-400/20 pointer-events-none z-10"
              />
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.25 }}
                className="absolute bottom-28 left-1/2 -translate-x-1/2 z-30 pointer-events-none font-bold font-mono text-xs text-[#0080FF] bg-white/95 dark:bg-[#121214]/95 border border-[#38BDF8] px-3 py-1 rounded-full shadow-lg flex items-center gap-1.5"
              >
                <span className="text-sm">💧</span>
                <span>{hydrationMessage}</span>
              </motion.div>
            </>
          )}
        </AnimatePresence>

        {/* Stage-Specific Escalating Nature Celebration Particles */}
        <AnimatePresence>
          {celebrationMilestone && celebrationParticles.map((p, idx) => {
            const motif = celebrationMilestone.motif;

            if (motif === 'sprouts') {
              // Stage 1 (3 Growth): Emerald leaves rising softly from soil toward sky
              return (
                <motion.div
                  key={p.id}
                  initial={{ left: `${p.x}%`, top: '86%', opacity: 0, scale: 0.4, rotate: p.rotation }}
                  animate={{
                    left: `${p.x + p.driftX * 0.4}%`,
                    top: `${16 + (idx % 5) * 12}%`,
                    opacity: [0, 1, 1, 0],
                    scale: [0.5, 1.15, 0.85],
                    rotate: p.rotation + 45
                  }}
                  transition={{ duration: 2.8, delay: p.delay, ease: 'easeOut' }}
                  className="absolute z-40 pointer-events-none"
                >
                  <svg width={p.size + 4} height={p.size + 4} viewBox="0 0 20 20">
                    <path d="M10 18 C4 13, 3 5, 10 2 C17 5, 16 13, 10 18 Z" fill={p.color} />
                  </svg>
                </motion.div>
              );
            }

            if (motif === 'butterflies') {
              // Stage 2 (7 Growth): Fluttering twin-wing sky butterflies gliding across stage
              return (
                <motion.div
                  key={p.id}
                  initial={{ left: `${idx % 2 === 0 ? 5 : 92}%`, top: `${p.y}%`, opacity: 0, scale: 0.5 }}
                  animate={{
                    left: `${idx % 2 === 0 ? 85 - (idx % 4) * 10 : 12 + (idx % 4) * 10}%`,
                    top: `${Math.max(12, p.y - 24)}%`,
                    opacity: [0, 1, 1, 0],
                    scale: [0.6, 1.1, 0.95, 0.7]
                  }}
                  transition={{ duration: 3.1, delay: p.delay, ease: 'easeInOut' }}
                  className="absolute z-40 pointer-events-none"
                >
                  <svg width={p.size + 6} height={p.size + 4} viewBox="0 0 24 18">
                    <path d="M12 9 C7 1, 1 3, 3 9 C1 13, 7 16, 12 10 Z" fill={p.color} opacity="0.92" />
                    <path d="M12 9 C17 1, 23 3, 21 9 C23 13, 17 16, 12 10 Z" fill={p.color} opacity="0.85" />
                  </svg>
                </motion.div>
              );
            }

            if (motif === 'fireflies') {
              // Stage 3 (15 Growth): Warm golden ascending firefly orbs
              return (
                <motion.div
                  key={p.id}
                  initial={{ left: `${p.x}%`, top: `${65 + (idx % 4) * 7}%`, opacity: 0, scale: 0.3 }}
                  animate={{
                    left: `${p.x + p.driftX * 0.7}%`,
                    top: `${14 + (idx % 6) * 10}%`,
                    opacity: [0, 1, 0.55, 1, 0],
                    scale: [0.5, 1.35, 0.9, 1.2, 0.4]
                  }}
                  transition={{ duration: 3.4, delay: p.delay, ease: 'easeInOut' }}
                  style={{
                    width: `${p.size * 0.85}px`,
                    height: `${p.size * 0.85}px`,
                    backgroundColor: p.color,
                    boxShadow: `0 0 10px ${p.color}`
                  }}
                  className="absolute z-40 pointer-events-none rounded-full"
                />
              );
            }

            if (motif === 'breeze') {
              // Stage 4 (30 Growth): Sweeping emerald-teal breeze leaves curving across the canopy
              return (
                <motion.div
                  key={p.id}
                  initial={{ left: '-6%', top: `${18 + (idx % 6) * 11}%`, opacity: 0, rotate: 0 }}
                  animate={{
                    left: '104%',
                    top: `${Math.max(10, 18 + (idx % 6) * 11 + p.driftX * 0.6)}%`,
                    opacity: [0, 1, 1, 0],
                    rotate: p.rotation + 270
                  }}
                  transition={{ duration: 2.7, delay: p.delay, ease: 'easeOut' }}
                  className="absolute z-40 pointer-events-none"
                >
                  <svg width={p.size + 4} height={p.size} viewBox="0 0 22 14">
                    <path d="M2 7 C8 1, 16 1, 20 7 C16 13, 8 13, 2 7 Z" fill={p.color} />
                  </svg>
                </motion.div>
              );
            }

            if (motif === 'petals') {
              // Stage 5 (60 Growth): Blossom petal cascade drifting downward through canopy
              return (
                <motion.div
                  key={p.id}
                  initial={{ left: `${p.x}%`, top: '-6%', opacity: 0, scale: 0.5, rotate: p.rotation }}
                  animate={{
                    left: `${p.x + Math.sin(idx) * 14}%`,
                    top: `${p.y + 28}%`,
                    opacity: [0, 1, 1, 0.8, 0],
                    scale: [0.6, 1.25, 1, 0.8],
                    rotate: p.rotation + 320
                  }}
                  transition={{ duration: 3.4, delay: p.delay, ease: 'easeOut' }}
                  className="absolute z-40 pointer-events-none"
                >
                  <svg width={p.size + 4} height={p.size + 4} viewBox="0 0 20 20">
                    <path d="M10 2 C15 5, 16 13, 10 18 C4 13, 5 5, 10 2 Z" fill={p.color} />
                  </svg>
                </motion.div>
              );
            }

            // Stage 6 (100 Growth): Aurora Mastery 4-point crown stars & golden spores
            return (
              <motion.div
                key={p.id}
                initial={{ left: `${p.x}%`, top: `${p.y}%`, opacity: 0, scale: 0.2, rotate: 0 }}
                animate={{
                  left: `${p.x + p.driftX * 0.5}%`,
                  top: `${Math.max(8, p.y - 22)}%`,
                  opacity: [0, 1, 1, 0.85, 0],
                  scale: [0.4, 1.45, 1.1, 0.5],
                  rotate: p.rotation + 180
                }}
                transition={{ duration: 3.6, delay: p.delay, ease: 'easeOut' }}
                className="absolute z-40 pointer-events-none"
              >
                <svg width={p.size + 5} height={p.size + 5} viewBox="0 0 24 24">
                  <path
                    d="M12 2 Q12 12 22 12 Q12 12 12 22 Q12 12 2 12 Q12 12 12 2 Z"
                    fill={p.color}
                  />
                </svg>
              </motion.div>
            );
          })}
        </AnimatePresence>

        {/* Stage-Adapted Milestone Celebration Pop-up Banner */}
        <AnimatePresence>
          {celebrationMilestone && (
            <motion.div
              initial={{ opacity: 0, scale: 0.84, y: -15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.88, y: -10 }}
              transition={{ type: "spring", stiffness: 380, damping: 26 }}
              className={`absolute top-14 left-3 right-3 z-40 bg-gradient-to-r ${celebrationMilestone.bannerGradient} text-white p-3 rounded-2xl shadow-xl border border-white/40 flex items-center justify-between gap-2.5 pointer-events-auto`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-10 h-10 rounded-full bg-white/20 backdrop-blur-xs flex items-center justify-center text-xl shrink-0 shadow-inner animate-bounce">
                  {celebrationMilestone.badgeEmoji}
                </div>
                <div className="min-w-0 space-y-0.5">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-[10px] font-mono font-bold uppercase tracking-wider bg-black/20 px-2 py-0.5 rounded-full text-white">
                      {celebrationMilestone.celebrationHeadline}
                    </span>
                    <span className="text-[11px] font-mono font-semibold text-white/95">
                      {celebrationMilestone.targetTasks} Growth
                    </span>
                  </div>
                  <h4 className="font-sans font-bold text-xs sm:text-sm leading-tight text-white truncate">
                    {celebrationMilestone.stageName}
                  </h4>
                  <p className="text-[11px] text-white/90 leading-tight">
                    {celebrationMilestone.unlockedMessage}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setCelebrationMilestone(null)}
                className="w-7 h-7 rounded-full bg-white/15 hover:bg-white/30 flex items-center justify-center text-white cursor-pointer shrink-0 transition-colors"
                aria-label="Dismiss celebration"
              >
                <X className="w-4 h-4" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* The Growth Visual Tree / Plant with Left Height Ruler extending all the way to top of tile */}
        <div 
          className="absolute inset-x-0 top-0 bottom-12 flex justify-center pointer-events-none z-10"
        >
          <svg width="360" height="370" viewBox="0 0 360 370" className={`w-full h-full max-w-[370px] ${theme === 'dark' ? "drop-shadow-[0_0_18px_rgba(0,128,255,0.25)]" : "drop-shadow-[0_4px_12px_rgba(0,128,255,0.18)]"}`}>
            <defs>
              {/* Organic Trunk Wood Gradients */}
              <linearGradient id="botanicalTrunkLight" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#432818" />
                <stop offset="45%" stopColor="#6F4E37" />
                <stop offset="80%" stopColor="#85583E" />
                <stop offset="100%" stopColor="#432818" />
              </linearGradient>
              <linearGradient id="botanicalTrunkDark" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#0B1B2B" />
                <stop offset="40%" stopColor="#133A5C" />
                <stop offset="85%" stopColor="#1E527F" />
                <stop offset="100%" stopColor="#0B1B2B" />
              </linearGradient>

              {/* Organic Canopy Gradients with HBW Palette */}
              <linearGradient id="botanicalCanopyLight" x1="0" y1="1" x2="0" y2="0">
                <stop offset="0%" stopColor="#1E8236" />
                <stop offset="35%" stopColor="#28A745" />
                <stop offset="70%" stopColor="#34C759" />
                <stop offset="100%" stopColor="#4ADE80" />
              </linearGradient>
              <linearGradient id="botanicalCanopyDark" x1="0" y1="1" x2="0" y2="0">
                <stop offset="0%" stopColor="#004D99" />
                <stop offset="40%" stopColor="#0066CC" />
                <stop offset="75%" stopColor="#0080FF" />
                <stop offset="100%" stopColor="#38BDF8" />
              </linearGradient>

              {/* Soft Soil Mound Gradient */}
              <linearGradient id="soilLight" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#34C759" stopOpacity="0.4" />
                <stop offset="40%" stopColor="#62929E" />
                <stop offset="100%" stopColor="#3F5E6B" />
              </linearGradient>
              <linearGradient id="soilDark" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#0080FF" stopOpacity="0.35" />
                <stop offset="45%" stopColor="#0A1C2E" />
                <stop offset="100%" stopColor="#050E18" />
              </linearGradient>

              {/* Milestone Celebration Radial Aura */}
              <radialGradient id="milestoneAura" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#0080FF" stopOpacity="0.5" />
                <stop offset="35%" stopColor="#34C759" stopOpacity="0.32" />
                <stop offset="70%" stopColor="#38BDF8" stopOpacity="0.15" />
                <stop offset="100%" stopColor="#0080FF" stopOpacity="0" />
              </radialGradient>
            </defs>

            {/* === ONE SIMPLE MILESTONE LINE (Positioned slightly lower than Habit Energy label) === */}
            {!isMastered ? (
              <g>
                {/* Horizontal milestone target guideline */}
                <line 
                  x1="20" 
                  y1={targetMilestoneY} 
                  x2="340" 
                  y2={targetMilestoneY} 
                  stroke="#0080FF" 
                  strokeWidth="1.5" 
                  strokeDasharray="4 4" 
                  opacity={theme === 'dark' ? 0.75 : 0.6} 
                />

                {/* Left accent pip */}
                <circle 
                  cx="24" 
                  cy={targetMilestoneY} 
                  r="3.5" 
                  fill="#0080FF" 
                />

                {/* Right accent pip */}
                <circle 
                  cx="336" 
                  cy={targetMilestoneY} 
                  r="3.5" 
                  fill="#0080FF" 
                />

                {/* Milestone label with clear Growth target */}
                <text 
                  x="180" 
                  y={targetMilestoneY - 6} 
                  fontSize="11" 
                  fontFamily="'Poppins', sans-serif" 
                  fontWeight="bold" 
                  fill="#0080FF"
                  textAnchor="middle"
                  className="select-none tracking-wide"
                >
                  {tasksRemaining} GROWTH LEFT TO MILESTONE: {currentMilestone.targetTasks} ({currentMilestone.stageName?.toUpperCase()})
                </text>
              </g>
            ) : (
              <g>
                <line 
                  x1="20" 
                  y1={targetMilestoneY} 
                  x2="340" 
                  y2={targetMilestoneY} 
                  stroke="#34C759" 
                  strokeWidth="1.5" 
                  strokeDasharray="4 4" 
                  opacity={theme === 'dark' ? 0.75 : 0.6} 
                />
                <circle cx="24" cy={targetMilestoneY} r="3.5" fill="#34C759" />
                <circle cx="336" cy={targetMilestoneY} r="3.5" fill="#34C759" />
                <text 
                  x="180" 
                  y={targetMilestoneY - 6} 
                  fontSize="11" 
                  fontFamily="'Poppins', sans-serif" 
                  fontWeight="bold" 
                  fill="#34C759"
                  textAnchor="middle"
                  className="select-none tracking-wide"
                >
                  MILESTONE REACHED: 100+ GROWTH FLOURISHING GROVE 🌟
                </text>
              </g>
            )}

            {/* === ARTISTIC BOTANICAL PLANT ILLUSTRATION (NO GEOMETRIC SHAPES) === */}

            {/* Natural Organic Ground Mound */}
            <path 
              d="M 28 335 C 80 320, 135 316, 195 316 C 255 316, 310 320, 356 335 C 360 354, 340 365, 195 365 C 50 365, 30 354, 28 335 Z" 
              fill={theme === 'dark' ? "url(#soilDark)" : "url(#soilLight)"} 
            />
            {/* Organic moss & grass layer */}
            <path 
              d="M 46 335 C 90 323, 140 320, 195 320 C 250 320, 300 323, 344 335 C 325 342, 265 345, 195 345 C 125 345, 65 342, 46 335 Z" 
              fill={theme === 'dark' ? "#0A3B66" : "#A7D7C5"} 
              opacity="0.8" 
            />
            {/* Grass tufts around trunk roots */}
            <path 
              d="M 166 330 Q 162 320 158 316 Q 164 322 168 329 Q 172 318 175 314 Q 175 322 173 331 Z" 
              fill={theme === 'dark' ? "#38BDF8" : "#2E7D32"} 
              opacity="0.85" 
            />
            <path 
              d="M 218 331 Q 222 320 226 315 Q 222 323 220 331 Q 225 319 230 316 Q 226 324 224 332 Z" 
              fill={theme === 'dark' ? "#38BDF8" : "#2E7D32"} 
              opacity="0.85" 
            />

            {/* Milestone Celebration Escalating Radial Aura & Expanding Burst Rings */}
            {celebrationMilestone && (
              <g className="pointer-events-none">
                {/* Pulsing Stage-Colored Radial Aura */}
                <circle 
                  cx="195" 
                  cy={foliageCenterY} 
                  r={celebrationMilestone.targetTasks >= 60 ? '125' : '98'} 
                  fill={celebrationMilestone.accentHex}
                  opacity="0.18"
                  className="animate-pulse" 
                />
                <circle 
                  cx="195" 
                  cy={foliageCenterY} 
                  r={celebrationMilestone.targetTasks >= 30 ? '82' : '64'} 
                  fill="none"
                  stroke={celebrationMilestone.accentHex}
                  strokeWidth="2"
                  opacity="0.45"
                  className="animate-ping"
                />
                {celebrationMilestone.targetTasks >= 15 && (
                  <circle 
                    cx="195" 
                    cy={foliageCenterY} 
                    r="112" 
                    fill="none"
                    stroke={celebrationMilestone.particleColors[0]}
                    strokeWidth="1.5"
                    strokeDasharray="6 6"
                    opacity="0.45"
                  />
                )}
                <circle 
                  cx="195" 
                  cy={plantTipY - 8} 
                  r="36" 
                  fill={celebrationMilestone.accentHex} 
                  opacity="0.26" 
                  className="animate-ping" 
                />

                {/* Celebratory 4-Point Star Sparkles */}
                <g className="animate-bounce">
                  {/* Star 1 (Left Top) */}
                  <path 
                    d={`M 148 ${foliageCenterY - 32} Q 148 ${foliageCenterY - 26} 154 ${foliageCenterY - 26} Q 148 ${foliageCenterY - 26} 148 ${foliageCenterY - 20} Q 148 ${foliageCenterY - 26} 142 ${foliageCenterY - 26} Q 148 ${foliageCenterY - 26} 148 ${foliageCenterY - 32} Z`} 
                    fill="#FFD700" 
                  />
                  {/* Star 2 (Right Top) */}
                  <path 
                    d={`M 242 ${foliageCenterY - 28} Q 242 ${foliageCenterY - 22} 248 ${foliageCenterY - 22} Q 242 ${foliageCenterY - 22} 242 ${foliageCenterY - 16} Q 242 ${foliageCenterY - 22} 236 ${foliageCenterY - 22} Q 242 ${foliageCenterY - 22} 242 ${foliageCenterY - 28} Z`} 
                    fill="#FFD700" 
                  />
                  {/* Star 3 (Apex Sparkle) */}
                  <path 
                    d={`M 195 ${plantTipY - 36} Q 195 ${plantTipY - 28} 203 ${plantTipY - 28} Q 195 ${plantTipY - 28} 195 ${plantTipY - 20} Q 195 ${plantTipY - 28} 187 ${plantTipY - 28} Q 195 ${plantTipY - 28} 195 ${plantTipY - 36} Z`} 
                    fill="#FFF" 
                  />
                  {/* Star 4 (Lower Left) */}
                  <path 
                    d={`M 136 ${trunkTopY + 12} Q 136 ${trunkTopY + 16} 140 ${trunkTopY + 16} Q 136 ${trunkTopY + 16} 136 ${trunkTopY + 20} Q 136 ${trunkTopY + 16} 132 ${trunkTopY + 16} Q 136 ${trunkTopY + 16} 136 ${trunkTopY + 12} Z`} 
                    fill="#38BDF8" 
                  />
                  {/* Star 5 (Lower Right) */}
                  <path 
                    d={`M 254 ${trunkTopY + 14} Q 254 ${trunkTopY + 18} 258 ${trunkTopY + 18} Q 254 ${trunkTopY + 18} 254 ${trunkTopY + 22} Q 254 ${trunkTopY + 18} 250 ${trunkTopY + 18} Q 254 ${trunkTopY + 18} 254 ${trunkTopY + 14} Z`} 
                    fill="#34C759" 
                  />
                </g>
              </g>
            )}

            {/* STAGE 0: Organically Sprouting Seedling (0 to 2 Clouds - Pre-Milestone 1) */}
            {individualEnergy < 3 && (
              <g>
                {/* Tender curved green stem */}
                <path 
                  d="M 193 330 C 193 315 194 305 195 295 C 196 305 197 315 197 330 Z" 
                  fill={theme === 'dark' ? "#38BDF8" : "#34C759"} 
                />
                {/* Left cotyledon baby leaf */}
                <path 
                  d="M 195 300 C 176 296 166 280 176 272 C 188 270 194 286 195 300 Z" 
                  fill={theme === 'dark' ? "#0080FF" : "#34C759"} 
                />
                <path 
                  d="M 195 300 Q 184 285 178 275" 
                  stroke="rgba(255,255,255,0.6)" 
                  strokeWidth="1" 
                  fill="none" 
                />
                {/* Right cotyledon baby leaf */}
                <path 
                  d="M 195 300 C 214 296 224 280 214 272 C 202 270 196 286 195 300 Z" 
                  fill={theme === 'dark' ? "#38BDF8" : "#22C55E"} 
                />
                <path 
                  d="M 195 300 Q 206 285 212 275" 
                  stroke="rgba(255,255,255,0.6)" 
                  strokeWidth="1" 
                  fill="none" 
                />
                {/* Delicate unfurling center shoot */}
                <path 
                  d="M 195 295 C 193 286, 194 280, 195 275 C 196 280, 197 286, 195 295 Z" 
                  fill={theme === 'dark' ? "#BAE6FD" : "#86EFAC"} 
                />
                {/* Glistening morning dewdrop */}
                <circle cx="178" cy="275" r="2" fill="#fff" opacity="0.95" className="animate-pulse" />
                <circle cx="212" cy="275" r="1.8" fill="#fff" opacity="0.95" />
              </g>
            )}

            {/* STAGE 1: Milestone 1 & 2 "First Sprout" to "Active Seedling" (3 to 14 Clouds) */}
            {individualEnergy >= 3 && individualEnergy < 15 && (
              <g>
                {/* Visible Organic Root Anchors (Sprouts into the soil when Milestone 1 is reached) */}
                <g opacity="0.9">
                  {/* Left Anchor Root */}
                  <path 
                    d="M 192 332 Q 180 340 166 345" 
                    stroke={theme === 'dark' ? "#0284C7" : "#558B2F"} 
                    strokeWidth="2.4" 
                    strokeLinecap="round" 
                    fill="none" 
                  />
                  <path 
                    d="M 182 338 Q 174 345 160 348" 
                    stroke={theme === 'dark' ? "#38BDF8" : "#7CB342"} 
                    strokeWidth="1.4" 
                    strokeLinecap="round" 
                    fill="none" 
                  />
                  {/* Right Anchor Root */}
                  <path 
                    d="M 198 332 Q 210 340 224 345" 
                    stroke={theme === 'dark' ? "#0284C7" : "#558B2F"} 
                    strokeWidth="2.4" 
                    strokeLinecap="round" 
                    fill="none" 
                  />
                  <path 
                    d="M 208 338 Q 216 345 230 348" 
                    stroke={theme === 'dark' ? "#38BDF8" : "#7CB342"} 
                    strokeWidth="1.4" 
                    strokeLinecap="round" 
                    fill="none" 
                  />
                </g>

                {/* Graceful curved botanical stalk with natural taper */}
                <path 
                  d={`M 191 332 
                      C 192 310, ${193 + Math.sin(individualEnergy * 0.4) * 2} ${(332 + trunkTopY) / 2}, 194 ${trunkTopY} 
                      L 196 ${trunkTopY} 
                      C ${197 + Math.sin(individualEnergy * 0.4) * 2} ${(332 + trunkTopY) / 2}, 198 310, 199 332 Z`} 
                  fill={theme === 'dark' ? "#38BDF8" : "#2E7D32"} 
                />

                {/* Lower Left Broad Primary Leaf (Metamorphosed shape) */}
                <path 
                  d={`M 193 ${(332 + trunkTopY * 2) / 3 + 8} 
                      C 168 ${(332 + trunkTopY * 2) / 3}, 152 ${(332 + trunkTopY * 2) / 3 - 12}, 156 ${(332 + trunkTopY * 2) / 3 - 26} 
                      C 170 ${(332 + trunkTopY * 2) / 3 - 18}, 184 ${(332 + trunkTopY * 2) / 3 - 6}, 193 ${(332 + trunkTopY * 2) / 3 + 4} Z`} 
                  fill={theme === 'dark' ? "#0080FF" : "#388E3C"} 
                />
                <path 
                  d={`M 193 ${(332 + trunkTopY * 2) / 3 + 6} Q 170 ${(332 + trunkTopY * 2) / 3 - 8} 158 ${(332 + trunkTopY * 2) / 3 - 22}`} 
                  stroke="rgba(255,255,255,0.6)" 
                  strokeWidth="1.2" 
                  fill="none" 
                />
                {/* Dewdrop on Lower Left Leaf Tip */}
                <circle cx="157" cy={(332 + trunkTopY * 2) / 3 - 24} r="2.2" fill="#fff" opacity="0.95" className="animate-pulse" />

                {/* Lower Right Broad Primary Leaf (Metamorphosed shape) */}
                <path 
                  d={`M 197 ${(332 + trunkTopY) / 2 + 10} 
                      C 222 ${(332 + trunkTopY) / 2 + 2}, 238 ${(332 + trunkTopY) / 2 - 10}, 234 ${(332 + trunkTopY) / 2 - 24} 
                      C 220 ${(332 + trunkTopY) / 2 - 16}, 206 ${(332 + trunkTopY) / 2 - 4}, 197 ${(332 + trunkTopY) / 2 + 6} Z`} 
                  fill={theme === 'dark' ? "#0284C7" : "#43A047"} 
                />
                <path 
                  d={`M 197 ${(332 + trunkTopY) / 2 + 8} Q 220 ${(332 + trunkTopY) / 2 - 6} 232 ${(332 + trunkTopY) / 2 - 20}`} 
                  stroke="rgba(255,255,255,0.6)" 
                  strokeWidth="1.2" 
                  fill="none" 
                />
                {/* Dewdrop on Lower Right Leaf Tip */}
                <circle cx="233" cy={(332 + trunkTopY) / 2 - 22} r="2.2" fill="#fff" opacity="0.95" />

                {/* Secondary Mid-Tier Leaves (Emerge when Milestone 2 reached: 7+ Clouds) */}
                {individualEnergy >= 7 && (
                  <g>
                    {/* Mid Left Leaf */}
                    <path 
                      d={`M 193 ${(332 + trunkTopY * 3) / 4 + 2} 
                          C 176 ${(332 + trunkTopY * 3) / 4 - 4}, 166 ${(332 + trunkTopY * 3) / 4 - 14}, 170 ${(332 + trunkTopY * 3) / 4 - 24} 
                          C 180 ${(332 + trunkTopY * 3) / 4 - 16}, 188 ${(332 + trunkTopY * 3) / 4 - 6}, 193 ${(332 + trunkTopY * 3) / 4} Z`} 
                      fill={theme === 'dark' ? "#38BDF8" : "#4CAF50"} 
                    />
                    <path 
                      d={`M 193 ${(332 + trunkTopY * 3) / 4 + 1} Q 178 ${(332 + trunkTopY * 3) / 4 - 10} 171 ${(332 + trunkTopY * 3) / 4 - 21}`} 
                      stroke="rgba(255,255,255,0.6)" 
                      strokeWidth="1" 
                      fill="none" 
                    />

                    {/* Mid Right Leaf */}
                    <path 
                      d={`M 197 ${(332 + trunkTopY * 3) / 4 + 4} 
                          C 214 ${(332 + trunkTopY * 3) / 4 - 2}, 224 ${(332 + trunkTopY * 3) / 4 - 12}, 220 ${(332 + trunkTopY * 3) / 4 - 22} 
                          C 210 ${(332 + trunkTopY * 3) / 4 - 14}, 202 ${(332 + trunkTopY * 3) / 4 - 4}, 197 ${(332 + trunkTopY * 3) / 4 + 2} Z`} 
                      fill={theme === 'dark' ? "#60A5FA" : "#66BB6A"} 
                    />
                    <path 
                      d={`M 197 ${(332 + trunkTopY * 3) / 4 + 3} Q 212 ${(332 + trunkTopY * 3) / 4 - 8} 219 ${(332 + trunkTopY * 3) / 4 - 19}`} 
                      stroke="rgba(255,255,255,0.6)" 
                      strokeWidth="1" 
                      fill="none" 
                    />
                  </g>
                )}

                {/* Upper Sprout Foliage Crown */}
                <path 
                  d={`M 195 ${trunkTopY + 4} 
                      C 178 ${trunkTopY - 10}, 172 ${plantTipY + 8}, 186 ${plantTipY} 
                      C 192 ${plantTipY - 8}, 198 ${plantTipY - 8}, 204 ${plantTipY} 
                      C 218 ${plantTipY + 8}, 212 ${trunkTopY - 10}, 195 ${trunkTopY + 4} Z`} 
                  fill={theme === 'dark' ? "#38BDF8" : "#4CAF50"} 
                />
                {/* Apex Leaf Shoot reaching up towards top milestone */}
                <path 
                  d={`M 195 ${plantTipY + 6} C 192 ${plantTipY - 4}, 193 ${plantTipY - 14}, 195 ${plantTipY - 20} C 197 ${plantTipY - 14}, 198 ${plantTipY - 4}, 195 ${plantTipY + 6} Z`} 
                  fill={theme === 'dark' ? "#BAE6FD" : "#81C784"} 
                />
                <circle cx="195" cy={plantTipY - 18} r="2.2" fill="#fff" opacity="0.9" className="animate-ping" />
              </g>
            )}

            {/* STAGES 2, 3, 4 & 5: Established Botanical Tree (15+ Clouds or Streak >= 4) */}
            {(individualEnergy >= 15 || streak >= 4) && (
              <g>
                {/* Organic Trunk with Root Flares & Contours */}
                <path 
                  d={`M 183 333 
                      C 186 320, ${189 + Math.sin(individualEnergy * 0.3) * 3} ${(333 + trunkTopY) / 2}, 192 ${trunkTopY} 
                      L 198 ${trunkTopY} 
                      C ${201 + Math.sin(individualEnergy * 0.3) * 3} ${(333 + trunkTopY) / 2}, 204 320, 207 333 
                      C 200 334, 190 334, 183 333 Z`} 
                  fill={theme === 'dark' ? "url(#botanicalTrunkDark)" : "url(#botanicalTrunkLight)"} 
                />
                {/* Bark Wood Contour Shadow Line */}
                <path 
                  d={`M 186 331 C 188 320, ${191 + Math.sin(individualEnergy * 0.3) * 3} ${(331 + trunkTopY) / 2}, 193 ${trunkTopY}`} 
                  stroke={theme === 'dark' ? "rgba(0,0,0,0.4)" : "rgba(0,0,0,0.22)"} 
                  strokeWidth="1.6" 
                  fill="none" 
                />

                {/* Left Branch */}
                <path 
                  d={`M 192 ${(333 + trunkTopY * 2) / 3 + 4} 
                      C 174 ${(333 + trunkTopY * 2) / 3 - 2}, 158 ${(333 + trunkTopY * 2) / 3 - 10}, 142 ${(333 + trunkTopY * 2) / 3 - 22} 
                      C 152 ${(333 + trunkTopY * 2) / 3 - 16}, 170 ${(333 + trunkTopY * 2) / 3 - 10}, 193 ${(333 + trunkTopY * 2) / 3 - 4} Z`} 
                  fill={theme === 'dark' ? "#133A5C" : "#5A3E2B"} 
                />

                {/* Right Branch */}
                <path 
                  d={`M 197 ${(333 + trunkTopY) / 2 + 4} 
                      C 216 ${(333 + trunkTopY) / 2 - 2}, 232 ${(333 + trunkTopY) / 2 - 10}, 250 ${(333 + trunkTopY) / 2 - 22} 
                      C 240 ${(333 + trunkTopY) / 2 - 16}, 222 ${(333 + trunkTopY) / 2 - 10}, 198 ${(333 + trunkTopY) / 2 - 4} Z`} 
                  fill={theme === 'dark' ? "#133A5C" : "#5A3E2B"} 
                />

                {/* Left Branch Foliage: Clustered Botanical Leaves */}
                <g transform={`translate(142, ${(333 + trunkTopY * 2) / 3 - 22})`}>
                  {/* Leaf 1 (top-left) */}
                  <path d="M 0 0 C -12 -6, -20 -18, -14 -24 C -8 -22, -2 -12, 0 0 Z" fill={theme === 'dark' ? "#38BDF8" : "#2E7D32"} />
                  <path d="M 0 0 Q -10 -12 -14 -22" stroke="rgba(255,255,255,0.4)" strokeWidth="0.8" fill="none" />
                  {/* Leaf 2 (lateral-left) */}
                  <path d="M 0 0 C -14 4, -26 2, -26 -6 C -20 -10, -8 -4, 0 0 Z" fill={theme === 'dark' ? "#0080FF" : "#388E3C"} />
                  <path d="M 0 0 Q -14 2 -24 -5" stroke="rgba(255,255,255,0.4)" strokeWidth="0.8" fill="none" />
                  {/* Leaf 3 (upright) */}
                  <path d="M 0 0 C -4 -12, -4 -24, 4 -26 C 10 -22, 6 -10, 0 0 Z" fill={theme === 'dark' ? "#60A5FA" : "#4CAF50"} />
                  <path d="M 0 0 Q 0 -14 3 -24" stroke="rgba(255,255,255,0.4)" strokeWidth="0.8" fill="none" />
                  {/* Leaf 4 (downward-left) */}
                  <path d="M 0 0 C -8 10, -18 14, -20 8 C -18 2, -10 -2, 0 0 Z" fill={theme === 'dark' ? "#0284C7" : "#1B5E20"} opacity="0.9" />
                </g>

                {/* Right Branch Foliage: Clustered Botanical Leaves */}
                <g transform={`translate(250, ${(333 + trunkTopY) / 2 - 22})`}>
                  {/* Leaf 1 (top-right) */}
                  <path d="M 0 0 C 12 -6, 20 -18, 14 -24 C 8 -22, 2 -12, 0 0 Z" fill={theme === 'dark' ? "#38BDF8" : "#2E7D32"} />
                  <path d="M 0 0 Q 10 -12 14 -22" stroke="rgba(255,255,255,0.4)" strokeWidth="0.8" fill="none" />
                  {/* Leaf 2 (lateral-right) */}
                  <path d="M 0 0 C 14 4, 26 2, 26 -6 C 20 -10, 8 -4, 0 0 Z" fill={theme === 'dark' ? "#0080FF" : "#388E3C"} />
                  <path d="M 0 0 Q 14 2 24 -5" stroke="rgba(255,255,255,0.4)" strokeWidth="0.8" fill="none" />
                  {/* Leaf 3 (upright) */}
                  <path d="M 0 0 C 4 -12, 4 -24, -4 -26 C -10 -22, -6 -10, 0 0 Z" fill={theme === 'dark' ? "#60A5FA" : "#4CAF50"} />
                  <path d="M 0 0 Q 0 -14 -3 -24" stroke="rgba(255,255,255,0.4)" strokeWidth="0.8" fill="none" />
                  {/* Leaf 4 (downward-right) */}
                  <path d="M 0 0 C 8 10, 18 14, 20 8 C 18 2, 10 -2, 0 0 Z" fill={theme === 'dark' ? "#0284C7" : "#1B5E20"} opacity="0.9" />
                </g>

                {/* Main Crown: Organic Billowing Foliage Clouds (Layer 1 - Deep Volume Shadow) */}
                <path 
                  d={`M ${195 - canopyW * 0.75} ${foliageCenterY + 12} 
                      C ${195 - canopyW * 1.05} ${foliageCenterY + 2}, ${195 - canopyW * 0.95} ${foliageCenterY - canopyH * 0.5}, ${195 - canopyW * 0.55} ${foliageCenterY - canopyH * 0.8} 
                      C ${195 - canopyW * 0.28} ${plantTipY - 8}, ${195 + canopyW * 0.28} ${plantTipY - 8}, ${195 + canopyW * 0.55} ${foliageCenterY - canopyH * 0.8} 
                      C ${195 + canopyW * 0.95} ${foliageCenterY - canopyH * 0.5}, ${195 + canopyW * 1.05} ${foliageCenterY + 2}, ${195 + canopyW * 0.75} ${foliageCenterY + 12} 
                      C ${195 + canopyW * 0.4} ${foliageCenterY + canopyH * 0.45}, ${195 - canopyW * 0.4} ${foliageCenterY + canopyH * 0.45}, ${195 - canopyW * 0.75} ${foliageCenterY + 12} Z`} 
                  fill={theme === 'dark' ? "#052238" : "#1B4D2E"} 
                  opacity="0.95" 
                />

                {/* Main Crown: Organic Mid-tone Foliage (Layer 2) */}
                <path 
                  d={`M ${195 - canopyW * 0.65} ${foliageCenterY + 8} 
                      C ${195 - canopyW * 0.88} ${foliageCenterY - 2}, ${195 - canopyW * 0.78} ${foliageCenterY - canopyH * 0.45}, ${195 - canopyW * 0.42} ${foliageCenterY - canopyH * 0.7} 
                      C ${195 - canopyW * 0.16} ${plantTipY - 2}, ${195 + canopyW * 0.16} ${plantTipY - 2}, ${195 + canopyW * 0.42} ${foliageCenterY - canopyH * 0.7} 
                      C ${195 + canopyW * 0.78} ${foliageCenterY - canopyH * 0.45}, ${195 + canopyW * 0.88} ${foliageCenterY - 2}, ${195 + canopyW * 0.65} ${foliageCenterY + 8} 
                      C ${195 + canopyW * 0.3} ${foliageCenterY + canopyH * 0.35}, ${195 - canopyW * 0.3} ${foliageCenterY + canopyH * 0.35}, ${195 - canopyW * 0.65} ${foliageCenterY + 8} Z`} 
                  fill={theme === 'dark' ? "url(#botanicalCanopyDark)" : "url(#botanicalCanopyLight)"} 
                  opacity="0.98" 
                />

                {/* Main Crown: Sunlight Highlight Leaf Lobes (Layer 3) */}
                <path 
                  d={`M ${195 - canopyW * 0.35} ${plantTipY + 22} 
                      C ${195 - canopyW * 0.5} ${plantTipY + 6}, ${195 - canopyW * 0.35} ${plantTipY - 4}, ${195} ${plantTipY - 6} 
                      C ${195 + canopyW * 0.35} ${plantTipY - 4}, ${195 + canopyW * 0.5} ${plantTipY + 6}, ${195 + canopyW * 0.35} ${plantTipY + 22} 
                      C ${195 + canopyW * 0.15} ${plantTipY + 28}, ${195 - canopyW * 0.15} ${plantTipY + 28}, ${195 - canopyW * 0.35} ${plantTipY + 22} Z`} 
                  fill={theme === 'dark' ? "#38BDF8" : "#81C784"} 
                  opacity="0.85" 
                />

                {/* Apex Leaf Crest reaching toward top milestone */}
                <path 
                  d={`M 195 ${plantTipY + 8} C 188 ${plantTipY - 6}, 184 ${plantTipY - 14}, 195 ${plantTipY - 20} C 206 ${plantTipY - 14}, 202 ${plantTipY - 6}, 195 ${plantTipY + 8} Z`} 
                  fill={theme === 'dark' ? "#BAE6FD" : "#C8E6C9"} 
                />
                <path 
                  d={`M 195 ${plantTipY + 8} L 195 ${plantTipY - 16}`} 
                  stroke="rgba(255,255,255,0.7)" 
                  strokeWidth="1" 
                  fill="none" 
                />
                <circle cx="195" cy={plantTipY - 18} r="2.2" fill="#fff" className="animate-ping" />

                {/* STAGE 4 & 5: Full Bloom Blossoming Flowers (Milestone 5: 60+ Clouds or Streak >= 14) */}
                {(individualEnergy >= 60 || streak >= 14) && (
                  <g>
                    {/* Flower 1 - Left Crown */}
                    <g transform={`translate(${195 - canopyW * 0.35}, ${foliageCenterY - 10})`}>
                      {[0, 72, 144, 216, 288].map((angle) => (
                        <path key={angle} d="M 0 0 C -2.8 -4, -3.5 -8, 0 -10 C 3.5 -8, 2.8 -4, 0 0 Z" transform={`rotate(${angle})`} fill={theme === 'dark' ? "#F472B6" : "#FF69B4"} opacity="0.95" />
                      ))}
                      <circle cx="0" cy="0" r="2.4" fill="#FFD700" />
                    </g>
                    {/* Flower 2 - Right Crown */}
                    <g transform={`translate(${195 + canopyW * 0.38}, ${foliageCenterY - 6})`}>
                      {[0, 72, 144, 216, 288].map((angle) => (
                        <path key={angle} d="M 0 0 C -2.8 -4, -3.5 -8, 0 -10 C 3.5 -8, 2.8 -4, 0 0 Z" transform={`rotate(${angle})`} fill={theme === 'dark' ? "#F472B6" : "#FF69B4"} opacity="0.95" />
                      ))}
                      <circle cx="0" cy="0" r="2.4" fill="#FFD700" />
                    </g>
                    {/* Flower 3 - Apex Blossom (Milestone 5.5: 85+ Clouds or Streak >= 20) */}
                    {(individualEnergy >= 85 || streak >= 20) && (
                      <g transform={`translate(195, ${plantTipY + 12})`}>
                        {[0, 72, 144, 216, 288].map((angle) => (
                          <path key={angle} d="M 0 0 C -3.2 -5, -4 -9, 0 -11 C 4 -9, 3.2 -5, 0 0 Z" transform={`rotate(${angle})`} fill={theme === 'dark' ? "#FBCFE8" : "#FFF0F5"} opacity="0.98" />
                        ))}
                        <circle cx="0" cy="0" r="2.8" fill="#FFD700" />
                      </g>
                    )}
                    {/* Golden Pollen / Spores (Milestone 6: 100+ Clouds or Streak >= 30) */}
                    {(individualEnergy >= 100 || streak >= 30) && (
                      <g>
                        <circle cx={195 - canopyW * 0.5} cy={foliageCenterY - 24} r="2" fill="#FFD700" className="animate-ping" />
                        <circle cx={195 + canopyW * 0.5} cy={foliageCenterY - 28} r="2" fill="#FFD700" className="animate-pulse" />
                        <circle cx="195" cy={plantTipY - 24} r="2.5" fill="#FFD700" className="animate-ping" />
                      </g>
                    )}
                  </g>
                )}
              </g>
            )}

            {/* Dewdrop Water Droplets on Foliage (During Rainfall Hydration) */}
            {isHydrating && (
              <g>
                <path d={`M ${195 - 24} ${plantTipY + 16} C ${195 - 26} ${plantTipY + 19}, ${195 - 27} ${plantTipY + 21}, ${195 - 24} ${plantTipY + 23} C ${195 - 21} ${plantTipY + 21}, ${195 - 22} ${plantTipY + 19}, ${195 - 24} ${plantTipY + 16} Z`} fill="#38BDF8" className="animate-pulse" />
                <path d={`M ${195 + 26} ${plantTipY + 20} C ${195 + 24} ${plantTipY + 23}, ${195 + 23} ${plantTipY + 25}, ${195 + 26} ${plantTipY + 27} C ${195 + 29} ${plantTipY + 25}, ${195 + 28} ${plantTipY + 23}, ${195 + 26} ${plantTipY + 20} Z`} fill="#7DD3FC" className="animate-pulse" />
                <path d={`M 142 ${trunkTopY + 10} C 140 ${trunkTopY + 13}, 139 ${trunkTopY + 15}, 142 ${trunkTopY + 17} C 145 ${trunkTopY + 15}, 144 ${trunkTopY + 13}, 142 ${trunkTopY + 10} Z`} fill="#38BDF8" className="animate-ping" />
                <path d={`M 248 ${trunkTopY + 12} C 246 ${trunkTopY + 15}, 245 ${trunkTopY + 17}, 248 ${trunkTopY + 19} C 251 ${trunkTopY + 17}, 250 ${trunkTopY + 15}, 248 ${trunkTopY + 12} Z`} fill="#7DD3FC" className="animate-ping" />
              </g>
            )}
          </svg>
        </div>

        {/* One-Sentence Explanation on the empty blue space under the plant */}
        <div className="z-20 mt-auto w-full flex items-center justify-between gap-2.5 px-1 pt-1 pb-0.5">
          <p className={`text-center text-[12.5px] font-sans font-medium leading-tight flex-1 ${
            theme === 'dark' ? 'text-[#8E8E93]' : 'text-[#2C4F70]'
          }`}>
            {isWeekly ? 'Unlock clouds by completing weekly tasks - Click them to water plant and help it grow' : 'Unlock clouds by completing tasks - Click them to water plant and help it grow'}
          </p>
          <button
            type="button"
            onClick={() => setShowGrowthModal(true)}
            className="w-7 h-7 rounded-full bg-[#0080FF] hover:bg-[#0066CC] active:scale-90 text-white flex items-center justify-center transition-all shadow-xs cursor-pointer shrink-0"
            title="How to grow your tree guide"
            aria-label="How to grow your tree guide"
          >
            <Info className="w-4 h-4 text-white" />
          </button>
        </div>
      </div>

      {/* Temporary Post-Unlock Milestone & Streak Share Prompt (directly below visualization) */}
      <AnimatePresence>
        {recentShareMilestone && (() => {
          const stage = TASK_MILESTONES.find((m) => m.targetTasks === recentShareMilestone.targetTasks) || TASK_MILESTONES[0];
          const streakUnit = isWeekly
            ? recentShareMilestone.streakAtUnlock === 1 ? 'week' : 'weeks'
            : recentShareMilestone.streakAtUnlock === 1 ? 'day' : 'days';
          return (
            <motion.div
              key={`share-prompt-${recentShareMilestone.targetTasks}`}
              initial={{ opacity: 0, y: -8, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.98 }}
              transition={{ duration: 0.22, ease: 'easeOut' }}
              className={`p-3.5 rounded-[16px] border shadow-xs flex items-center justify-between gap-3 transition-colors ${
                theme === 'dark'
                  ? 'bg-[#121214] border-[#0080FF]/45 text-white'
                  : 'bg-white border-[#0080FF]/40 text-[#1C1C1E]'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0 flex-1">
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center text-lg shrink-0"
                  style={{ backgroundColor: `${stage.accentHex}20` }}
                >
                  {stage.badgeEmoji}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-xs font-sans font-bold leading-tight truncate">
                      {recentShareMilestone.stageName} Unlocked!
                    </span>
                    <span className="text-[10px] font-mono font-semibold text-[#FF9500] inline-flex items-center gap-0.5 tabular-nums">
                      <Flame className="w-3 h-3 fill-current shrink-0" />
                      {recentShareMilestone.streakAtUnlock} {streakUnit}
                    </span>
                  </div>
                  <p className={`text-[11px] font-sans leading-tight mt-0.5 ${
                    theme === 'dark' ? 'text-[#98989D]' : 'text-[#6C6C70]'
                  }`}>
                    Share your milestone &amp; streak to inspire others.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    const target = recentShareMilestone;
                    setRecentShareMilestone(null);
                    if (onShareMilestone) {
                      onShareMilestone(target);
                    } else {
                      setLocalShareMilestone(target);
                    }
                  }}
                  className="h-[40px] px-3 rounded-xl bg-[#0080FF] hover:bg-[#0066CC] text-white text-xs font-sans font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shadow-xs active:scale-[0.98]"
                >
                  <Share2 className="w-3.5 h-3.5 shrink-0" />
                  <span>Share</span>
                </button>
                <button
                  type="button"
                  onClick={() => setRecentShareMilestone(null)}
                  className={`p-2 rounded-full transition-colors cursor-pointer ${
                    theme === 'dark'
                      ? 'text-[#8E8E93] hover:text-white hover:bg-white/10'
                      : 'text-[#6C6C70] hover:text-[#1C1C1E] hover:bg-black/5'
                  }`}
                  aria-label="Dismiss share prompt"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </motion.div>
          );
        })()}
      </AnimatePresence>

      {children}

      {/* Gamified Impact Progress Indicators */}
      <div className={`p-4 border rounded-[16px] shadow-xs flex flex-col gap-3 ${
        theme === 'dark' ? 'bg-[#121214] border-[#1F1F24] text-white' : 'bg-white border-[#E5E5EA] text-[#1C1C1E]'
      }`}>
        <div className={`flex justify-between items-center border-b pb-2.5 ${
          theme === 'dark' ? 'border-[#1F1F24]' : 'border-[#E5E5EA]'
        }`}>
          <div className="flex items-center gap-2">
            <Trophy className="w-4 h-4 text-[#0080FF]" />
            <h4 className={`text-xs font-sans font-bold uppercase tracking-wider ${theme === 'dark' ? 'text-white' : 'text-[#1C1C1E]'}`}>
              Community Challenge
            </h4>
          </div>
          <button
            type="button"
            onClick={() => setShowGroupModal(true)}
            className="flex items-center gap-1 text-[11px] font-sans font-semibold text-[#0080FF] hover:underline cursor-pointer group"
          >
            <span>See Group Progress</span>
            <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
          </button>
        </div>

        <p className={`text-xs font-sans leading-normal ${theme === 'dark' ? 'text-[#98989D]' : 'text-[#6C6C70]'}`}>
          Your {goalTitle} habit fuels collective impact.
        </p>

        <div className="grid grid-cols-2 gap-3 pt-1">
          {/* Square 1 (Left): Personal Advantage Metric */}
          <div className={`py-4 px-3 sm:py-5 sm:px-4 rounded-[18px] text-center border flex flex-col justify-center items-center min-w-0 transition-all shadow-2xs ${
            theme === 'dark' ? 'bg-[#0A0A0C] border-[#1F1F24]' : 'bg-[#F9F9FB] border-[#E5E5EA]'
          }`}>
            <div className="w-full space-y-1.5 flex flex-col items-center justify-center">
              <span className={`text-xl sm:text-2xl font-mono font-bold tracking-tight block w-full text-center ${
                theme === 'dark' ? 'text-emerald-400' : 'text-[#00875A]'
              }`}>
                {groupStats.personalMetricValue}
              </span>
              <span className={`text-xs sm:text-[13px] font-sans block leading-snug text-center max-w-[130px] ${
                theme === 'dark' ? 'text-[#98989D]' : 'text-[#6C6C70]'
              }`}>
                {groupStats.personalMetricSubtext}
              </span>
            </div>
          </div>

          {/* Square 2 (Right): Environment / Greater Impact Metric */}
          <div className={`py-4 px-3 sm:py-5 sm:px-4 rounded-[18px] text-center border flex flex-col justify-center items-center min-w-0 transition-all shadow-2xs ${
            theme === 'dark' ? 'bg-[#0A0A0C] border-[#1F1F24]' : 'bg-[#F9F9FB] border-[#E5E5EA]'
          }`}>
            <div className="w-full space-y-1.5 flex flex-col items-center justify-center">
              <span className={`text-xl sm:text-2xl font-mono font-bold tracking-tight block w-full text-center ${
                theme === 'dark' ? 'text-[#0080FF]' : 'text-[#0066CC]'
              }`}>
                {groupStats.planetMetricValue}
              </span>
              <span className={`text-xs sm:text-[13px] font-sans block leading-snug text-center max-w-[130px] ${
                theme === 'dark' ? 'text-[#98989D]' : 'text-[#6C6C70]'
              }`}>
                {groupStats.planetMetricSubtext}
              </span>
            </div>
          </div>
        </div>

        {/* Next Milestone & Estimated Days Explanation Box */}
        <div className={`p-3 rounded-[12px] border flex flex-col gap-1.5 transition-colors ${
          theme === 'dark' ? 'bg-[#0A0A0C] border-[#1F1F24]' : 'bg-[#F2F8FF] border-[#BDE0FE]'
        }`}>
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-sans font-bold text-[#0080FF] flex items-center gap-1.5">
              <span>🎯</span> Next Milestone: {currentMilestone.targetTasks} Growth ({currentMilestone.stageName})
            </span>
            <span className="text-[11px] font-mono font-semibold px-2 py-0.5 rounded-full bg-[#0080FF]/15 text-[#0080FF] tabular-nums shrink-0">
              {individualEnergy} / {currentMilestone.targetTasks} pts
            </span>
          </div>
          <p className={`text-xs leading-relaxed font-sans ${theme === 'dark' ? 'text-[#98989D]' : 'text-[#5C6C7E]'}`}>
            Earn <strong className={theme === 'dark' ? 'text-white' : 'text-[#1C1C1E]'}>{tasksRemaining} more Growth</strong> to reach <strong>{currentMilestone.targetTasks} Growth ({currentMilestone.stageName})</strong> (estimated in <strong className={theme === 'dark' ? 'text-white' : 'text-[#1C1C1E]'}>{isWeekly && daysToNext >= 7 ? `~${Math.ceil(daysToNext / 7)} ${Math.ceil(daysToNext / 7) === 1 ? 'week' : 'weeks'}` : `~${daysToNext} ${daysToNext === 1 ? 'day' : 'days'}`}</strong>).
          </p>
          <p className={`text-[11px] font-sans leading-normal pt-1 border-t border-dashed ${
            theme === 'dark' ? 'border-[#1F1F24] text-[#8E8E93]' : 'border-[#BDE0FE] text-[#6C6C70]'
          }`}>
            {groupStats.dualExplanation}
          </p>
        </div>
      </div>

      {/* Group Progress & Standing Modal */}
      <AnimatePresence>
        {showGroupModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs select-none">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              transition={{ duration: 0.18, ease: "easeOut" }}
              className={`w-full max-w-sm rounded-[24px] border shadow-2xl p-5 overflow-hidden flex flex-col gap-4 max-h-[90%] overflow-y-auto ${
                theme === 'dark' 
                  ? 'bg-[#121214] border-[#1F1F24] text-white' 
                  : 'bg-white border-[#E5E5EA] text-[#1C1C1E]'
              }`}
            >
              {/* Header */}
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-0.5">
                  <h3 className="text-base font-sans font-bold leading-tight">
                    Group Progress & Standing
                  </h3>
                  <p className={`text-xs font-sans ${theme === 'dark' ? 'text-[#8E8E93]' : 'text-[#6C6C70]'}`}>
                    {groupStats.groupName} • {groupStats.activeMembers} members
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowGroupModal(false)}
                  className={`p-1.5 -mr-1.5 -mt-1 rounded-full transition-colors cursor-pointer ${
                    theme === 'dark' ? 'hover:bg-[#1F1F24] text-[#8E8E93] hover:text-white' : 'hover:bg-[#F2F2F7] text-[#6C6C70] hover:text-[#1C1C1E]'
                  }`}
                  aria-label="Close"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Team Milestone Progress */}
              <div className={`p-4 rounded-[16px] border flex flex-col gap-2.5 ${
                theme === 'dark' ? 'bg-[#0A0A0C] border-[#1F1F24]' : 'bg-[#F9F9FB] border-[#E5E5EA]'
              }`}>
                <div className="flex items-center justify-between">
                  <span className={`text-[10px] font-sans font-bold uppercase tracking-wider ${
                    theme === 'dark' ? 'text-[#8E8E93]' : 'text-[#6C6C70]'
                  }`}>
                    TEAM MILESTONE
                  </span>
                  <span className="text-xs font-mono font-bold text-[#0080FF]">
                    Milestone {nextMilestoneNum} ({teamMilestoneProgressPercent}%)
                  </span>
                </div>

                {/* Progress Bar */}
                <div className={`w-full h-2 rounded-full overflow-hidden ${
                  theme === 'dark' ? 'bg-[#1F1F24]' : 'bg-[#E5E5EA]'
                }`}>
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${teamMilestoneProgressPercent}%` }}
                    transition={{ duration: 0.5, ease: "easeOut" }}
                    className="h-full bg-gradient-to-r from-[#0080FF] to-[#3892FF] rounded-full"
                  />
                </div>

                <div className={`flex items-center justify-between text-[11px] font-sans ${
                  theme === 'dark' ? 'text-[#8E8E93]' : 'text-[#6C6C70]'
                }`}>
                  <span className="font-mono tabular-nums">{groupStats.collectiveTasks.toLocaleString()} / {nextMilestoneCloudsTarget.toLocaleString()} Growth</span>
                  <span>~{daysToTeamMilestone} {daysToTeamMilestone === 1 ? 'day' : 'days'} left</span>
                </div>
              </div>

              {/* Individual Standing */}
              <div className={`p-4 rounded-[16px] border flex flex-col gap-3 ${
                theme === 'dark' ? 'bg-[#0A0A0C] border-[#1F1F24]' : 'bg-[#F9F9FB] border-[#E5E5EA]'
              }`}>
                <div className="flex items-center justify-between">
                  <span className={`text-[10px] font-sans font-bold uppercase tracking-wider ${
                    theme === 'dark' ? 'text-[#8E8E93]' : 'text-[#6C6C70]'
                  }`}>
                    YOUR STANDING
                  </span>
                  <span className="text-[10px] font-sans font-semibold px-2 py-0.5 rounded-full bg-[#0080FF]/10 text-[#0080FF]">
                    {userTier}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3 text-center">
                  <div className={`py-2.5 px-3 rounded-[12px] border ${
                    theme === 'dark' ? 'bg-[#121214] border-[#1F1F24]' : 'bg-white border-[#E5E5EA]'
                  }`}>
                    <span className={`text-[10px] font-sans block ${theme === 'dark' ? 'text-[#8E8E93]' : 'text-[#6C6C70]'}`}>
                      You
                    </span>
                    <span className="text-lg font-serif font-bold text-[#0080FF] block mt-0.5 tabular-nums">
                      {individualEnergy} Growth
                    </span>
                  </div>

                  <div className={`py-2.5 px-3 rounded-[12px] border ${
                    theme === 'dark' ? 'bg-[#121214] border-[#1F1F24]' : 'bg-white border-[#E5E5EA]'
                  }`}>
                    <span className={`text-[10px] font-sans block ${theme === 'dark' ? 'text-[#8E8E93]' : 'text-[#6C6C70]'}`}>
                      Team Median
                    </span>
                    <span className={`text-lg font-serif font-bold block mt-0.5 tabular-nums ${theme === 'dark' ? 'text-white' : 'text-[#1C1C1E]'}`}>
                      {teamAverageClouds} Growth
                    </span>
                  </div>
                </div>

                <p className={`text-xs font-sans text-center leading-normal ${
                  theme === 'dark' ? 'text-[#98989D]' : 'text-[#6C6C70]'
                }`}>
                  {userVsTeamDiff > 0 ? (
                    <span>You're <strong className="text-[#34C759]">+{userVsTeamDiff}%</strong> above the team median.</span>
                  ) : userVsTeamDiff < 0 ? (
                    <span>You're <strong className="text-[#0080FF]">{Math.abs(userVsTeamDiff)}%</strong> from the team median.</span>
                  ) : (
                    <span>You're right at the team median.</span>
                  )}
                </p>
              </div>

              {/* Done Button */}
              <button
                type="button"
                onClick={() => setShowGroupModal(false)}
                className="w-full h-11 bg-[#0080FF] hover:bg-[#0066CC] active:scale-[0.99] text-white text-xs font-sans font-semibold rounded-full transition-all cursor-pointer shadow-xs"
              >
                Done
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Pop-up Panel Modal: "How to Grow Your Tree" Infographic Card */}
      <AnimatePresence>
        {showGrowthModal && (
          <div 
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs"
            onClick={(e) => {
              if (e.target === e.currentTarget) setShowGrowthModal(false);
            }}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 16 }}
              transition={{ duration: 0.2, ease: "easeOut" }}
              className={`w-full max-w-sm max-h-[90%] overflow-y-auto rounded-[24px] border p-5 shadow-2xl relative flex flex-col gap-3.5 ${
                theme === 'dark' 
                  ? 'bg-[#121214] border-[#1F1F24] text-white shadow-black/80' 
                  : 'bg-white border-[#E5E5EA] text-[#1C1C1E] shadow-xl'
              }`}
            >
              {/* Header */}
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-full bg-[#0080FF]/15 flex items-center justify-center text-[#0080FF] shrink-0">
                    <Sparkles className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-serif font-bold leading-tight">
                      How to Grow Your Tree
                    </h3>
                    <p className={`text-xs font-sans mt-0.5 ${
                      theme === 'dark' ? 'text-[#8E8E93]' : 'text-[#6C6C70]'
                    }`}>
                      {isWeekly ? 'The weekly habit growth loop' : 'The daily habit growth loop'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowGrowthModal(false)}
                  className={`p-1.5 -mr-1 -mt-1 rounded-full transition-colors cursor-pointer ${
                    theme === 'dark' ? 'text-[#8E8E93] hover:text-white hover:bg-white/10' : 'text-[#8E8E93] hover:text-[#1C1C1E] hover:bg-black/5'
                  }`}
                  aria-label="Close"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* 4-Step Infographic Flow */}
              <div className="flex flex-col gap-2.5 pt-1">
                {/* Step 1 */}
                <div className={`p-3 rounded-[16px] border flex items-center gap-3 transition-colors ${
                  theme === 'dark' ? 'bg-[#0A0A0C] border-[#1F1F24]' : 'bg-[#F9F9FB] border-[#E5E5EA]'
                }`}>
                  <div className="w-9 h-9 rounded-full bg-[#34C759]/15 flex items-center justify-center text-[#34C759] shrink-0">
                    <CheckCircle2 className="w-4 h-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <span className="text-xs font-sans font-bold block leading-tight">
                      1. Complete a Task
                    </span>
                    <p className={`text-[11px] font-sans leading-normal mt-0.5 ${
                      theme === 'dark' ? 'text-[#98989D]' : 'text-[#6C6C70]'
                    }`}>
                      {isWeekly 
                        ? 'Check off your weekly habit in the checklist to log completed actions.'
                        : 'Check off your daily habit in the checklist to log completed actions.'}
                    </p>
                  </div>
                </div>

                {/* Step 2 */}
                <div className={`p-3 rounded-[16px] border flex items-center gap-3 transition-colors ${
                  theme === 'dark' ? 'bg-[#0A0A0C] border-[#1F1F24]' : 'bg-[#F9F9FB] border-[#E5E5EA]'
                }`}>
                  <div className="w-9 h-9 rounded-full bg-[#3892FF]/15 flex items-center justify-center text-[#3892FF] shrink-0">
                    <Cloud className="w-4 h-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <span className="text-xs font-sans font-bold block leading-tight">
                      2. Unlock Energy Clouds
                    </span>
                    <p className={`text-[11px] font-sans leading-normal mt-0.5 ${
                      theme === 'dark' ? 'text-[#98989D]' : 'text-[#6C6C70]'
                    }`}>
                      Completed tasks release floating +1 Growth clouds in the sky above.
                    </p>
                  </div>
                </div>

                {/* Step 3 */}
                <div className={`p-3 rounded-[16px] border flex items-center gap-3 transition-colors ${
                  theme === 'dark' ? 'bg-[#0A0A0C] border-[#1F1F24]' : 'bg-[#F9F9FB] border-[#E5E5EA]'
                }`}>
                  <div className="w-9 h-9 rounded-full bg-[#0080FF]/15 flex items-center justify-center text-[#0080FF] shrink-0">
                    <Droplets className="w-4 h-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <span className="text-xs font-sans font-bold block leading-tight">
                      3. Tap Cloud to Water
                    </span>
                    <p className={`text-[11px] font-sans leading-normal mt-0.5 ${
                      theme === 'dark' ? 'text-[#98989D]' : 'text-[#6C6C70]'
                    }`}>
                      Tap any cloud to trigger rainfall and add its Growth points directly toward your next milestone.
                    </p>
                  </div>
                </div>

                {/* Step 4: Streak Cloud Bonus */}
                <div className={`p-3 rounded-[16px] border flex items-center gap-3 transition-colors ${
                  theme === 'dark' ? 'bg-[#0A0A0C] border-[#1F1F24]' : 'bg-[#F9F9FB] border-[#E5E5EA]'
                }`}>
                  <div className="w-9 h-9 rounded-full bg-[#FF9500]/15 flex items-center justify-center text-[#FF9500] shrink-0">
                    <Flame className="w-4 h-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <span className="text-xs font-sans font-bold block leading-tight">
                      4. Bonus Streak Cloud
                    </span>
                    <p className={`text-[11px] font-sans leading-normal mt-0.5 ${
                      theme === 'dark' ? 'text-[#98989D]' : 'text-[#6C6C70]'
                    }`}>
                      Keep logging tasks on a weekly basis earns you a larger Bonus Streak Cloud (+2 or +3 Growth) to reach milestones faster.
                    </p>
                  </div>
                </div>
              </div>

              {/* Action Button */}
              <button
                type="button"
                onClick={() => setShowGrowthModal(false)}
                className="w-full h-11 shrink-0 bg-[#0080FF] hover:bg-[#0066CC] active:scale-[0.99] text-white text-xs font-sans font-bold rounded-full transition-all cursor-pointer shadow-xs mt-1"
              >
                Got it, let's grow!
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Standalone fallback Share Modal when onShareMilestone isn't handled by parent */}
      {localShareMilestone && (
        <MilestoneShareModal
          milestone={localShareMilestone}
          isWeekly={isWeekly}
          theme={theme}
          onClose={() => setLocalShareMilestone(null)}
        />
      )}
    </div>
  );
}
