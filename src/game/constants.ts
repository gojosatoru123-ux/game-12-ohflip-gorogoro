export const GRAVITY = -1400;
export const BOUNCE_VEL_MIN = 1000;
export const BOUNCE_VEL_HIT_INCREASE = 120;
export const BOUNCE_VEL_MISS_DECREASE = 120;
export const TRAMP_SHAKE_DECAY_PCT = 0.9;
export const TRAMP_SHAKE_ANGLE_SPEED = 4000.0;
export const CAM_SCALE_BOUNCE_DECAY_PCT = 0.8;
export const BLINK_DELAY_MIN = 1.0;
export const BLINK_DELAY_MAX = 4.0;
export const BLINK_TIME_MIN = 0.1;
export const BLINK_TIME_MAX = 0.2;

export const COLORS = {
  // Dynamic Backgrounds
  SKY_BOTTOM: ["#AADDFF", "#4488FF", "#112244", "#050510"],
  SKY_TOP: ["#CCEEFF", "#88BBFF", "#224488", "#000000"],
  
  GRASS: "#1DB954", // Vibrant green
  PLAYER: "#FF9600",
  PLAYER_EYE: "#FFFFFF",
  PLAYER_PUPIL: "#000000",
  TRAMPOLINE: "#121212",
  
  POPUP_PERFECT: "#FFD700",
  POPUP_GOOD: "#00FFCC",
  POPUP_MISS: "#FF4D4D",
  POPUP_FLIP: "#E0B0FF",
  
  UI_ACCENT: "#FF9600",
  UI_TEXT: "#FFFFFF",
};

export interface Goal {
  text: string;
  type: 'flip' | 'streak' | 'perfect' | 'height' | 'head' | 'perfectStreak';
  param: number;
}

export const GOALS: Goal[] = [
  { text: "Do a flip", type: 'flip', param: 1 },
  { text: "Land 2 flips in a row", type: 'streak', param: 2 },
  { text: "Land perfectly", type: 'perfect', param: 1 },
  { text: "Reach a height of 20 ft", type: 'height', param: 20 },
  { text: "Do a double flip", type: 'flip', param: 2 },
  { text: "Land 3 flips in a row", type: 'streak', param: 3 },
  { text: "Land on your head", type: 'head', param: 1 },
  { text: "Do a triple flip", type: 'flip', param: 3 },
  { text: "Land perfectly 2 times in a row", type: 'perfectStreak', param: 2 },
  { text: "Reach a height of 50 ft", type: 'height', param: 50 },
  { text: "Land 4 flips in a row", type: 'streak', param: 4 },
  { text: "Do a quad flip", type: 'flip', param: 4 },
  { text: "Land 5 flips in a row", type: 'streak', param: 5 },
  { text: "Land perfectly 3 times in a row", type: 'perfectStreak', param: 3 },
  { text: "Reach a height of 100 ft", type: 'height', param: 100 },
  { text: "Do a x5 flip", type: 'flip', param: 5 },
  { text: "Land 10 flips in a row", type: 'streak', param: 10 },
  { text: "Reach a height of 250 ft", type: 'height', param: 250 },
  { text: "Land perfectly 5 times in a row", type: 'perfectStreak', param: 5 },
  { text: "Do a x10 flip", type: 'flip', param: 10 },
  { text: "Reach a height of 500 ft", type: 'height', param: 500 },
];
