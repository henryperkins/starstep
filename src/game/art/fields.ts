import * as T from "three";
import type { Level } from "@/game/levels";
import { banks } from "@/game/art/cut-banks";
import { fruitTrees } from "@/game/art/fruitwood";
import { clusterVerge } from "@/game/art/wildflowers";

export function fields(root: T.Group, level: Level, low: boolean, cover: (mesh: T.Mesh) => void) {
  const edge = banks(level, low);
  root.add(edge);
  cover(edge);
  const trees = fruitTrees(root, level, low, cover);
  const flowers = clusterVerge(root);
  return (soil: boolean, fruit: boolean, hedge: boolean) => {
    edge.visible = soil;
    trees(fruit);
    flowers?.(hedge);
  };
}
