export class Item extends Phaser.GameObjects.Container {
    constructor(scene, isoX, isoY, gridX, gridY) {
        super(scene, isoX, isoY);

        // 그리드 좌표 저장 (수집 판정용)
        this.gridX = gridX;
        this.gridY = gridY;

        // 바닥 그림자 (흑백 테마)
        const shadow = scene.add.graphics();
        shadow.fillStyle(0x222222, 0.45);
        shadow.fillEllipse(0, 1, 14, 6);

        // 수집 아이템 스프라이트 (Item_burger.png, 24x24)
        this.sprite = scene.add.sprite(0, -10, 'item-burger');

        this.add([shadow, this.sprite]);
        scene.add.existing(this);

        // bob 애니메이션 (Y축 위아래로 떠다니는 효과)
        this._bobOffset = Math.random() * Math.PI * 2;
        this.setDepth(10 + (this.y + 800) * 0.001);
    }

    update(time) {
        const bob = Math.sin(time * 0.005 + this._bobOffset) * 2;
        this.sprite.y = -10 + bob;
        this.setDepth(10 + (this.y + 800) * 0.001);
    }
}
