export interface MedalStyle {
  label: string
  rim: string
  face: string
  shine: string
  digit: string
}

export const MEDALS: Partial<Record<number, MedalStyle>> = {
  1: {
    label: "Gold medal, rank 1",
    rim: "fill-amber-500",
    face: "fill-amber-300",
    shine: "fill-amber-100",
    digit: "fill-amber-900",
  },
  2: {
    label: "Silver medal, rank 2",
    rim: "fill-slate-400",
    face: "fill-slate-200",
    shine: "fill-white",
    digit: "fill-slate-700",
  },
  3: {
    label: "Bronze medal, rank 3",
    rim: "fill-[#9a5a2c]",
    face: "fill-[#d9975f]",
    shine: "fill-[#f0c39c]",
    digit: "fill-[#4f2810]",
  },
}
