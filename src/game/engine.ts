import { 
  GRAVITY, 
  BOUNCE_VEL_MIN, 
  BOUNCE_VEL_HIT_INCREASE, 
  BOUNCE_VEL_MISS_DECREASE, 
  TRAMP_SHAKE_DECAY_PCT, 
  TRAMP_SHAKE_ANGLE_SPEED, 
  CAM_SCALE_BOUNCE_DECAY_PCT,
  BLINK_DELAY_MIN,
  BLINK_DELAY_MAX,
  BLINK_TIME_MIN,
  BLINK_TIME_MAX,
  COLORS,
  GOALS,
  Goal
} from './constants';
import { soundManager } from './sounds';

export interface Popup {
  x: number;
  y: number;
  text: string;
  color: string;
  time: number;
  smallSize: boolean;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
  size: number;
}

export interface TrailPoint {
  x: number;
  y: number;
  angle: number;
  opacity: number;
}

export class GameEngine {
  // Player
  playerX = 0;
  playerY = 0;
  playerVel = 0;
  playerAngle = 0;
  bounceVel = BOUNCE_VEL_MIN;
  flipAngleVel = 0;
  uprightFix = false;
  totalAngleDeltaThisBounce = 0;
  blinkDelay = 3.0;
  blinkTime = 0.5;
  fallOut = false;
  fallOutTime = 0.0;
  fallOutLeft = false;
  totalFlips = 0;
  flipsThisBounce = 0;
  flipsLandedThisBounce = 0;
  perfectJump = false;
  didAFlipStreak = 0;
  perfectStreak = 0;
  didLandOnHead = false;
  maxHeightThisBounce = 0;

  // Trampoline
  trampShakeAmount = 0;
  trampShakeAngle = 0;

  // Camera
  camScale = 0.7;
  camDecayDelay = 0;
  camScaleBounce = 0.0;

  // UI & Effects
  popups: Popup[] = [];
  particles: Particle[] = [];
  trail: TrailPoint[] = [];
  mainMenu = true;
  goalIdx = 0;
  goalCompleteTime = 0.0;

  // Input
  isTouching = false;

  constructor() {
    const savedGoalIdx = localStorage.getItem("ohflip.goalIdx");
    if (savedGoalIdx) this.goalIdx = parseInt(savedGoalIdx);
    this.reset();
  }

  reset() {
    this.playerX = 0;
    this.playerY = 0;
    this.bounceVel = BOUNCE_VEL_MIN;
    this.playerVel = this.bounceVel;
    this.playerAngle = 0;
    this.flipAngleVel = 0;
    this.uprightFix = false;
    this.totalAngleDeltaThisBounce = 0;
    this.trampShakeAmount = 0;
    this.trampShakeAngle = 0;
    this.camScale = 0.7;
    this.camDecayDelay = 0;
    this.fallOut = false;
    this.totalFlips = 0;
    this.flipsThisBounce = 0;
    this.flipsLandedThisBounce = 0;
    this.goalCompleteTime = 0.0;
    this.perfectJump = false;
    this.didAFlipStreak = 0;
    this.perfectStreak = 0;
    this.didLandOnHead = false;
    this.maxHeightThisBounce = 0;
    this.popups = [];
    this.particles = [];
    this.trail = [];
  }

  resetAll() {
    localStorage.removeItem("ohflip.goalIdx");
    localStorage.removeItem("ohflip.maxHeightFt");
    localStorage.removeItem("ohflip.maxTotalFlips");
    this.goalIdx = 0;
    this.reset();
    this.mainMenu = true;
  }

  update(dt: number) {
    this.updateUI(dt);
    this.updatePlayer(dt);
    this.updateCamera(dt);
    this.updateTrampoline(dt);
    this.updateEffects(dt);
  }

