import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { MotionAnimationService, MotionPref } from '@settings/services/motion.animation.service';

@Component({
  selector: 'settings-animations',
  templateUrl: './animations.component.html',
  styleUrls: ['./animations.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AnimationsComponent {
  readonly options: { value: MotionPref; labelKey: string; descKey: string }[] = [
    { value: 'default', labelKey: 'SETTINGS.ANIMATIONS.DEFAULT', descKey: 'SETTINGS.ANIMATIONS.DEFAULT_DESC' },
    { value: 'enabled', labelKey: 'SETTINGS.ANIMATIONS.ENABLED', descKey: 'SETTINGS.ANIMATIONS.ENABLED_DESC' },
    { value: 'disabled', labelKey: 'SETTINGS.ANIMATIONS.DISABLED', descKey: 'SETTINGS.ANIMATIONS.DISABLED_DESC' },
  ];

  private readonly _motion = inject(MotionAnimationService);

  get currentPref(): MotionPref {
    return this._motion.current;
  }

  selectPref(pref: MotionPref): void {
    this._motion.set(pref);
  }
}
