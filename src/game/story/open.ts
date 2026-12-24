import { hush, speak } from "@/game/audio";
import type { World } from "@/game/render";
import { createStory } from "@/game/story/layer";
import { readClip } from "@/game/story/shelf";
import { createClips } from "@/game/story/voice";

/** The story as the game runs it: people from the scene, and voices through the game's own sound. */
export function openStory(world: Pick<World, "standing" | "news" | "heard" | "shakeHead" | "face">) {
  const clip = createClips(readClip);
  return createStory({
    standing: who => world.standing(who),
    prepare: names => names.forEach(clip),
    say: name => speak(clip(name)),
    hush,
    news: (who, on) => world.news(who, on),
    heard: talks => world.heard(talks),
    shake: () => world.shakeHead(),
    face: at => world.face(at),
  });
}