  updatePlayer(dt: number) {
    if (this.mainMenu) return;

    // Falling out?
    if (this.fallOut) {
      const fallOutPct = this.fallOutTime / 1.0;
      this.playerX = Math.cos(fallOutPct * Math.PI * 0.5) * 400.0 * (this.fallOutLeft ? -1.0 : 1.0) * this.bounceVel * 0.001;
      this.playerY = Math.sin(fallOutPct * Math.PI) * 200.0 * this.bounceVel * 0.001;
      this.playerAngle += 800.0 * dt * (this.fallOutLeft ? -1.0 : 1.0);

      this.fallOutTime -= dt;
      if (this.fallOutTime <= 0.0) {
        this.reset();
      }
      return;
    }

    // Flipping?
    if (this.isTouching && this.playerY > 100) {
      this.uprightFix = false;
      this.flipAngleVel += (720.0 - this.flipAngleVel) * 0.1;
      // Add some flip particles
      if (Math.random() > 0.7) {
        this.addParticle(this.playerX, this.playerY + 40, COLORS.POPUP_FLIP);
      }
    } else {
      if (this.uprightFix) {
        this.playerAngle *= 0.8;
        if (Math.abs(this.playerAngle) < 0.01) {
          this.uprightFix = false;
        }
      }
      this.flipAngleVel *= 0.7;
    }

    // Calculate flips
    const prevPlayerAngle = this.playerAngle;
    this.playerAngle += this.flipAngleVel * dt;
    this.totalAngleDeltaThisBounce += this.playerAngle - prevPlayerAngle;
    const prevFlipsThisBounce = this.flipsThisBounce;
    this.flipsThisBounce = Math.floor((this.totalAngleDeltaThisBounce + 90.0) / 360.0);
    
    if (this.flipsThisBounce > prevFlipsThisBounce && this.flipsThisBounce > 0) {
      this.addPopup(400 + 100, 400, `x${this.flipsThisBounce}`, COLORS.POPUP_FLIP);
      this.burstParticles(this.playerX, this.playerY + 40, COLORS.POPUP_FLIP, 10);
      soundManager.playFlip();
    }

    // Clamp angle to -180 -> 180
    if (this.playerAngle >= 180.0) this.playerAngle -= 360.0;
    else if (this.playerAngle < -180.0) this.playerAngle += 360;

    // Move player
    this.playerVel += GRAVITY * dt;
    this.playerY += this.playerVel * dt;
    this.maxHeightThisBounce = Math.max(this.playerY, this.maxHeightThisBounce);

    // Hit trampoline?
    if (this.playerY <= 0.0) {
      this.trampShakeAmount = 16.0;
      this.trampShakeAngle = 0;

      if (Math.abs(this.playerAngle) > 30.0) {
        this.fallOut = true;
        this.fallOutTime = 1.0;
        this.fallOutLeft = Math.random() < 0.5;
        this.addPopup(400 + 100, 500, "miss", COLORS.POPUP_MISS);
        this.burstParticles(this.playerX, 0, COLORS.POPUP_MISS, 20);
        soundManager.playMiss();
        if (Math.abs(this.playerAngle) > 145.0) this.didLandOnHead = true;
      } else {
        const didAFlip = this.totalAngleDeltaThisBounce >= 270;
        this.perfectJump = Math.abs(this.playerAngle) < 6.5;
        
        if (didAFlip) {
          const flipMult = 1.0 + (this.flipsThisBounce / 5) * 0.5;
          const bounceVelIncrease = this.perfectJump ? (BOUNCE_VEL_HIT_INCREASE * 1.5) : BOUNCE_VEL_HIT_INCREASE;
          this.bounceVel += bounceVelIncrease * flipMult;
          
          this.flipsLandedThisBounce = this.flipsThisBounce;
          this.totalFlips += this.flipsThisBounce;
          this.didAFlipStreak++;
          if (this.perfectJump) this.perfectStreak++;

          if (this.perfectJump) {
            this.addPopup(400 + 100, 500, "perfect!", COLORS.POPUP_PERFECT);
            this.burstParticles(this.playerX, 0, COLORS.POPUP_PERFECT, 30);
            this.camScaleBounce = 0.025;
            soundManager.playPerfect();
          } else {
            this.addPopup(400 + 100, 500, "good", COLORS.POPUP_GOOD);
            this.burstParticles(this.playerX, 0, COLORS.POPUP_GOOD, 15);
            soundManager.playBounce();
          }

          // Save best flips
          const bestFlips = parseInt(localStorage.getItem("ohflip.maxTotalFlips") || "0");
          if (this.totalFlips > bestFlips) {
            localStorage.setItem("ohflip.maxTotalFlips", this.totalFlips.toString());
          }
        } else {
          this.bounceVel = Math.max(this.bounceVel - BOUNCE_VEL_MISS_DECREASE, BOUNCE_VEL_MIN);
          this.didAFlipStreak = 0;
          this.perfectStreak = 0;
          this.burstParticles(this.playerX, 0, "#FFFFFF", 5);
          soundManager.playBounce();
        }
      }

      // Save best height
      const currentHeight = Math.floor(this.maxHeightThisBounce / 40.0);
      const bestHeight = parseInt(localStorage.getItem("ohflip.maxHeightFt") || "0");
      if (currentHeight > bestHeight) {
        localStorage.setItem("ohflip.maxHeightFt", currentHeight.toString());
      }

      this.checkGoals();

      // Reset for new bounce
      this.playerY = 0.0;
      this.playerVel = this.bounceVel;
      this.uprightFix = true;
      this.totalAngleDeltaThisBounce = 0;
      this.flipsLandedThisBounce = 0;
      this.flipsThisBounce = 0;
      this.didLandOnHead = false;
      this.maxHeightThisBounce = 0;
      this.trail = [];
    }

    // Update blink
    this.blinkDelay -= dt;
    this.blinkTime -= dt;
    if (this.blinkDelay <= 0.0) {
      this.blinkDelay = BLINK_DELAY_MIN + (Math.random() * (BLINK_DELAY_MAX - BLINK_DELAY_MIN));
      this.blinkTime = BLINK_TIME_MIN + (Math.random() * (BLINK_TIME_MAX - BLINK_TIME_MIN));
    }

    // Update Trail
    if (this.playerY > 50) {
      this.trail.unshift({ x: this.playerX, y: this.playerY, angle: this.playerAngle, opacity: 0.5 });
      if (this.trail.length > 10) this.trail.pop();
    }
    this.trail.forEach(p => p.opacity *= 0.9);
  }

