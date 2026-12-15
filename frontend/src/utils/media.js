import { BASE_URL } from "../api/constants";

export const FALLBACK_CAMPAIGN_IMAGE = "/donate.png";
export const FALLBACK_AVATAR_IMAGE = "/donate.png";

export function getMediaUrl(path, fallback = FALLBACK_CAMPAIGN_IMAGE) {
  if (!path) return fallback;
  if (path.startsWith("http://") || path.startsWith("https://") || path.startsWith("blob:") || path.startsWith("data:")) {
    return path;
  }
  return `${BASE_URL}${path.startsWith("/") ? "" : "/"}${path}`;
}

export function getCampaignImage(campaign, index = 0) {
  const img = campaign?.images?.[index]?.image;
  return getMediaUrl(img, FALLBACK_CAMPAIGN_IMAGE);
}
