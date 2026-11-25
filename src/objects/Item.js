export class Item extends Phaser.GameObjects.Container {
    constructor(scene, isoX, isoY, gridX, gridY) {
        super(scene, isoX, isoY);

        // 그리드 좌표 저장 (수집 판정용)
        this.gridX = gridX;
        this.gridY = gridY;

        // 다이아몬드 형태의 그림자 (바닥)
        const shadow = scene.add.graphics();
        shadow.fillStyle(0x222222, 1);
        shadow.beginPath();
        shadow.moveTo(0, -2);
        shadow.lineTo(4, 0);
        shadow.lineTo(0, 2);
        shadow.lineTo(-4, 0);
        shadow.closePath();
        shadow.fillPath();

        // 다이아몬드 형태의 아이템 본체 (흰색, 위아래 흔들림 애니메이션)
        this.diamond = scene.add.graphics();
        this.diamond.fillStyle(0xffffff, 1);
        this.diamond.lineStyle(1, 0x000000, 1);
        this.diamond.beginPath();
        this.diamond.moveTo(0, -7);
        this.diamond.lineTo(5, 0);
        this.diamond.lineTo(0, 7);
        this.diamond.lineTo(-5, 0);
        this.diamond.closePath();
        this.diamond.fillPath();
        this.diamond.strokePath();
        this.diamond.y = -8;

        this.add([shadow, this.diamond]);
        scene.add.existing(this);

        // bob 애니메이션 (Y축 위아래로 떠다니는 효과)
        this._bobOffset = Math.random() * Math.PI * 2; // 아이템마다 다른 위상
    }

    update(time) {
        // 래퍼런스 로직: sin 함수로 위아래 부유 효과
        const bob = Math.sin(time * 0.005 + this._bobOffset) * 2;
        this.diamond.y = -8 + bob;
        this.setDepth(this.y);
    }
}
