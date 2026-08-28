// Station Command redesign — classifies existing data into the mockup's
// four presentational kinds (urgent / decision / brief). Display-layer
// only: no new field on MorningMeetingTask or anywhere else, no
// persistence change. 'brief' covers both the mockup's "Briefing" and
// "For the record" tags — they render identically (no action buttons),
// so one kind plus a separate label lookup is simpler than two kinds.
import type { MorningMeetingTaskSource, StationEvent } from '../types';

export type DecisionKind = 'urgent' | 'decision' | 'brief';

// Faction-conflict-flavored sources with real stakes (most carry a
// rejectionConsequence cost) read as "needs a call now"; routine
// approve/reject sources read as an ordinary decision.
const URGENT_SOURCES = new Set<MorningMeetingTaskSource>([
  'pirate-theft',
  'pirate-black-market',
  'martian-mining-interference',
  'martian-research-interference',
  'megacorp-hindrance',
]);

export function classifyTaskKind(source: MorningMeetingTaskSource): DecisionKind {
  return URGENT_SOURCES.has(source) ? 'urgent' : 'decision';
}

// Every unresolved StationEvent is a real fund/decline decision with its
// own custom choice labels (not just the distress-call category) — treat
// them all the same rather than special-casing one.
export function classifyEventKind(_event: StationEvent): DecisionKind {
  return 'urgent';
}

export const KIND_LABEL: Record<DecisionKind, string> = {
  urgent: 'Needs a call now',
  decision: 'Decision',
  brief: 'Briefing',
};
