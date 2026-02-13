import { useMemo } from "react";

// Simplified US state paths for heatmap visualization
const US_STATES = {
  WA: { path: "M95,35 L130,35 L130,65 L95,65 Z", cx: 112, cy: 50 },
  OR: { path: "M95,65 L130,65 L130,100 L95,100 Z", cx: 112, cy: 82 },
  CA: { path: "M95,100 L120,100 L120,170 L95,170 Z", cx: 107, cy: 135 },
  NV: { path: "M120,85 L145,85 L145,140 L120,140 Z", cx: 132, cy: 112 },
  ID: { path: "M130,45 L155,45 L155,95 L130,95 Z", cx: 142, cy: 70 },
  MT: { path: "M155,35 L210,35 L210,70 L155,70 Z", cx: 182, cy: 52 },
  WY: { path: "M155,70 L210,70 L210,105 L155,105 Z", cx: 182, cy: 87 },
  UT: { path: "M145,85 L175,85 L175,130 L145,130 Z", cx: 160, cy: 107 },
  CO: { path: "M175,95 L230,95 L230,135 L175,135 Z", cx: 202, cy: 115 },
  AZ: { path: "M120,140 L160,140 L160,190 L120,190 Z", cx: 140, cy: 165 },
  NM: { path: "M160,135 L205,135 L205,190 L160,190 Z", cx: 182, cy: 162 },
  ND: { path: "M210,35 L265,35 L265,60 L210,60 Z", cx: 237, cy: 47 },
  SD: { path: "M210,60 L265,60 L265,90 L210,90 Z", cx: 237, cy: 75 },
  NE: { path: "M210,90 L270,90 L270,115 L210,115 Z", cx: 240, cy: 102 },
  KS: { path: "M210,115 L275,115 L275,145 L210,145 Z", cx: 242, cy: 130 },
  OK: { path: "M220,145 L285,145 L285,175 L220,175 Z", cx: 252, cy: 160 },
  TX: { path: "M205,175 L290,175 L290,250 L205,250 Z", cx: 247, cy: 212 },
  MN: { path: "M265,40 L305,40 L305,85 L265,85 Z", cx: 285, cy: 62 },
  IA: { path: "M270,85 L315,85 L315,115 L270,115 Z", cx: 292, cy: 100 },
  MO: { path: "M275,115 L325,115 L325,160 L275,160 Z", cx: 300, cy: 137 },
  AR: { path: "M285,160 L330,160 L330,195 L285,195 Z", cx: 307, cy: 177 },
  LA: { path: "M295,195 L340,195 L340,235 L295,235 Z", cx: 317, cy: 215 },
  WI: { path: "M305,45 L345,45 L345,90 L305,90 Z", cx: 325, cy: 67 },
  IL: { path: "M315,90 L345,90 L345,145 L315,145 Z", cx: 330, cy: 117 },
  MS: { path: "M330,170 L355,170 L355,225 L330,225 Z", cx: 342, cy: 197 },
  MI: { path: "M320,45 L365,45 L365,95 L320,95 Z", cx: 342, cy: 70 },
  IN: { path: "M345,90 L375,90 L375,140 L345,140 Z", cx: 360, cy: 115 },
  KY: { path: "M335,130 L395,130 L395,155 L335,155 Z", cx: 365, cy: 142 },
  TN: { path: "M330,155 L400,155 L400,175 L330,175 Z", cx: 365, cy: 165 },
  AL: { path: "M355,175 L385,175 L385,225 L355,225 Z", cx: 370, cy: 200 },
  OH: { path: "M375,85 L410,85 L410,130 L375,130 Z", cx: 392, cy: 107 },
  GA: { path: "M385,175 L425,175 L425,225 L385,225 Z", cx: 405, cy: 200 },
  FL: { path: "M385,225 L450,225 L450,280 L385,280 Z", cx: 417, cy: 252 },
  SC: { path: "M400,160 L445,160 L445,185 L400,185 Z", cx: 422, cy: 172 },
  NC: { path: "M390,140 L455,140 L455,165 L390,165 Z", cx: 422, cy: 152 },
  VA: { path: "M395,115 L455,115 L455,140 L395,140 Z", cx: 425, cy: 127 },
  WV: { path: "M400,100 L430,100 L430,130 L400,130 Z", cx: 415, cy: 115 },
  PA: { path: "M400,75 L455,75 L455,100 L400,100 Z", cx: 427, cy: 87 },
  NY: { path: "M405,45 L465,45 L465,80 L405,80 Z", cx: 435, cy: 62 },
  VT: { path: "M450,35 L470,35 L470,55 L450,55 Z", cx: 460, cy: 45 },
  NH: { path: "M465,35 L480,35 L480,60 L465,60 Z", cx: 472, cy: 47 },
  ME: { path: "M475,25 L500,25 L500,65 L475,65 Z", cx: 487, cy: 45 },
  MA: { path: "M460,55 L495,55 L495,70 L460,70 Z", cx: 477, cy: 62 },
  CT: { path: "M460,70 L485,70 L485,85 L460,85 Z", cx: 472, cy: 77 },
  RI: { path: "M485,65 L495,65 L495,80 L485,80 Z", cx: 490, cy: 72 },
  NJ: { path: "M455,80 L475,80 L475,105 L455,105 Z", cx: 465, cy: 92 },
  DE: { path: "M455,100 L470,100 L470,115 L455,115 Z", cx: 462, cy: 107 },
  MD: { path: "M440,105 L475,105 L475,120 L440,120 Z", cx: 457, cy: 112 },
};

interface DemandData {
  state: string;
  level: "high" | "medium" | "low";
}

interface USHeatmapProps {
  demandData: DemandData[];
}

const getLevelColor = (level: string) => {
  switch (level) {
    case "high":
      return "hsl(var(--primary))";
    case "medium":
      return "hsl(var(--warning))";
    case "low":
      return "hsl(var(--muted))";
    default:
      return "hsl(var(--muted) / 0.3)";
  }
};

export function USHeatmap({ demandData }: USHeatmapProps) {
  const demandMap = useMemo(() => {
    const map = new Map<string, string>();
    demandData.forEach((d) => map.set(d.state, d.level));
    return map;
  }, [demandData]);

  return (
    <div className="relative">
      <svg
        viewBox="80 20 440 270"
        className="w-full h-auto"
        style={{ maxHeight: "180px" }}
      >
        {Object.entries(US_STATES).map(([stateCode, { path }]) => {
          const level = demandMap.get(stateCode);
          const fillColor = level ? getLevelColor(level) : "hsl(var(--muted) / 0.2)";
          const strokeColor = level ? "hsl(var(--background))" : "hsl(var(--border))";
          
          return (
            <path
              key={stateCode}
              d={path}
              fill={fillColor}
              stroke={strokeColor}
              strokeWidth={level ? 1.5 : 0.5}
              className="transition-all duration-200 hover:opacity-80"
            />
          );
        })}
      </svg>
      
      {/* Legend */}
      <div className="flex items-center justify-center gap-4 mt-2">
        <div className="flex items-center gap-1.5">
          <div className="w-3 h-3 rounded-sm bg-primary" />
          <span className="text-xs text-muted-foreground">High</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-3 h-3 rounded-sm bg-[hsl(var(--warning))]" />
          <span className="text-xs text-muted-foreground">Medium</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-3 h-3 rounded-sm bg-muted" />
          <span className="text-xs text-muted-foreground">Low</span>
        </div>
      </div>
    </div>
  );
}
