import {
  SITE_CONFIG,
  type BilingualText,
  type ProfileAnchor,
  type ProfilePillar,
  type ProfileTimelineItem,
} from '../config/site';

export type { ProfileAnchor, ProfilePillar, ProfileTimelineItem } from '../config/site';

export interface AboutProfile {
  name: string;
  avatar: string;
  accountName: BilingualText;
  role: BilingualText;
  status: BilingualText;
  bio: BilingualText;
  bioLines: { zh: string[]; en: string[] };
  anchors: ProfileAnchor[];
  pillars: ProfilePillar[];
  timeline: ProfileTimelineItem[];
  nowUpdated: string;
  nowItems: BilingualText[];
}

export const ABOUT_PROFILE: AboutProfile = {
  name: SITE_CONFIG.author,
  avatar: SITE_CONFIG.avatar,
  accountName: SITE_CONFIG.accountName,
  role: SITE_CONFIG.role,
  status: SITE_CONFIG.availability,
  bio: SITE_CONFIG.bio,
  bioLines: SITE_CONFIG.bioLines,
  anchors: SITE_CONFIG.anchors,
  pillars: SITE_CONFIG.pillars,
  timeline: SITE_CONFIG.timeline,
  nowUpdated: SITE_CONFIG.nowUpdated,
  nowItems: SITE_CONFIG.nowItems,
};
