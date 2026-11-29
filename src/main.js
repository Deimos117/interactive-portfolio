import { BootScene } from './scenes/BootScene.js';
import { ExteriorScene } from './scenes/ExteriorScene.js';
import { CinemaScene } from './scenes/CinemaScene.js';
import { ShopScene } from './scenes/ShopScene.js';

const config = {
    type: Phaser.AUTO,
    parent: 'game-container',
    width: 800,
    height: 600,
    pixelArt: true,
    physics: {
        default: 'arcade',
        arcade: {
            debug: false
        }
    },
    scene: [
        BootScene,
        ExteriorScene,
        CinemaScene,       // Phase 2: 시네마 내부
        ShopScene,         // Phase 3: 상점 UI
    ]
};

const game = new Phaser.Game(config);
