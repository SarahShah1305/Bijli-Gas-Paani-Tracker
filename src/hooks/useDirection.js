export function useDirection(language = "en") {
  const rtl = language === "ur";
  return {
    rtl,
    writingDirection: rtl ? "rtl" : "ltr",
    textAlign: rtl ? "right" : "left",
    rowDirection: rtl ? "row-reverse" : "row",
    oppositeRowDirection: rtl ? "row" : "row-reverse",
    swipeSign: rtl ? -1 : 1,
    fontFamily: rtl ? "NotoNastaliqUrdu_400Regular" : undefined,
    lineHeightMultiplier: rtl ? 1.85 : 1.45,
  };
}

export default useDirection;