  updateEffects(dt: number) {
    this.particles.forEach((p, index) => {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += GRAVITY * 0.5 * dt;
      p.life -= dt;
      if (p.life <= 0) this.particles.splice(index, 1);
    });
  }

  addParticle(x: number, y: number, color: string) {
    this.particles.push({
      x, y,
      vx: (Math.random() - 0.5) * 200,
      vy: (Math.random() - 0.5) * 200,
      life: 0.5 + Math.random() * 0.5,
      color,
      size: 2 + Math.random() * 4
    });
  }

  burstParticles(x: number, y: number, color: string, count: number) {
    for (let i = 0; i < count; i++) {
      this.particles.push({
        x, y,
        vx: (Math.random() - 0.5) * 600,
        vy: Math.random() * 600,
        life: 0.5 + Math.random() * 0.5,
        color,
        size: 3 + Math.random() * 6
      });
    }
  }

  updateCamera(dt: number) {
    let desiredCamScale = (280.0 / Math.max(this.playerY, 280.0)) * 1.5;
    if (desiredCamScale < this.camScale) {
      this.camDecayDelay = 3.0;
    } else {
      this.camDecayDelay -= dt;
    }
    desiredCamScale = Math.min(this.camScale, desiredCamScale);
    if (desiredCamScale < 0.5) {
      desiredCamScale = Math.pow(desiredCamScale, 0.97);
    }

    this.camScale += (desiredCamScale - this.camScale) * 0.2;

    if (this.camDecayDelay <= 0.0) {
      this.camScale += (0.7 - this.camScale) * 0.001;
    }

    this.camScaleBounce *= CAM_SCALE_BOUNCE_DECAY_PCT;
  }

  updateTrampoline(dt: number) {
    this.trampShakeAmount *= TRAMP_SHAKE_DECAY_PCT;
    this.trampShakeAngle += TRAMP_SHAKE_ANGLE_SPEED * dt;
  }

  updateUI(dt: number) {
    this.popups.forEach((popup, index) => {
      popup.time += dt;
      if (popup.time >= 0.5) {
        this.popups.splice(index, 1);
      }
    });

    if (this.goalCompleteTime > 0.0) {
      this.goalCompleteTime -= dt;
      if (this.goalCompleteTime <= 0.0) {
        this.goalIdx++;
        localStorage.setItem("ohflip.goalIdx", this.goalIdx.toString());
      }
    }
  }

  addPopup(x: number, y: number, text: string, color: string, smallSize = false) {
    this.popups.push({ x, y, text, color, time: 0, smallSize });
  }

  checkGoals() {
    if (this.goalIdx < GOALS.length) {
      const goal = GOALS[this.goalIdx];
      let completed = false;

      switch (goal.type) {
        case 'flip': completed = this.flipsLandedThisBounce >= goal.param; break;
        case 'streak': completed = this.didAFlipStreak >= goal.param; break;
        case 'perfect': completed = this.perfectJump && this.flipsLandedThisBounce > 0; break;
        case 'height': completed = Math.floor(this.maxHeightThisBounce / 40.0) >= goal.param; break;
        case 'head': completed = this.didLandOnHead; break;
        case 'perfectStreak': completed = this.perfectStreak >= goal.param; break;
      }

      if (completed) {
        this.addPopup(700, 120, "complete!", COLORS.POPUP_PERFECT, true);
        this.goalCompleteTime = 1.0;
        this.didAFlipStreak = 0;
        this.perfectStreak = 0;
        soundManager.playGoal();
      }
    }
  }

  setTouching(touching: boolean) {
    if (this.mainMenu && touching) {
      this.mainMenu = false;
      this.reset();
    }
    this.isTouching = touching;
  }
}
