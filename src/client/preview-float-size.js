const defaultAspect = 380 / 300;
const mediaHeaderHeight = 44;

export function previewFloatSize({ width, height, top }, percent, mediaAspect) {
  const availableWidth = Math.max(1, width);
  const availableHeight = Math.max(1, height - top);
  const area = Math.max(1, Math.min(availableWidth * availableHeight, width * height * percent / 100));
  if (Number.isFinite(mediaAspect) && mediaAspect > 0 && availableHeight > mediaHeaderHeight) {
    // The area includes the DockKit header, but only the body follows the media aspect ratio.
    const bodyArea = area / mediaAspect;
    const bodyHeight = 2 * bodyArea / (Math.sqrt(mediaHeaderHeight ** 2 + 4 * bodyArea) + mediaHeaderHeight);
    const fittedHeight = Math.min(availableHeight - mediaHeaderHeight, availableWidth / mediaAspect, bodyHeight);
    return { width: Math.max(1, mediaAspect * fittedHeight), height: fittedHeight + mediaHeaderHeight };
  }

  // Keep the usual shape until an edge is reached, then grow along the remaining axis.
  const fittedHeight = Math.min(availableHeight, Math.max(Math.sqrt(area / defaultAspect), area / availableWidth));
  return { width: area / fittedHeight, height: fittedHeight };
}
