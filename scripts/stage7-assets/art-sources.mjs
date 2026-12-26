// The signed artwork register and its three copies of the source CSV are
// historical design records. Translate their field names only at the boundary.
// No stage in that paperwork can select a runtime, renderer or approval.
export const sharedStage = "M2";
export const skyGap = "M2-G02";
export const gapRegister = "m2-inventory-gap-register.proposed.json";
export function readReview({ m2, ...rest }) {
  if ("shared" in rest || !Array.isArray(m2)) throw Error("Expected original artwork register");
  return { ...rest, shared: m2 };
}
export const writeReview = ({ shared, ...rest }) => ({ ...rest, m2: shared });
