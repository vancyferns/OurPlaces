"use client";

import { createContext, useContext, useEffect, useRef } from "react";
import { Howl } from "howler";

type SoundContextType = {
  playClick: () => void;
  playSuccess: () => void;
  playPop: () => void;
  playCamera: () => void;
};

const SoundContext = createContext<SoundContextType | null>(null);

export function SoundProvider({ children }: { children: React.ReactNode }) {
  const sounds = useRef<{
    click?: Howl;
    success?: Howl;
    pop?: Howl;
    camera?: Howl;
  }>({});

  useEffect(() => {
    // Lazy load sounds to avoid blocking initial render
    sounds.current.click = new Howl({
      src: ["/sounds/click.mp3"], // Needs actual file, we'll gracefully ignore if missing
      volume: 0.2,
      preload: true,
    });
    sounds.current.success = new Howl({
      src: ["/sounds/success.mp3"],
      volume: 0.3,
      preload: true,
    });
    sounds.current.pop = new Howl({
      src: ["/sounds/pop.mp3"],
      volume: 0.4,
      preload: true,
    });
    sounds.current.camera = new Howl({
      src: ["/sounds/camera.mp3"],
      volume: 0.3,
      preload: true,
    });
  }, []);

  const playClick = () => sounds.current.click?.play();
  const playSuccess = () => sounds.current.success?.play();
  const playPop = () => sounds.current.pop?.play();
  const playCamera = () => sounds.current.camera?.play();

  return (
    <SoundContext.Provider value={{ playClick, playSuccess, playPop, playCamera }}>
      {children}
    </SoundContext.Provider>
  );
}

export function useSound() {
  const context = useContext(SoundContext);
  if (!context) {
    throw new Error("useSound must be used within a SoundProvider");
  }
  return context;
}
