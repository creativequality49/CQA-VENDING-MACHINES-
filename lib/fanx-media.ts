export function fanxMedia(url?: string | null) {
  return url
    ? `url(${JSON.stringify(url)})`
    : "radial-gradient(ellipse at center, #392131, #111116)";
}
