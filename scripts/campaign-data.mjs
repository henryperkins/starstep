// Read the candidate's own definition in a process with its TypeScript aliases.
import { integratedContext } from "@/game/levels";
import { campaignSummary } from "@/game/campaign-identity";

const { levels, assets, boundOrder } = integratedContext;
const paths = [...new Set(boundOrder.flatMap(id => assets[id]))];
console.log(JSON.stringify({ identity: campaignSummary(integratedContext), paths,
  ...(process.argv[2] === "--meadow" && { meadow: levels.meadow }) }));
