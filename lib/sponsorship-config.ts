import type { SponsorshipCampaign, TemplateCategory } from '../types/flowmeme';

/**
 * Commercial Sponsorship Architecture (Ready for Direct Campaigns)
 * Keeps active sponsorship slots empty unless an explicit, verified campaign
 * is added here—no fake brands or placeholder payment walls.
 */
export const SPONSORSHIP_CAMPAIGNS: SponsorshipCampaign[] = [];

export function getActiveSponsorships(
  category?: TemplateCategory
): SponsorshipCampaign[] {
  return SPONSORSHIP_CAMPAIGNS.filter((c) => {
    if (!c.active) return false;
    if (category && c.targetCategory && c.targetCategory !== category) {
      return false;
    }
    return true;
  });
}
