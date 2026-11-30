/**
 * Readable names for campaigns whose `utm_campaign` is only a number.
 *
 * Google Ads' `{campaignid}` ValueTrack parameter puts the numeric campaign ID
 * in the URL. Add a line here when a new campaign goes live and the lead-source
 * line in the enquiry email will show its name instead of the number.
 */
export const CAMPAIGN_NAMES: Record<string, string> = {
  "24179192156": "IN | Search | Licensing",
};
