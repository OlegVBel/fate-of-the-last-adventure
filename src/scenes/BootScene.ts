import Phaser from 'phaser';
import { loadMeta } from '../core/save';
import { setMuted } from '../gfx/audio';
import { buildBackgrounds } from '../gfx/backgrounds';
import { buildSpriteTextures } from '../gfx/sprites';

export class BootScene extends Phaser.Scene {
  constructor() {
    super('BootScene');
  }

  create(): void {
    buildSpriteTextures(this);
    buildBackgrounds(this);
    setMuted(loadMeta().muted);
    const fonts = (document as Document & { fonts?: FontFaceSet }).fonts;
    const ready = fonts
      ? fonts.load('20px "Jersey 15"')
      : Promise.resolve([] as FontFace[]);
    const timeout = new Promise(res => setTimeout(res, 2000));
    void Promise.race([ready, timeout]).catch(() => undefined).then(() => this.scene.start('MenuScene'));
  }
}
